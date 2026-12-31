import struct
b=open('g.bin','rb').read();h=bytearray(0xC0);h[0:4]=struct.pack('<I',0xEA00002E);h[0xA0:0xAC]=b'LAGANNTEST\0\0';h[0xAC:0xB0]=b'ALGE';h[0xB2]=0x96
h[0xBD]=(-(sum(h[0xA0:0xBD])+0x19))&0xff
r=bytes(h)+b;open('Teste GBA (BR).gba','wb').write(r+b'\xff'*(131072-len(r)))
a9=open('n9.bin','rb').read();a7=open('n7.bin','rb').read();a9+=b'\0'*(-len(a9)%512)
o=0x4000;h=bytearray(0x4000);h[0:12]=b'LAGANNDS\0\0\0\0';h[12:16]=b'ALGE';o7=o+len(a9)
h[0x20:0x40]=struct.pack('<8I',o,0x02000000,0x02000000,len(a9),o7,0x037F8000,0x037F8000,len(a7));h[0x84:0x88]=struct.pack('<I',0x4000)
def crc(d):
  c=0xffff
  for x in d:
    c^=x
    for _ in range(8): c=(c>>1)^0xA001 if c&1 else c>>1
  return c
h[0x15E:0x160]=struct.pack('<H',crc(h[:0x15e]))
r=bytes(h)+a9+a7;open('Teste DS.nds','wb').write(r+b'\xff'*(131072-len(r)))
