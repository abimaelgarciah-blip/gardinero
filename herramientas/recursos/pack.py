import gzip,json,struct,sys
A='fuentes/ara3d-data_1.4.0/package/assets/'
b=open(A+sys.argv[1],'rb').read()
print(b[:4].hex()); d=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
print(len(d), d[:16].hex())
i=d.find(b'{'); print(i, struct.unpack('<%dI'%(i//4), d[:i//4*4])); print(d[i:i+int(sys.argv[2])].decode('latin1'))
