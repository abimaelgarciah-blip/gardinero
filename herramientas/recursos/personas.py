"""Convierte los datos CC0 de MakeHuman en personas con esqueleto sencillo para el juego."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from mh import *
import base64, io, os
from PIL import Image
OUT=sys.argv[1]
BM,BA,_=pack('base.pack'); TM,TA,_=pack('targets.pack')
NB=len(BM['bones']); NOM=[b['name'] for b in BM['bones']]; IX={n:i for i,n in enumerate(NOM)}
def blanco(n):
    o,c,s=TM['targets'][n]; i=np.cumsum(TA['idx'][o:o+c].astype(np.int64))&0xffff
    d=np.stack([np.cumsum((TA[a+'lo'][o:o+c].astype(np.int64)|(TA[a+'hi'][o:o+c].astype(np.int64)<<8)))&0xffff for a in 'xyz'],1).astype(np.uint16).astype(np.int16)
    return i,d*s
def cuerpo(p):
    v=BA['positions'].reshape(-1,3).astype(np.float64).copy(); w={}
    g={'male':p['m'],'female':1-p['m']}; e={'young':1-p['viejo'],'old':p['viejo']}
    mu={'minmuscle':max(0,.5-p['mus'])*2,'averagemuscle':1-abs(p['mus']-.5)*2,'maxmuscle':max(0,p['mus']-.5)*2}
    pe={'minweight':max(0,.5-p['peso'])*2,'averageweight':1-abs(p['peso']-.5)*2,'maxweight':max(0,p['peso']-.5)*2}
    al={'minheight':max(0,.5-p['alto'])*2,'maxheight':max(0,p['alto']-.5)*2}
    for gn,gw in g.items():
        for en,ew in e.items():
            for r,rw in p['et'].items(): w['macrodetails/%s-%s-%s'%(r,gn,en)]=gw*ew*rw
            for mn,mw in mu.items():
                for pn,pw in pe.items():
                    w['macrodetails/universal-%s-%s-%s-%s'%(gn,en,mn,pn)]=gw*ew*mw*pw
                    for an,aw in al.items(): w['macrodetails/height/%s-%s-%s-%s-%s'%(gn,en,mn,pn,an)]=gw*ew*mw*pw*aw
    ec={'caucasian':0,'asian':0,'african':0}
    for r,rw in p['et'].items(): ec[r]=rw
    for r,rw in ec.items():
        for u,k in dict([('mouth-corner-puller',p.get('risa',.55)),('eyebrows-left-inner-up',.35),('eyebrows-right-inner-up',.35),('eyebrows-left-up',.2),('eyebrows-right-up',.2)]).items(): w['expression/units/%s/%s'%(r,u)]=k*rw
    w.update(p.get('ex',{}))
    for n,k in w.items():
        if abs(k)<1e-4: continue
        if n not in TM['targets']: print('falta',n); continue
        i,d=blanco(n); np.add.at(v,i,d*k)
    return v
def pesos():
    W=np.zeros((BM['vertexCount'],NB),np.float32); o=BA['wOff']
    r=np.repeat(np.arange(len(o)-1),np.diff(o.astype(np.int64))); np.add.at(W,(r,BA['wBone']),BA['wVal']); s=W.sum(1,keepdims=True); s[s==0]=1; return W/s
W0=pesos()
def art(v,n): return v[BM['joints'][n]].mean(0)
def rot(ax,a):
    ax=ax/np.linalg.norm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def cerrar(v,cur):
    """cierra los dedos (agarre) mezclando rotaciones por hueso"""
    M=[(np.eye(3),np.zeros(3)) for _ in range(NB)]
    for S in 'LR':
        k=[art(v,'finger%d-1.%s____head'%(i,S)) for i in range(2,6)]; mu=art(v,'wrist.%s____head'%S)
        eje=k[3]-k[0]; largo=k[1]-mu; pal=np.cross(eje,largo); pal/=np.linalg.norm(pal)
        t=art(v,'finger3-3.%s____tail'%S)-k[1]; 
        # hacia la palma: el lado al que ya se doblan los dedos
        lar=largo/np.linalg.norm(largo); des=t-lar*np.dot(t,lar)
        if np.dot(des,pal)<0: pal=-pal
        for f in range(1,6):
            R=np.eye(3); T=np.zeros(3)
            for h in range(1,4):
                n='finger%d-%d.%s'%(f,h,S); a=art(v,n+'____head'); b=art(v,n+'____tail'); d=b-a
                if f==1: ax=np.cross(d,pal*.6+(k[1]-k[0])*2+lar*.0); an=cur*[.25,.45,.6][h-1]
                else: ax=np.cross(d,pal); an=cur*[1.05,1.25,.8][h-1]
                r=rot(ax,an); p=R@a+T; R2=R@r; T2=p-R2@a; R,T=R2,T2; M[IX[n]]=(R,T)
    return M
def posar(v,W,M):
    o=np.zeros_like(v); 
    for i,(R,T) in enumerate(M):
        w=W[:,i:i+1]
        if w.any(): o+=w*(v@R.T+T)
    s=W.sum(1); o[s==0]=v[s==0]; return o
GR=['cadera','lomo','pecho','cuello','cabeza','brazoI','anteI','manoI','brazoD','anteD','manoD','musloI','piernaI','pieI','puntaI','musloD','piernaD','pieD','puntaD']
PADRE=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,13,0,15,16,17]
CAB=['spine05____head','spine04____head','spine02____head','neck01____head','head____head']
def grupo(n):
    s='I' if n.endswith('.L') else 'D'
    if n in('root','spine05') or n.startswith('pelvis'): return 'cadera'
    if n in('spine04','spine03'): return 'lomo'
    if n in('spine02','spine01') or n[:5] in('breas','clavi','shoul'): return 'pecho'
    if n.startswith('neck'): return 'cuello'
    if n.startswith('upperarm'): return 'brazo'+s
    if n.startswith('lowerarm'): return 'ante'+s
    if n[:5] in('wrist','metac','finge'): return 'mano'+s
    if n.startswith('upperleg'): return 'muslo'+s
    if n.startswith('lowerleg'): return 'pierna'+s
    if n.startswith('foot'): return 'pie'+s
    if n.startswith('toe'): return 'punta'+s
    return 'cabeza'
MAPA=np.array([GR.index(grupo(n)) for n in NOM])
def reducir(W):
    o=np.zeros((len(W),len(GR)),np.float32)
    for i,g in enumerate(MAPA): o[:,g]+=W[:,i]
    return o
def malla(pos,W,fv,fu,uvs,fs=None):
    """caras -> triángulos con vértices separados por costura de UV"""
    T=[];U=[]
    if fs is None: q=fv.reshape(-1,4); qu=fu.reshape(-1,4)
    else:
        q=[];qu=[];o=0
        for s in map(int,fs):
            a=list(fv[o:o+s]);b=list(fu[o:o+s]);o+=s
            if s==3:a.append(a[2]);b.append(b[2])
            q.append(a[:4]);qu.append(b[:4])
        q=np.array(q,np.int64);qu=np.array(qu,np.int64)
    q=q.astype(np.int64);qu=qu.astype(np.int64)
    # normales suaves por posición
    N=np.zeros_like(pos)
    for (a,b,c) in((0,1,2),(0,2,3)):
        n=np.cross(pos[q[:,b]]-pos[q[:,a]],pos[q[:,c]]-pos[q[:,a]])
        for k in(a,b,c): np.add.at(N,q[:,k],n)
    N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    clave=q*1000003+qu; u,inv=np.unique(clave.ravel(),return_inverse=True); prim=np.zeros(len(u),np.int64); prim[inv[::-1]]=np.arange(clave.size)[::-1]
    vi=q.ravel()[prim]; ui=qu.ravel()[prim]; inv=inv.reshape(-1,4)
    t=np.concatenate([inv[:,[0,1,2]],inv[:,[0,2,3]]]); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    return dict(p=pos[vi],n=N[vi],u=uvs.reshape(-1,2)[ui],w=W[vi],t=t)
def proxy(f,v,W):
    m,a,_=pack(f); r=a['refs'].reshape(-1,3).astype(np.int64); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3).astype(np.float64).copy()
    for k in range(3):
        s=m['scale'][k]
        if s: o[:,k]*=abs(v[s[0]][k]-v[s[1]][k])/s[2]
    p=(v[r]*w[...,None]).sum(1)+o; WW=(W[r]*np.maximum(w,0)[...,None]).sum(1); WW/=np.maximum(WW.sum(1,keepdims=True),1e-9)
    return m,p,WW,a
def tex(f,t,alfa=False,q=82,tinte=None):
    im=Image.open(A+'textures/'+f).convert('RGBA' if alfa else 'RGB').resize((t,t),Image.LANCZOS)
    if tinte:
        a=np.asarray(im).astype(np.float32); a[...,:3]*=np.array(tinte)/255.; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8),im.mode)
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,alpha_quality=85); return base64.b64encode(b.getvalue()).decode()
def hacer(id,p):
    v=cuerpo(p); M=cerrar(v,p.get('agarre',.85)); partes=[]; oculto=np.zeros(BM['vertexCount'],bool)
    prox=[('ropa',p['ropa']),('zapatos',p['zap']),('pelo',p['pelo']),('cejas','eyebrows_'+p['cejas']),('pestanas','eyelashes_eyelashes01'),('ojos','eyes_low-poly')]
    if p.get('sombrero'): prox.append(('sombrero',p['sombrero']))
    L=[]
    for k,f in prox:
        m,pp,ww,a=proxy('proxies/'+f+'.pack',v,W0); L.append((k,m,pp,ww,a))
        if k in('ropa','zapatos') and 'deleteVerts' in a:
            d=a['deleteVerts']; d=d[d<13380]; oculto[d]=True
    vp=posar(v,W0,M); R=reducir(W0)
    fv=BA['faceVerts'].reshape(-1,4); fu=BA['faceUVs'].reshape(-1,4); ok=(fv<13380).all(1)&(BA['regions'][fv]!=255).all(1)&~oculto[fv].all(1)
    partes.append(('piel',malla(vp,R,fv[ok].ravel(),fu[ok].ravel(),BA['uvs'])))
    for k,m,pp,ww,a in L: partes.append((k,malla(posar(pp,ww,M),reducir(ww),a['faceVerts'],a['faceUVs'],a['uvs'],a['faceSizes'])))
    # suelo y escala en metros
    y0=min(q['p'][:,1].min() for _,q in partes); esc=.1
    def J(n): x=art(v,n); return ((x-[0,y0,0])*esc).round(4).tolist()
    hue=[J(n) for n in CAB]
    for S in 'LR': hue+= [J('upperarm01.%s____head'%S),J('lowerarm01.%s____head'%S),J('wrist.%s____head'%S)]
    for S in 'LR': hue+= [J('upperleg01.%s____head'%S),J('lowerleg01.%s____head'%S),J('foot.%s____head'%S),J('toe1-1.%s____head'%S)]
    nud=[J('finger3-1.%s____head'%S) for S in 'LR']; ind=[J('finger2-1.%s____head'%S) for S in 'LR']; men=[J('finger5-1.%s____head'%S) for S in 'LR']
    buf=io.BytesIO(); meta=dict(id=id,huesos=hue,nudillos=nud,indice=ind,menique=men,coronilla=round(float((v[:13380,1].max()-y0)*esc),4),partes=[])
    def pon(a):
        while buf.tell()%4: buf.write(b'\0')
        o=buf.tell(); buf.write(a.tobytes()); return o
    nt=0
    for k,q in partes:
        P=(q['p']-[0,y0,0])*esc; w=q['w']; ii=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,ii,1); ww/=np.maximum(ww.sum(1,keepdims=True),1e-9); wb=np.round(ww*255).astype(np.int64); wb[:,0]+=255-wb.sum(1)
        c=(P.min(0)+P.max(0))/2; s=float(np.abs(P-c).max()); uv=q['u']; uv=np.clip(uv,0,1)
        # orden que comprime mejor: canales separados
        meta['partes'].append(dict(k=k,n=len(P),t=len(q['t'])*3,c=c.round(5).tolist(),s=round(s,5),p=pon(np.round((P-c)/s*32767).astype('<i2').T.copy()),nn=pon(np.round(q['n']*127).astype('i1').T.copy()),u=pon(np.round(uv*65535).astype('<u2').T.copy()),j=pon(ii.astype('u1').T.copy()),w=pon(wb.astype('u1').T.copy()),i=pon(q['t'].astype('<u2').ravel())))
        nt+=len(q['t'])
    g=gzip.compress(buf.getvalue(),9)
    rn=p['ropa'];zn=p['zap'].split('_')[1]; tt=dict(piel=tex('skin_'+p['piel']+'.jpg',1024,q=80,tinte=p.get('tpiel')),ropa=tex(rn+('_dye' if p.get('tropa') else '')+'.'+('png' if os.path.exists(A+'textures/'+rn+'.png') else 'jpg'),p.get('tt',1024),q=78,tinte=p.get('tropa')),zapatos=tex('outfit_'+zn+'.jpg',256),pelo=tex(p['pelo']+('_dye' if p.get('tpelo') else '')+'.png',512,True,tinte=p.get('tpelo')),cejas=tex('eyebrows_'+p['cejas']+'.png',256,True),pestanas=tex('eyelashes_eyelashes01.png',256,True),ojos=tex('eyes_'+p['ojos']+'.png',256))
    nn=A+'textures/'+rn+'_normal.jpg'
    if os.path.exists(nn): tt['ropaN']=tex(rn+'_normal.jpg',512,q=80)
    if p.get('sombrero'): tt['sombrero']=tex('outfit_fedora01.jpg',512)
    meta['color']=p.get('color',{}); meta['tex']=tt; meta['geo']=base64.b64encode(g).decode()
    s='MV.recurso("persona","'+id+'",'+json.dumps(meta,separators=(',',':'))+');\n'; open(OUT+'/'+id+'.js','w').write(s)
    print(id,'tri',nt,'kb',len(s)//1024,'alto',meta['coronilla'],[(k,len(q['p'])) for k,q in partes])
C={'caucasian':.55,'asian':.45}; son={'expression/units/caucasian/mouth-corner-puller':.0}
P={
 'jardinero':dict(m=1,viejo=.12,mus=.62,peso=.5,alto=.56,et=C,ropa='outfit_male_worksuit01',zap='shoes_shoes02',pelo='hair_short02',cejas='eyebrow001',piel='young_caucasian_male_bare',tpiel=(235,205,182),ojos='brown'),
 'jardinera':dict(m=0,viejo=.1,mus=.55,peso=.47,alto=.6,et=C,ropa='outfit_male_worksuit01',zap='shoes_shoes02',pelo='hair_ponytail01',cejas='eyebrow002',piel='young_caucasian_female',tpiel=(236,208,188),ojos='brown'),
 'senora':dict(m=0,viejo=.8,mus=.4,peso=.62,alto=.45,et=C,ropa='outfit_toigo_dress_with_tiered_skirt',zap='shoes_shoes03',pelo='hair_rehmanpolanski_hair_bun_brown',tpelo=(225,222,218),cejas='eyebrow002',piel='old_caucasian_female',tpiel=(238,212,194),ojos='brown',agarre=.35,tt=768),
 'senor':dict(m=1,viejo=.75,mus=.45,peso=.64,alto=.45,et=C,ropa='outfit_male_casualsuit05',zap='shoes_shoes01',pelo='hair_short04',tpelo=(190,188,184),cejas='eyebrow001',piel='old_caucasian_male',tpiel=(238,210,190),ojos='brown',sombrero='hat_fedora01',agarre=.35),
 'joven':dict(m=0,viejo=.05,mus=.5,peso=.45,alto=.55,et={'caucasian':.7,'african':.3},ropa='outfit_female_casualsuit01',zap='shoes_shoes06',pelo='hair_long01',cejas='eyebrow002',piel='young_caucasian_female',tpiel=(225,190,165),ojos='darkbrown',agarre=.35),
 'formal':dict(m=1,viejo=.35,mus=.5,peso=.5,alto=.55,et={'caucasian':.4,'asian':.6},ropa='outfit_toigo_male_double-breasted_suit',zap='shoes_shoes04',pelo='hair_short01',cejas='eyebrow001',piel='middleage_asian_male',ojos='blackbrown',agarre=.35),
 'elegante':dict(m=0,viejo=.4,mus=.5,peso=.48,alto=.55,et={'caucasian':.6,'asian':.4},ropa='outfit_toigo_halter_dress_midi',zap='shoes_shoes03',pelo='hair_toigo_blunt_bob',tpelo=(92,62,44),cejas='eyebrow002',piel='middleage_caucasian_female',ojos='darkbrown',agarre=.35),
}
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    for k in (sys.argv[2:] or P): hacer(k,P[k])
