import sys
# Kleiner 8051-Disassembler. Aufruf: python3 d51.py <ausgelesen.hex> <starthex> <anzahl>
import patch
d=patch.read_hex(sys.argv[1], 0x10000) if __name__=='__main__' else bytes(0x10000)
def rel(pc,off): return (pc+ (off-256 if off>127 else off))&0xffff
def dis(pc):
    o=d[pc]; b1=d[pc+1]; b2=d[pc+2]
    R=lambda x:'R%d'%(x&7)
    if o&0x1f==0x01: return 2,'AJMP %04x'%(((pc+2)&0xf800)|((o>>5)<<8)|b1)
    if o&0x1f==0x11: return 2,'ACALL %04x'%(((pc+2)&0xf800)|((o>>5)<<8)|b1)
    T={0x00:(1,'NOP'),0x02:(3,'LJMP %04x'%(b1<<8|b2)),0x12:(3,'LCALL %04x'%(b1<<8|b2)),0x22:(1,'RET'),0x32:(1,'RETI'),
    0x03:(1,'RR A'),0x13:(1,'RRC A'),0x23:(1,'RL A'),0x33:(1,'RLC A'),0x04:(1,'INC A'),0x05:(2,'INC %02x'%b1),0x14:(1,'DEC A'),0x15:(2,'DEC %02x'%b1),
    0x10:(3,'JBC %02x,%04x'%(b1,rel(pc+3,b2))),0x20:(3,'JB %02x,%04x'%(b1,rel(pc+3,b2))),0x30:(3,'JNB %02x,%04x'%(b1,rel(pc+3,b2))),
    0x40:(2,'JC %04x'%rel(pc+2,b1)),0x50:(2,'JNC %04x'%rel(pc+2,b1)),0x60:(2,'JZ %04x'%rel(pc+2,b1)),0x70:(2,'JNZ %04x'%rel(pc+2,b1)),0x80:(2,'SJMP %04x'%rel(pc+2,b1)),
    0x24:(2,'ADD A,#%02x'%b1),0x25:(2,'ADD A,%02x'%b1),0x34:(2,'ADDC A,#%02x'%b1),0x35:(2,'ADDC A,%02x'%b1),
    0x42:(2,'ORL %02x,A'%b1),0x43:(3,'ORL %02x,#%02x'%(b1,b2)),0x44:(2,'ORL A,#%02x'%b1),0x45:(2,'ORL A,%02x'%b1),
    0x52:(2,'ANL %02x,A'%b1),0x53:(3,'ANL %02x,#%02x'%(b1,b2)),0x54:(2,'ANL A,#%02x'%b1),0x55:(2,'ANL A,%02x'%b1),
    0x62:(2,'XRL %02x,A'%b1),0x63:(3,'XRL %02x,#%02x'%(b1,b2)),0x64:(2,'XRL A,#%02x'%b1),0x65:(2,'XRL A,%02x'%b1),
    0x72:(2,'ORL C,%02x'%b1),0x73:(1,'JMP @A+DPTR'),0x74:(2,'MOV A,#%02x'%b1),0x75:(3,'MOV %02x,#%02x'%(b1,b2)),0x76:(2,'MOV @R0,#%02x'%b1),0x77:(2,'MOV @R1,#%02x'%b1),
    0x82:(2,'ANL C,%02x'%b1),0x83:(1,'MOVC A,@A+PC'),0x84:(1,'DIV AB'),0x85:(3,'MOV %02x,%02x'%(b2,b1)),0x86:(2,'MOV %02x,@R0'%b1),0x87:(2,'MOV %02x,@R1'%b1),
    0x90:(3,'MOV DPTR,#%04x'%(b1<<8|b2)),0x92:(2,'MOV %02x,C'%b1),0x93:(1,'MOVC A,@A+DPTR'),0x94:(2,'SUBB A,#%02x'%b1),0x95:(2,'SUBB A,%02x'%b1),
    0xa0:(2,'ORL C,/%02x'%b1),0xa2:(2,'MOV C,%02x'%b1),0xa3:(1,'INC DPTR'),0xa4:(1,'MUL AB'),0xa6:(2,'MOV @R0,%02x'%b1),0xa7:(2,'MOV @R1,%02x'%b1),
    0xb0:(2,'ANL C,/%02x'%b1),0xb2:(2,'CPL %02x'%b1),0xb3:(1,'CPL C'),0xb4:(3,'CJNE A,#%02x,%04x'%(b1,rel(pc+3,b2))),0xb5:(3,'CJNE A,%02x,%04x'%(b1,rel(pc+3,b2))),
    0xc0:(2,'PUSH %02x'%b1),0xc2:(2,'CLR %02x'%b1),0xc3:(1,'CLR C'),0xc4:(1,'SWAP A'),0xc5:(2,'XCH A,%02x'%b1),0xd0:(2,'POP %02x'%b1),0xd2:(2,'SETB %02x'%b1),0xd3:(1,'SETB C'),0xd4:(1,'DA A'),
    0xd5:(3,'DJNZ %02x,%04x'%(b1,rel(pc+3,b2))),0xd6:(1,'XCHD A,@R0'),0xd7:(1,'XCHD A,@R1'),0xe0:(1,'MOVX A,@DPTR'),0xe2:(1,'MOVX A,@R0'),0xe3:(1,'MOVX A,@R1'),0xe4:(1,'CLR A'),0xe5:(2,'MOV A,%02x'%b1),
    0xf0:(1,'MOVX @DPTR,A'),0xf2:(1,'MOVX @R0,A'),0xf3:(1,'MOVX @R1,A'),0xf4:(1,'CPL A'),0xf5:(2,'MOV %02x,A'%b1),0xa5:(1,'??a5'),
    0x06:(1,'INC @R0'),0x07:(1,'INC @R1'),0x16:(1,'DEC @R0'),0x17:(1,'DEC @R1'),0x26:(1,'ADD A,@R0'),0x27:(1,'ADD A,@R1'),0x36:(1,'ADDC A,@R0'),0x37:(1,'ADDC A,@R1'),
    0x46:(1,'ORL A,@R0'),0x47:(1,'ORL A,@R1'),0x56:(1,'ANL A,@R0'),0x57:(1,'ANL A,@R1'),0x66:(1,'XRL A,@R0'),0x67:(1,'XRL A,@R1'),0x96:(1,'SUBB A,@R0'),0x97:(1,'SUBB A,@R1'),
    0xb6:(3,'CJNE @R0,#%02x,%04x'%(b1,rel(pc+3,b2))),0xb7:(3,'CJNE @R1,#%02x,%04x'%(b1,rel(pc+3,b2))),0xc6:(1,'XCH A,@R0'),0xc7:(1,'XCH A,@R1'),0xe6:(1,'MOV A,@R0'),0xe7:(1,'MOV A,@R1'),0xf6:(1,'MOV @R0,A'),0xf7:(1,'MOV @R1,A'),0xd8:None}
    if o in T and T[o]: return T[o]
    hi=o&0xf8; r=R(o)
    M={0x08:(1,'INC '+r),0x18:(1,'DEC '+r),0x28:(1,'ADD A,'+r),0x38:(1,'ADDC A,'+r),0x48:(1,'ORL A,'+r),0x58:(1,'ANL A,'+r),0x68:(1,'XRL A,'+r),0x78:(2,'MOV %s,#%02x'%(r,b1)),
       0x88:(2,'MOV %02x,%s'%(b1,r)),0x98:(1,'SUBB A,'+r),0xa8:(2,'MOV %s,%02x'%(r,b1)),0xb8:(3,'CJNE %s,#%02x,%04x'%(r,b1,rel(pc+3,b2))),0xc8:(1,'XCH A,'+r),
       0xd8:(2,'DJNZ %s,%04x'%(r,rel(pc+2,b1))),0xe8:(1,'MOV A,'+r),0xf8:(1,'MOV %s,A'%r)}
    if hi in M: return M[hi]
    return 1,'db %02x'%o
def run(a,n):
    pc=a
    for _ in range(n):
        l,s=dis(pc); print('%04x: %-10s %s'%(pc,d[pc:pc+l].hex(),s)); pc+=l
if __name__=='__main__': run(int(sys.argv[2],16),int(sys.argv[3]))
