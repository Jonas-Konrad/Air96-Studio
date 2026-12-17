# Mini 8051 emulator for the instructions used by the patch, plus scenario tests
import struct, patch

import sys
# Usage: python3 test_patch.py <dump.hex>  (your own dump made with sinowisp, not modified)
raw = patch.read_hex(sys.argv[1]) if len(sys.argv) > 1 else sys.exit('python3 test_patch.py <dump.hex>')
IMG = bytearray(patch.build(raw))

class CPU:
    def __init__(s, code, xdata, bits):
        s.code, s.x, s.bits = code, xdata, bits
        s.onprocess = None; s.A = 0; s.B = 0; s.C = 0; s.DPTR = 0; s.R = [0] * 8; s.stack = []; s.calls = []
    def bit(s, b):
        if 0xE0 <= b <= 0xE7: return (s.A >> (b - 0xE0)) & 1
        return s.bits.get(b, 0)
    def rel(s, pc, off): return pc + (off - 256 if off > 127 else off)
    def run(s, pc, maxsteps=5000):
        s.stack.append('TOP')
        for _ in range(maxsteps):
            if pc == patch.PROCESS:
                s.calls.append((bytes(s.x[0xAC6:0xACA]), s.x[0x575]))
                if s.onprocess: s.onprocess()
                ret = s.stack.pop()
                if ret == 'TOP': return
                pc = ret; continue
            o = s.code[pc]; b1 = s.code[pc + 1]; b2 = s.code[pc + 2]
            if o == 0x90: s.DPTR = b1 << 8 | b2; pc += 3
            elif o == 0xE0: s.A = s.x[s.DPTR]; pc += 1
            elif o == 0xF0: s.x[s.DPTR] = s.A; pc += 1
            elif o & 0xF8 == 0xF8: s.R[o & 7] = s.A; pc += 1
            elif o & 0xF8 == 0xE8: s.A = s.R[o & 7]; pc += 1
            elif o == 0x60: pc = s.rel(pc + 2, b1) if s.A == 0 else pc + 2
            elif o == 0x70: pc = s.rel(pc + 2, b1) if s.A != 0 else pc + 2
            elif o == 0x40: pc = s.rel(pc + 2, b1) if s.C else pc + 2
            elif o == 0x50: pc = s.rel(pc + 2, b1) if not s.C else pc + 2
            elif o == 0xB4:
                s.C = 1 if s.A < b1 else 0
                pc = s.rel(pc + 3, b2) if s.A != b1 else pc + 3
            elif o & 0xF8 == 0x78: s.R[o & 7] = b1; pc += 2
            elif o == 0x80: pc = s.rel(pc + 2, b1)
            elif o == 0x20: pc = s.rel(pc + 3, b2) if s.bit(b1) else pc + 3
            elif o == 0x30: pc = s.rel(pc + 3, b2) if not s.bit(b1) else pc + 3
            elif o & 0xF8 == 0x48: s.A |= s.R[o & 7]; pc += 1
            elif o & 0xF8 == 0x58: s.A &= s.R[o & 7]; pc += 1
            elif o == 0xF4: s.A ^= 0xFF; pc += 1
            elif o == 0x02: pc = b1 << 8 | b2
            elif o == 0x12: s.stack.append(pc + 3); pc = b1 << 8 | b2
            elif o == 0x03: s.A = ((s.A >> 1) | (s.A << 7)) & 0xFF; pc += 1
            elif o == 0x54: s.A &= b1; pc += 2
            elif o == 0x24: t = s.A + b1; s.C = t >> 8; s.A = t & 0xFF; pc += 2
            elif o & 0xF8 == 0x28: t = s.A + s.R[o & 7]; s.C = t >> 8; s.A = t & 0xFF; pc += 1
            elif o == 0xF5: s.setdir(b1, s.A); pc += 2
            elif o == 0x75: s.setdir(b1, b2); pc += 3
            elif o & 0xF8 == 0x88: s.setdir(b1, s.R[o & 7]); pc += 2
            elif o == 0x93: s.A = s.code[(s.A + s.DPTR) & 0xFFFF]; pc += 1
            elif o == 0xA4: t = s.A * s.B; s.A = t & 0xFF; s.B = t >> 8; s.C = 0; pc += 1
            elif o == 0xE5: s.A = s.getdir(b1); pc += 2
            elif o == 0x74: s.A = b1; pc += 2
            elif o == 0xA3: s.DPTR = (s.DPTR + 1) & 0xFFFF; pc += 1
            elif o & 0xF8 == 0xD8:
                r = o & 7; s.R[r] = (s.R[r] - 1) & 0xFF
                pc = s.rel(pc + 2, b1) if s.R[r] else pc + 2
            elif o == 0x22:
                ret = s.stack.pop()
                if ret == 'TOP': return
                pc = ret
            elif o == 0xE4: s.A = 0; pc += 1
            elif o == 0xD3: s.C = 1; pc += 1
            elif o == 0xC3: s.C = 0; pc += 1
            elif o == 0x23: s.A = ((s.A << 1) | (s.A >> 7)) & 0xFF; pc += 1
            elif o == 0x45: s.A |= s.getdir(b1); pc += 2
            elif o == 0x55: s.A &= s.getdir(b1); pc += 2
            elif o == 0x64: s.A ^= b1; pc += 2
            else: raise Exception('instruction not emulated %02x at %04x' % (o, pc))
        raise Exception('endless loop')
    def setdir(s, a, v):
        if a == 0x82: s.DPTR = (s.DPTR & 0xFF00) | v
        elif a == 0x83: s.DPTR = (s.DPTR & 0xFF) | (v << 8)
        elif a == 0xF0: s.B = v
        else: raise Exception('dir %x' % a)
    def getdir(s, a):
        if a == 0xF0: return s.B
        raise Exception('dir %x' % a)

class KB:
    """Simulates the firmware's view: key event -> hook -> 'processing' (3B3D) updates the report modifiers like the real firmware."""
    def __init__(s, code, profile=0):
        s.code = code; s.x = bytearray(0x1000); s.fn = False; s.profile = profile; s.log = []
        for i in range(len(s.x)): s.x[i] = 0xA7   # random RAM content after power-on
        s.x[0x575] = 0
        s.x[0xAE8] = profile
    def event(s, k, value, release):
        s.x[0x337] = k
        s.x[0xAC6:0xACA] = bytes([value & 0xFF, (value >> 8) & 0xFF, (value >> 16) & 0xFF, value >> 24])
        cpu = CPU(s.code, s.x, {0x1A: 1 if release else 0, 0x1C: 0 if s.fn else 1})
        s.x[0x575] = s.x[0x575]
        def fw():
            sent = bytes(s.x[0xAC6:0xACA]); typ, mods, code = sent[3], sent[1], sent[0]
            if typ == 6 and 0xE0 <= code <= 0xE7:
                bit = 1 << (code - 0xE0)
                s.x[0x575] = (s.x[0x575] & ~bit & 0xFF) if release else (s.x[0x575] | bit)
            elif typ == 0:
                s.x[0x575] = (s.x[0x575] & ~mods & 0xFF) if release else (s.x[0x575] | mods)
        cpu.onprocess = fw
        cpu.run(patch.LABELS['HOOK'])
        assert len(cpu.calls) == 1, cpu.calls
        sent, mods_before = cpu.calls[0]
        typ, mods, code = sent[3], sent[1], sent[0]
        s.log.append((k, 'release' if release else 'press', '%08x' % struct.unpack('>I', bytes([typ, sent[2], mods, code]))[0]))
        return '%08x' % struct.unpack('>I', bytes([typ, sent[2], mods, code]))[0]

PAGE = {'shift': 0xE800, 'alt': 0xE400, 'altgr': 0xE000}
def setshift(img, profile, k, value, layer='shift'):
    o = PAGE[layer] + profile * 0x200 + k * 4
    img[o:o + 4] = struct.pack('>I', value)

ok = True
def check(name, cond):
    global ok
    print(('OK   ' if cond else 'FAIL ') + name)
    ok &= bool(cond)

LSHIFT = 0x060000E1
img = bytearray(IMG)
setshift(img, 0, 30, 0x00000034)    # Mac: key 30 with Shift -> code 34 without Shift
setshift(img, 0, 40, 0x00000220)    # Mac: key 40 with Shift -> Shift+3 (entry wants Shift itself)
setshift(img, 1, 30, 0x00000035)    # Win: key 30 -> code 35
setshift(img, 0, 6, 0x0000003A)     # Mac: slot key 6 (type 02) with Shift -> F1

# 1 normal key without Shift
kb = KB(img)
check('without Shift unchanged', kb.event(30, 0x0000001A, False) == '0000001a' and kb.event(30, 0x0000001A, True) == '0000001a')
# 2 Shift + key 30, release key first, then Shift
kb = KB(img)
kb.event(4, LSHIFT, False); check('Shift pressed -> report Shift', kb.x[0x575] == 0x02)
r = kb.event(30, 0x0000001A, False); check('Shift layer gives 34', r == '00000034'); check('Shift hidden for the key', kb.x[0x575] == 0x00)
r = kb.event(30, 0x0000001A, True); check('release gives the same 34', r == '00000034')
# after release Shift must be active again (the hook restores it after PROCESS)
check('Shift back in the report afterwards', kb.x[0x575] == 0x02)
kb.event(4, LSHIFT, True); check('Shift released -> report empty', kb.x[0x575] == 0x00)
# 3 release Shift first, then the key -> no stuck Shift
kb = KB(img)
kb.event(4, LSHIFT, False); kb.event(30, 0x1A, False); kb.event(4, LSHIFT, True)
r = kb.event(30, 0x1A, True); check('Shift released first: key gives 34 on release', r == '00000034'); check('no stuck Shift', kb.x[0x575] == 0)
# 4 entry with its own Shift
kb = KB(img)
kb.event(4, LSHIFT, False); r = kb.event(40, 0x00000005, False)
check('entry with Shift: Shift stays', r == '00000220' and kb.x[0x575] & 0x02)
kb.event(40, 0x5, True); kb.event(4, LSHIFT, True); check('clean afterwards', kb.x[0x575] == 0)
# 5 key without Shift entry
kb = KB(img)
kb.event(4, LSHIFT, False); r = kb.event(31, 0x00000016, False); check('no entry: normal with Shift', r == '00000016' and kb.x[0x575] == 0x02)
# 6 Fn held -> no Shift layer
kb = KB(img); kb.fn = True
kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('Fn held: normal logic', r == '0000001a')
# 7 Windows profile
kb = KB(img, profile=1)
kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('Windows table', r == '00000035')
# 8 right Shift key
kb = KB(img)
kb.event(82, 0x060000E5, False); r = kb.event(30, 0x1A, False); check('right Shift', r == '00000034' and kb.x[0x575] == 0)
kb.event(30, 0x1A, True); check('right Shift restored', kb.x[0x575] == 0x20)
# 9 slot key (type 02)
kb = KB(img)
kb.event(4, LSHIFT, False); r = kb.event(6, 0x02000000, False); check('Fn slot key with Shift -> F1', r == '0000003a')
# 10 key >= 128 unchanged
kb = KB(img)
kb.event(4, LSHIFT, False); r = kb.event(130, 0x1A, False); check('index >=128 unchanged', r == '0000001a')
# 11 invalid profile
kb = KB(img, profile=2)
kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('profile 2 (unknown) unchanged', r == '0000001a')
# 12 empty table (as installed) -> everything as before
kb = KB(IMG)
kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('empty table: like original', r == '0000001a' and kb.x[0x575] == 0x02)
# 13 two Shift-layer keys at once, Shift returns only after both
kb = KB(img)
kb.event(4, LSHIFT, False); kb.event(30, 0x1A, False); kb.event(6, 0x02000000, False)
kb.event(30, 0x1A, True); check('one of two released: Shift stays hidden', kb.x[0x575] == 0)
kb.event(6, 0x02000000, True); check('both released: Shift is back', kb.x[0x575] == 0x02)
# ---------- Alt and AltGr ----------
LALT, RALT, RSHIFT = 0x060000E2, 0x060000E6, 0x060000E5
setshift(img, 0, 30, 0x00000036, 'alt')      # Alt + key 30 -> code 36
setshift(img, 0, 30, 0x00000037, 'altgr')    # AltGr + key 30 -> code 37
setshift(img, 0, 50, 0x00004014, 'altgr')    # AltGr + key 50 -> AltGr+Q (keeps AltGr)
setshift(img, 1, 30, 0x00000038, 'alt')      # Windows profile
kb = KB(img)
kb.event(11, LALT, False); check('Alt pressed -> report Alt', kb.x[0x575] == 0x04)
r = kb.event(30, 0x1A, False); check('Alt layer gives 36', r == '00000036' and kb.x[0x575] == 0)
r = kb.event(30, 0x1A, True); check('Alt layer release 36', r == '00000036' and kb.x[0x575] == 0x04)
kb.event(11, LALT, True); check('Alt released -> empty', kb.x[0x575] == 0)
kb = KB(img)
kb.event(53, RALT, False); r = kb.event(30, 0x1A, False); check('AltGr layer gives 37', r == '00000037' and kb.x[0x575] == 0)
kb.event(53, RALT, True); r = kb.event(30, 0x1A, True); check('AltGr released first: release 37, nothing stuck', r == '00000037' and kb.x[0x575] == 0)
kb = KB(img)
kb.event(53, RALT, False); r = kb.event(50, 0x14, False); check('AltGr entry with AltGr keeps AltGr', r == '00004014' and kb.x[0x575] == 0x40)
kb.event(50, 0x14, True); kb.event(53, RALT, True); check('clean afterwards (AltGr)', kb.x[0x575] == 0)
kb = KB(img)
kb.event(53, RALT, False); r = kb.event(31, 0x16, False); check('AltGr without entry: normal with AltGr', r == '00000016' and kb.x[0x575] == 0x40)
kb = KB(img)
kb.event(4, LSHIFT, False); kb.event(53, RALT, False); r = kb.event(30, 0x1A, False)
check('Shift+AltGr: AltGr wins, Shift stays', r == '00000037' and kb.x[0x575] == 0x02)
kb.event(30, 0x1A, True); check('Shift+AltGr: both back after release', kb.x[0x575] == 0x42)
kb = KB(img)
kb.event(11, LALT, False); kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('Alt before Shift', r == '00000036' and kb.x[0x575] == 0x02)
kb = KB(img); kb.fn = True
kb.event(53, RALT, False); r = kb.event(30, 0x1A, False); check('Fn wins over AltGr', r == '0000001a')
kb = KB(img, profile=1)
kb.event(11, LALT, False); r = kb.event(30, 0x1A, False); check('Alt layer Windows table', r == '00000038')
kb = KB(img)   # key pressed with Shift, then Alt added, then released: release comes from the Shift table
kb.event(4, LSHIFT, False); kb.event(30, 0x1A, False); kb.event(11, LALT, False); r = kb.event(30, 0x1A, True)
check('release from the layer of the press', r == '00000034')
kb = KB(img)   # layer key pressed, Fn pressed, key released
kb.event(4, LSHIFT, False); kb.event(30, 0x1A, False); kb.fn = True; r = kb.event(30, 0x1A, True); check('Fn pressed while held: release still matches', r == '00000034')
print('ALL TESTS OK' if ok else 'FAILED')
