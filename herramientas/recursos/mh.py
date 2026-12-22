import gzip,json,struct,numpy as np
A='fuentes/ara3d-data_1.4.0/package/assets/'
def pack(f):
    d=gzip.decompress(open(A+f,'rb').read()); n=struct.unpack('<I',d[4:8])[0]; j=json.loads(d[8:8+n].rstrip(b'\0 ')); b=8+n; b=(b+3)//4*4
    T={'Float32Array':'<f4','Uint32Array':'<u4','Uint16Array':'<u2','Int16Array':'<i2','Uint8Array':'u1'}
    return j['meta'],{a['name']:np.frombuffer(d,T[a['type']],a['length'],b+a['offset']) for a in j['arrays']},j['arrays']
