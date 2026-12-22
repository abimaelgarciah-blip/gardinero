"""Prepara las texturas (todas CC0, salvo LOLIPOP CC BY 4.0 y EZ-Tree MIT) y las empaca en archivos JS."""
from PIL import Image, ImageFilter, ImageDraw
import numpy as np, io, base64, json, os, sys, math, random
S='fuentes/'; L=S+'com.mavrodiev.asset-library_1.4.0/package/'; AF=S+'aframe-enviropacks_0.10.0/package/asset/'; EZ=S+'_dgreenheck_ez-tree_1.1.0/package/src/'
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); D={}; peso={}
def enc(im,q=80):
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,alpha_quality=88,method=5); return base64.b64encode(b.getvalue()).decode()
def pon(g,n,im,q=80): D.setdefault(g,{})[n]=enc(im,q); peso[n]=len(D[g][n])//1024
def ab(f,t=None,m='RGB'):
    im=Image.open(f).convert(m); return im.resize((t,t) if isinstance(t,int) else t,Image.LANCZOS) if t else im
def norm_de(h,k=2.0):
    """mapa normal (convención OpenGL) desde alturas 0..1, con bordes que se repiten"""
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,1,0)-np.roll(h,-1,0))*k*-1
    n=np.dstack([-dx,dy*-1*-1,np.ones_like(h)]); n[...,1]=-(np.roll(h,1,0)-np.roll(h,-1,0))*k; n/=np.linalg.norm(n,axis=2,keepdims=True); return Image.fromarray(((n*.5+.5)*255).astype(np.uint8))
def ruido(t,esc,sem,oct=5):
    r=np.random.RandomState(sem); o=np.zeros((t,t)); a=1
    for i in range(oct):
        c=esc*2**i
        if c>t: break
        g=r.rand(c,c); g=np.pad(g,((0,1),(0,1)),'wrap'); y=np.linspace(0,c,t,endpoint=False); yi=y.astype(int); f=y-yi; f=f*f*(3-2*f)
        A=g[yi][:,yi];B=g[yi][:,yi+1];C=g[yi+1][:,yi];E=g[yi+1][:,yi+1]; fx=f[None,:];fy=f[:,None]
        o+=a*((A*(1-fx)+B*fx)*(1-fy)+(C*(1-fx)+E*fx)*fy); a*=.5
    return (o-o.min())/(o.max()-o.min())
def par(n,c,no,t=1024,q=78,tn=None):
    pon('mat',n,ab(c,t),q); pon('mat',n+'_n',ab(no,tn or t),74)
P=L+'Textures/PolyHaven/%s/%s_diff_1k.jpg'; PN=L+'Textures/PolyHaven/%s/%s_nor_gl_1k.jpg'; C=L+'Textures/ambientCG/%s/%s_1K-JPG_Color.jpg'; CN=L+'Textures/ambientCG/%s/%s_1K-JPG_NormalGL.jpg'
for n,k in dict(adoquin='concrete_pavement_02',barro='floor_tiles_08',piedra='large_floor_tiles_02',asfalto='clean_asphalt',grava='rocky_trail',yeso='plaster_grey_04',arena='coast_sand_01',bosque='brown_mud_leaves_01').items(): par(n,P%(k,k),PN%(k,k),1024 if n in('adoquin','barro','piedra','grava') else 512)
for n,k in dict(ladrillo='Bricks051',ladrilloB='Bricks060',losa='PavingStones038',concreto='Concrete008',marmol='Marble012',madera='Wood048',maderaP='PaintedWood009C',azulejo='Tiles132A').items(): par(n,C%(k,k),CN%(k,k),1024 if n in('ladrillo','ladrilloB','losa') else 512)
par('duela',AF+'brown_planks_04_2k_jpg/brown_planks_04_diff_2k.jpg',AF+'brown_planks_04_2k_jpg/brown_planks_04_nor_2k.jpg',1024)
par('roca',AF+'mossy_rock_2k_jpg/mossy_rock_diff_2k.jpg',AF+'mossy_rock_2k_jpg/mossy_rock_nor_2k.jpg',512)
par('tierra',EZ+'app/public/dirt_color.jpg',EZ+'app/public/dirt_normal.jpg',1024)
par('pradera',P%('leafy_grass','leafy_grass'),PN%('leafy_grass','leafy_grass'),1024)
# césped visto de cerca: hebras dibujadas con luz y sombra
def cesped(t=1024):
    r=random.Random(4); im=Image.new('RGB',(t,t),(38,52,20)); d=ImageDraw.Draw(im)
    for capa in range(3):
        for i in range(15000):
            x,y=r.random()*t,r.random()*t; a=r.random()*6.28; l=t*(.012+r.random()*.02); k=.45+capa*.25+r.random()*.35; b=r.random()
            c=(int((86+40*b)*k),int((122+22*b)*k),int((44+18*b)*k)) if r.random()>.06 else (int(150*k),int(136*k),int(84*k))
            for ox in(-t,0,t):
                for oy in(-t,0,t):
                    X,Y=x+ox,y+oy
                    if -40<X<t+40 and -40<Y<t+40: d.line([X,Y,X+math.cos(a)*l,Y+math.sin(a)*l],fill=c,width=2 if capa else 3)
    return im
g=cesped(); pon('mat','cesped',g,76); pon('mat','cesped_n',norm_de(np.asarray(g.convert('L').filter(ImageFilter.GaussianBlur(1))).astype(float)/255,2.2).resize((512,512)),72)
# tejas: medias cañas de barro y pizarra
def teja(t,nx,ny,curva,base,sem,var):
    y,x=np.mgrid[0:t,0:t]/t; f=y*ny; fi=np.floor(f); ff=f-fi; xx=x*nx+(0 if curva else (fi%2)*.5); ci=np.floor(xx); cf=xx-ci
    r=np.random.RandomState(sem); tono=r.rand(ny,nx*2)[fi.astype(int)%ny,ci.astype(int)%nx]; tn2=r.rand(ny,nx*2)[fi.astype(int)%ny,ci.astype(int)%nx]
    if curva: h=np.where(cf<.62,np.sqrt(np.clip(1-((cf-.31)/.33)**2,0,1)),-.35*np.sqrt(np.clip(1-((cf-.81)/.2)**2,0,1)))*.55+ff*.35
    else: h=ff*.5+.2*np.clip(np.minimum(cf,1-cf)*28,0,1)*np.clip((1-ff)*30,0,1)
    n=ruido(t,6,sem); n2=ruido(t,24,sem+1,4); h=h+n2*.06; borde=np.clip((1-ff)*14,0,1); s=.55+.45*borde
    luz=(.72+.28*np.clip(h*1.4,0,1))*s*(1-var/2+var*tono)*(.82+.36*n2)*(.9+.2*n)
    c=np.array(base)[None,None]*luz[...,None]; c[...,0]*=1+.1*(tn2-.5); man=np.clip((n-.62)*3,0,1)[...,None]; c=c*(1-man*.35)+np.array([92,88,72])*man*.35
    return Image.fromarray(np.clip(c,0,255).astype(np.uint8)),norm_de(h,t/nx/ (9 if curva else 16))
for n,a in dict(teja=(8,6,True,(196,104,66),3,.42),pizarra=(8,10,False,(112,114,120),5,.4),cedro=(10,9,False,(150,112,80),8,.5)).items():
    c,no=teja(1024,*a); pon('mat',n,c,80); pon('mat',n+'_n',no,76)
# tablero horizontal pintado (siding), estuco, palma tejida
def siding(t=512,n=6):
    y,x=np.mgrid[0:t,0:t]/t; f=(y*n)%1; h=(1-f)*.9; v=ruido(t,4,2); g=np.repeat(ruido(t,64,9,2)[:,:1],t,1); k=.93+.07*g+.05*(v-.5); k=k*np.where(f<.06,.55+f*7.5,1); h=np.where(f<.03,0,h); c=np.dstack([k*238,k*238,k*234]); return Image.fromarray(np.clip(c,0,255).astype(np.uint8)),norm_de(h,5)
c,no=siding(); pon('mat','siding',c,82); pon('mat','siding_n',no,80)
h=ruido(512,12,21,5)*.6+ruido(512,64,22,3)*.4; v=ruido(512,3,23,4); c=(228+22*(v-.5)+18*(h-.5)); pon('mat','estuco',Image.fromarray(np.clip(np.dstack([c,c,c*.985]),0,255).astype(np.uint8)),80); pon('mat','estuco_n',norm_de(h,5),76)
# --- plantas con recorte
def recorta(im,caja,t):
    c=im.crop(caja); bb=c.getchannel('A').point(lambda v:255 if v>30 else 0).getbbox(); c=c.crop(bb); m=max(c.size); o=Image.new('RGBA',(m,m)); o.paste(c,((m-c.size[0])//2,m-c.size[1])); return sangra(o.resize((t,t),Image.LANCZOS))
def sangra(im,n=10):
    """extiende el color bajo lo transparente para que no salgan halos"""
    a=np.asarray(im).astype(np.float32); al=a[...,3:]/255; rgb=a[...,:3]*al; w=al.copy(); C=rgb.copy(); W=w.copy()
    for s in(1,2,4,8,16,32,64):
        for ax in(0,1): C=C+np.roll(C,s,ax)*.9+np.roll(C,-s,ax)*.9; W=W+np.roll(W,s,ax)*.9+np.roll(W,-s,ax)*.9
        m=W.max() or 1; C/=m; W/=m
    r=np.where(al>.5,a[...,:3],C/np.maximum(W,1e-6)); return Image.fromarray(np.dstack([np.clip(r,0,255),a[...,3]]).astype(np.uint8),'RGBA')
for n in('oak','ash','aspen','pine'): pon('planta','hoja_'+n,sangra(ab(EZ+'lib/assets/leaves/%s_color.png'%n,512,'RGBA')),82)
for n in('oak','birch','pine','willow'): pon('planta','corteza_'+n,ab(EZ+'lib/assets/bark/%s_color_1k.jpg'%n,512),78); pon('planta','corteza_'+n+'_n',ab(EZ+'lib/assets/bark/%s_normal_1k.jpg'%n,512),74)
pon('planta','ramas',sangra(ab(L+'Plants/Bush/T_Bush-Leaves_Color.png',1024,'RGBA')),84)
pon('planta','diente',sangra(ab(L+'Plants/Dandelion/T_Dandelion_Color.png',None,'RGBA')),88)
pon('planta','pastoalto',sangra(ab(L+'Plants/Grass/T_Grass-Tall_Color.png',1024,'RGBA')),84)
pon('planta','mata',sangra(ab(L+'Plants/Grass/T_Grass_Color.png',1024,'RGBA')),84)
for n in('01','02'): pon('planta','piedra'+n,ab(L+'Rocks/Mossy/T_Rock-Mossy-%s_Color.jpg'%n,512),80); pon('planta','piedra'+n+'_n',ab(L+'Rocks/Mossy/T_Rock-Mossy-%s_Normal.jpg'%n,512),76)
for g,d in D.items():
    s='MV.recurso("tex","'+g+'",'+json.dumps(d,separators=(',',':'))+');\n'; open(OUT+'/tex_'+g+'.js','w').write(s); print(g,len(d),len(s)//1024,'KB')
print(sorted(peso.items(),key=lambda x:-x[1])[:24])
