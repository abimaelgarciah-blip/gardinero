"""Dibuja recortes de follaje (palma, plátano, helecho, floraciones, arce, bambú)."""
import sys,importlib.util,math,random
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
sys.argv=['x',sys.argv[1]]; OUT=sys.argv[1]
src=open(__file__.replace('plantas_dib','texturas')).read(); ns={'__name__':'t'}
exec(src.split("P=L+'Textures/PolyHaven")[0]+src[src.index('def sangra'):src.index("for n in('oak','ash'")],ns); sangra=ns['sangra']; enc=ns['enc']
def mez(a,b,t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
def hoja(d,x,y,an,l,w,c,r,forma='lanza',vena=True,k=None):
    k=k if k is not None else .82+r.random()*.36; n=11; ca,sa=math.cos(an),math.sin(an); P=lambda u,v:(x+ca*u-sa*v,y+sa*u+ca*v); cur=(r.random()-.5)*.22*l
    def an_(t): return {'lanza':math.sin(math.pi*t**.7)**.9,'oval':math.sin(math.pi*t**.85)**.6,'aguja':math.sin(math.pi*t**.5)**1.2}[forma]*w
    A=[];B=[];M=[]
    for i in range(n+1):
        t=i/n; c0=cur*math.sin(math.pi*t*.5); M.append(P(t*l,c0)); A.append(P(t*l,c0-an_(t))); B.append(P(t*l,c0+an_(t)))
    c1=tuple(min(255,int(v*k)) for v in c); d.polygon(A+M[::-1],fill=mez(c1,(255,255,210),.1)+(255,)); d.polygon(B+M[::-1],fill=mez(c1,(10,30,10),.14)+(255,))
    if vena: d.line(M,fill=mez(c1,(240,245,190),.35)+(255,),width=max(1,int(w*.14)))
def fin(im,t): return sangra(im.resize(t,Image.LANCZOS))
D={}
# palma: una hoja completa, base abajo
r=random.Random(3); W,H=1024,2048; im=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(im)
for i in range(64):
    t=i/63; y=H*.93-t*H*.88
    for s in(-1,1):
        l=W*.49*math.sin(math.pi*(.12+.83*t))**.55*(1-.25*t)*(.92+r.random()*.12); an=(-math.pi/2)+s*(1.18-.62*t+(r.random()-.5)*.06); hoja(d,W/2,y,an,l,13+4*(1-t),(96,142,52),r,'lanza')
d.line([W/2,H,W/2,H*.05],fill=(150,160,84,255),width=15); D['palma']=fin(im,(512,1024))
# plátano
W,H=1024,2048; im=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(im); N=170; A=[];B=[]
for i in range(N+1):
    t=i/N; w=W*.46*math.sin(math.pi*min(1,t*.96+.03))**.55; 
    for s,L in((-1,A),(1,B)): L.append((W/2+s*w,H*.96-t*H*.94))
d.polygon(A+B[::-1],fill=(92,146,48,255))
for i in range(0,N*2):
    t=i/(N*2); y=H*.98-t*H*.95
    for s in(-1,1):
        k=.84+.3*r.random(); d.line([W/2,y,W/2+s*W*.5,y-W*.2],fill=(int(96*k),int(152*k),int(52*k),255),width=5)
mas=Image.new('L',(W,H)); dm=ImageDraw.Draw(mas); dm.polygon(A+B[::-1],fill=255)
for i in range(13):
    t=.1+r.random()*.8; y=H*.98-t*H*.95; s=r.choice((-1,1)); q=6+r.random()*16; dm.polygon([(W/2+s*W*(.12+r.random()*.2),y-60),(W/2+s*W*.55,y-W*.2-q),(W/2+s*W*.55,y-W*.2+q)],fill=0)
im.putalpha(mas); d=ImageDraw.Draw(im); d.polygon([(W/2-20,H*.97),(W/2+20,H*.97),(W/2+3,H*.03),(W/2-3,H*.03)],fill=(178,196,110,255)); D['platano']=fin(im,(512,1024))
# helecho
W,H=1024,2048; im=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(im)
for i in range(34):
    t=i/33; y=H*.94-t*H*.9
    for s in(-1,1):
        l=W*.47*(math.sin(math.pi*(.16+.8*t))**.8); an=-math.pi/2+s*(1.32-.5*t); n=int(4+l/46)
        for j in range(n):
            u=j/n; px,py=W/2+math.cos(an)*l*u,y+math.sin(an)*l*u
            for q in(-1,1): hoja(d,px,py,an+q*1.05,(1-u)*48+12,(1-u)*7+4,(74,132,50),r,'oval',False)
        d.line([W/2,y,W/2+math.cos(an)*l,y+math.sin(an)*l],fill=(120,150,70,255),width=5)
d.line([W/2,H,W/2,H*.05],fill=(116,120,62,255),width=11); D['helecho']=fin(im,(512,1024))
# ramas florecidas
def florada(cols,verde,sem,pet=5,tam=(26,38),n=120,brac=False):
    r=random.Random(sem); W=1024; im=Image.new('RGBA',(W,W)); d=ImageDraw.Draw(im); R=[]
    def rama(x,y,a,l,g,p):
        for i in range(6): 
            x2,y2=x+math.cos(a)*l/6,y+math.sin(a)*l/6; d.line([x,y,x2,y2],fill=(98,76,60,255),width=max(3,int(g))); x,y=x2,y2; a+=(r.random()-.5)*.25; R.append((x,y,a))
            if p and i in(1,2,3,4): rama(x,y,a+r.choice((-1,1))*(.6+r.random()*.4),l*(.62-.07*i),g*.6,p-1)
    rama(W/2,W*.99,-math.pi/2,W*.8,13,3)
    for i in range(verde): x,y,a=r.choice(R); hoja(d,x,y,a+(r.random()-.5)*2.4,60+r.random()*30,15,(104,148,58),r)
    for i in range(n):
        x,y,a=r.choice(R); x+=(r.random()-.5)*64; y+=(r.random()-.5)*64; q=tam[0]+r.random()*(tam[1]-tam[0]); c=r.choice(cols); k=.86+r.random()*.2; ex=.55+r.random()*.45; g=r.random()*6.28; c=tuple(min(255,int(v*k)) for v in c)
        for j in range(pet):
            b=g+j*math.tau/pet; 
            if brac: hoja(d,x,y,b,q*1.25,q*.46,c,r,'oval',True,1)
            else:
                cx,cy=x+math.cos(b)*q*.58,y+math.sin(b)*q*.58*ex; e=q*.5; d.ellipse([cx-e,cy-e*ex,cx+e,cy+e*ex],fill=mez(c,(255,255,255),.12*(j%2))+(255,),outline=mez(c,(120,40,80),.22)+(255,))
        e=q*.2; d.ellipse([x-e,y-e,x+e,y+e],fill=(236,206,110,255) if not brac else (250,244,214,255))
    return fin(im,(512,512))
D['cerezo']=florada([(252,214,226),(247,190,210),(255,236,242)],8,5,5,(24,38),430); D['jacaranda']=florada([(150,122,214),(172,146,226),(128,102,196)],16,7,5,(20,32),460); D['bugambilia']=florada([(206,38,132),(226,62,150),(184,26,112)],46,9,3,(28,40),300,True)
# arce rojo
r=random.Random(8); W=1024; im=Image.new('RGBA',(W,W)); d=ImageDraw.Draw(im); R=[]
def rama(x,y,a,l,g,p):
    for i in range(6):
        x2,y2=x+math.cos(a)*l/6,y+math.sin(a)*l/6; d.line([x,y,x2,y2],fill=(96,62,48,255),width=max(3,int(g))); x,y=x2,y2; a+=(r.random()-.5)*.3; R.append((x,y,a))
        if p and i>0: rama(x,y,a+r.choice((-1,1))*(.7+r.random()*.4),l*(.6-.07*i),g*.6,p-1)
rama(W/2,W*.99,-math.pi/2,W*.82,12,3)
for i in range(190):
    x,y,a=r.choice(R); x+=(r.random()-.5)*70; y+=(r.random()-.5)*70; q=44+r.random()*30; c=r.choice([(196,56,34),(214,84,40),(170,40,34),(222,112,52)]); g=a+(r.random()-.5)*2; k=.8+r.random()*.35
    for j,(b,m) in enumerate([(-1.9,.5),(-1.15,.78),(-.52,.94),(0,1.05),(.52,.94),(1.15,.78),(1.9,.5)]): hoja(d,x,y,g+b,q*m,q*.13,c,r,'lanza',True,k)
D['arce']=fin(im,(512,512))
# bambú
r=random.Random(11); W=1024; im=Image.new('RGBA',(W,W)); d=ImageDraw.Draw(im); R=[]; rama(W/2,W*.99,-math.pi/2,W*.84,8,2)
for i in range(120): x,y,a=r.choice(R); hoja(d,x,y,a+(r.random()-.5)*1.5,110+r.random()*90,11+r.random()*6,r.choice([(122,164,64),(98,146,54),(150,178,84)]),r,'lanza')
D['bambu']=fin(im,(512,512))
import json,re
f=OUT+'/tex_planta.js'; o=json.loads(re.match(r'MV\.recurso\("tex","planta",(.*)\);',open(f).read(),re.S).group(1)); o.update({k:enc(v,84) for k,v in D.items()})
open(f,'w').write('MV.recurso("tex","planta",'+json.dumps(o,separators=(',',':'))+');\n'); print({k:len(o[k])//1024 for k in D},sum(map(len,o.values()))//1024)
