# Mini-8051-Emulator fuer die Befehle im Patch und Szenario-Tests
import struct, patch

import sys
# Aufruf: python3 test_patch.py <ausgelesen.hex>  (eigener Auszug mit sinowisp, wird nicht verändert)
raw = patch.read_hex(sys.argv[1]) if len(sys.argv) > 1 else sys.exit('python3 test_patch.py <ausgelesen.hex>')
IMG = bytearray(patch.build(raw))

class CPU:
    def __init__(s, code, xdata, bits):
        s.code, s.x, s.bits = code, xdata, bits
        s.onprocess = None; s.A = 0; s.B = 0; s.C = 0; s.DPTR = 0; s.R = [0] * 8; s.stack = []; s.calls = []
    def bit(s, b):
        if b == 0xE7: return (s.A >> 7) & 1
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
            elif o == 0x45: s.A |= s.getdir(b1); pc += 2
            elif o == 0x55: s.A &= s.getdir(b1); pc += 2
            elif o == 0x64: s.A ^= b1; pc += 2
            else: raise Exception('Befehl nicht emuliert %02x bei %04x' % (o, pc))
        raise Exception('Endlosschleife')
    def setdir(s, a, v):
        if a == 0x82: s.DPTR = (s.DPTR & 0xFF00) | v
        elif a == 0x83: s.DPTR = (s.DPTR & 0xFF) | (v << 8)
        elif a == 0xF0: s.B = v
        else: raise Exception('dir %x' % a)
    def getdir(s, a):
        if a == 0xF0: return s.B
        raise Exception('dir %x' % a)

class KB:
    """Simuliert die Firmware-Sicht: Tastenereignis -> Hook -> 'Verarbeitung' (3B3D) aktualisiert Report-Modifikatoren wie die echte Firmware."""
    def __init__(s, code, profile=0):
        s.code = code; s.x = bytearray(0x1000); s.fn = False; s.profile = profile; s.log = []
        for i in range(len(s.x)): s.x[i] = 0xA7   # zufaelliger RAM-Inhalt nach dem Einschalten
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
        s.log.append((k, 'los' if release else 'drueck', '%08x' % struct.unpack('>I', bytes([typ, sent[2], mods, code]))[0]))
        return '%08x' % struct.unpack('>I', bytes([typ, sent[2], mods, code]))[0]

def setshift(img, profile, k, value):
    o = 0xE800 + profile * 0x200 + k * 4
    img[o:o + 4] = struct.pack('>I', value)

ok = True
def check(name, cond):
    global ok
    print(('OK   ' if cond else 'FEHL ') + name)
    ok &= bool(cond)

LSHIFT = 0x060000E1
img = bytearray(IMG)
setshift(img, 0, 30, 0x00000034)    # Mac: Taste 30 mit Shift -> Code 34 ohne Shift
setshift(img, 0, 40, 0x00000220)    # Mac: Taste 40 mit Shift -> Shift+3 (Eintrag will selbst Shift)
setshift(img, 1, 30, 0x00000035)    # Win: Taste 30 -> Code 35
setshift(img, 0, 6, 0x0000003A)     # Mac: Slot-Taste 6 (Typ 02) mit Shift -> F1

# 1 normale Taste ohne Shift
kb = KB(img)
check('ohne Shift unveraendert', kb.event(30, 0x0000001A, False) == '0000001a' and kb.event(30, 0x0000001A, True) == '0000001a')
# 2 Shift + Taste 30, Loslassen in Reihenfolge Taste, Shift
kb = KB(img)
kb.event(4, LSHIFT, False); check('Shift gedrueckt -> Report Shift', kb.x[0x575] == 0x02)
r = kb.event(30, 0x0000001A, False); check('Shift-Ebene liefert 34', r == '00000034'); check('Shift fuer die Taste ausgeblendet', kb.x[0x575] == 0x00)
r = kb.event(30, 0x0000001A, True); check('Loslassen liefert dieselbe 34', r == '00000034')
# nach Loslassen muss Shift wieder aktiv sein (der Hook ergaenzt nach PROCESS)
check('Shift danach wieder im Report', kb.x[0x575] == 0x02)
kb.event(4, LSHIFT, True); check('Shift los -> Report leer', kb.x[0x575] == 0x00)
# 3 Shift zuerst loslassen, dann Taste -> kein haengendes Shift
kb = KB(img)
kb.event(4, LSHIFT, False); kb.event(30, 0x1A, False); kb.event(4, LSHIFT, True)
r = kb.event(30, 0x1A, True); check('Shift zuerst los: Taste liefert 34 beim Loslassen', r == '00000034'); check('kein haengendes Shift', kb.x[0x575] == 0)
# 4 Eintrag mit eigenem Shift
kb = KB(img)
kb.event(4, LSHIFT, False); r = kb.event(40, 0x00000005, False)
check('Eintrag mit Shift: Shift bleibt', r == '00000220' and kb.x[0x575] & 0x02)
kb.event(40, 0x5, True); kb.event(4, LSHIFT, True); check('danach sauber', kb.x[0x575] == 0)
# 5 Taste ohne Shift-Eintrag
kb = KB(img)
kb.event(4, LSHIFT, False); r = kb.event(31, 0x00000016, False); check('ohne Eintrag: normal mit Shift', r == '00000016' and kb.x[0x575] == 0x02)
# 6 Fn gehalten -> keine Shift-Ebene
kb = KB(img); kb.fn = True
kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('Fn gehalten: normale Logik', r == '0000001a')
# 7 Windows-Profil
kb = KB(img, profile=1)
kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('Windows-Tabelle', r == '00000035')
# 8 rechte Shift-Taste
kb = KB(img)
kb.event(82, 0x060000E5, False); r = kb.event(30, 0x1A, False); check('rechtes Shift', r == '00000034' and kb.x[0x575] == 0)
kb.event(30, 0x1A, True); check('rechtes Shift wiederhergestellt', kb.x[0x575] == 0x20)
# 9 Slot-Taste (Typ 02)
kb = KB(img)
kb.event(4, LSHIFT, False); r = kb.event(6, 0x02000000, False); check('Fn-Slot-Taste mit Shift -> F1', r == '0000003a')
# 10 Taste >= 128 unveraendert
kb = KB(img)
kb.event(4, LSHIFT, False); r = kb.event(130, 0x1A, False); check('Index >=128 unveraendert', r == '0000001a')
# 11 Profil ungueltig
kb = KB(img, profile=2)
kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('Profil 2 (unbekannt) unveraendert', r == '0000001a')
# 12 leere Tabelle (Auslieferungszustand) -> alles wie bisher
kb = KB(IMG)
kb.event(4, LSHIFT, False); r = kb.event(30, 0x1A, False); check('leere Tabelle: wie Original', r == '0000001a' and kb.x[0x575] == 0x02)
# 13 zwei Shift-Tasten gleichzeitig, Shift erst nach beiden
kb = KB(img)
kb.event(4, LSHIFT, False); kb.event(30, 0x1A, False); kb.event(6, 0x02000000, False)
kb.event(30, 0x1A, True); check('eine von zwei los: Shift bleibt ausgeblendet', kb.x[0x575] == 0)
kb.event(6, 0x02000000, True); check('beide los: Shift wieder da', kb.x[0x575] == 0x02)
print('ALLE TESTS OK' if ok else 'FEHLER')
