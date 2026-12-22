S=fuentes/com.mavrodiev.asset-library_1.4.0/package/Sounds; O=$1; mkdir -p $O/w
g(){ ffmpeg -loglevel error -y -ss $3 -t $4 -i "$S/$2" -ac 1 -ar 32000 -af "$6" -b:a $5 $O/w/$1.mp3; }
g aves Soundscape/Bed/Bed-Forest-Birds-Wind.ogg 0 26 56k "loudnorm=I=-24"
g grillos Soundscape/Bed/Bed-Crickets-Night.ogg 2 14 48k "loudnorm=I=-26"
g lluvia Soundscape/Mid/Mid-Rain-On-Canopy.ogg 1 14 56k "loudnorm=I=-24"
g agua Soundscape/Bed/Bed-Stream.ogg 2 10 48k "loudnorm=I=-24"
g pasos Effects/Footsteps/Footsteps-Grass-Boots.ogg 0 4 48k "volume=1"
g madera Effects/Impacts/Wood-Crack.ogg 0 2.5 48k "volume=1"
g tierra Effects/Impacts/Thud-Heavy-Dirt.ogg 0 1.5 48k "volume=1"
g metal Effects/Impacts/Metal-Hit.ogg 0 1 48k "volume=1"
cd $O/w; python3 -I - $O <<'P'
import glob,base64,json,sys
d={f[:-4]:base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob('*.mp3'))}
open(sys.argv[1]+'/sonido.js','w').write('MV.recurso("son","todos",'+json.dumps(d,separators=(',',':'))+');\n'); print({k:len(v)//1024 for k,v in d.items()})
P
