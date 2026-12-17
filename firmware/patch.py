# Ebenen Shift, Alt und AltGr fuer NuPhy Air96 V1 (SH68F90 / BYK916, Firmware 1.07), Patch-Version 2
# Haengt sich an 0x67D9 (LCALL 3B3D = Tastenauswertung) ein; Code ab 0xD180 (freier Flash bis 0xD3FF).
# Tabellen im Code-Flash, je Profil 128 Eintraege x 4 Byte im Format der Belegung (Typ, -, Modifikatoren, Code),
# 0 = keine eigene Belegung; Profil 0 (Mac) ab Seitenanfang, Profil 1 (Windows) +0x200:
#   Shift  0xE800 (Makros 24-31)   gilt bei gehaltenem Shift links (E1) oder rechts (E5)
#   Alt    0xE400 (Makros 16-23)   gilt bei gehaltenem Alt/Option links (E2)
#   AltGr  0xE000 (Makros  8-15)   gilt bei gehaltenem Alt/Option rechts (E6)
# Vorrang: Fn > AltGr > Alt > Shift. Hat die Ebene des staerksten gehaltenen Modifikators fuer die Taste
# keinen Eintrag, verhaelt sich die Taste normal. Der Modifikator der Ebene wird fuer die Taste ausgeblendet,
# ausser der Eintrag enthaelt ihn selbst.
# RAM (XDATA): 0x0D80/0x0D90/0x0DA0 je 16 Byte Bitmap "Taste mit Shift/Alt/AltGr-Ebene gedrueckt",
#   0x0DB0 PHYS (gehaltene Modifikatoren, Bits wie im HID-Report), 0x0DB3/0x0DB4 Zwischenspeicher,
#   0x0DB5/0x0DB6 Kennung fuer Erst-Initialisierung.
import struct

HOOK = 0xD180
MAPS, PHYS, VOFF, VMASK, MAG1, MAG2 = 0x0D80, 0x0DB0, 0x0DB3, 0x0DB4, 0x0DB5, 0x0DB6
PROCESS = 0x3B3D
ACC_E7, ACC_E6, ACC_E2 = 0xE7, 0xE6, 0xE2
LAYERS = [('shift', 0xE8, 0x80), ('alt', 0xE4, 0x90), ('altgr', 0xE0, 0xA0)]   # Name, Tabellenseite, Bitmap
VERSION = 2

def assemble(org, prog):
    labels = {}
    def size(ins):
        op = ins[0]
        return {'raw': len(ins[1]) if op == 'raw' else 0}.get(op, None) or SIZES[op]
    SIZES = {'mov_dptr': 3, 'movx_a_dptr': 1, 'movx_dptr_a': 1, 'mov_r_a': 1, 'mov_a_r': 1, 'jz': 2, 'jnz': 2, 'jc': 2, 'jnc': 2,
             'cjne_a_imm': 3, 'mov_r_imm': 2, 'sjmp': 2, 'jb': 3, 'jnb': 3, 'orl_a_r': 1, 'anl_a_r': 1, 'cpl_a': 1,
             'ljmp': 3, 'lcall': 3, 'rr_a': 1, 'anl_a_imm': 2, 'add_a_imm': 2, 'mov_dir_a': 2, 'mov_dir_imm': 3, 'mov_dir_r': 2,
             'movc': 1, 'mul': 1, 'mov_a_dir': 2, 'add_a_r': 1, 'mov_a_imm': 2, 'inc_dptr': 1, 'djnz_r': 2, 'ret': 1, 'clr_a': 1,
             'orl_a_dir': 2, 'anl_a_dir': 2, 'xrl_a_imm': 2, 'setb_c': 1, 'clr_c': 1, 'rl_a': 1, 'label': 0}
    pc = org
    for ins in prog:
        if ins[0] == 'label': labels[ins[1]] = pc
        else: pc += SIZES[ins[0]]
    out = bytearray(); pc = org
    def rel(target, nxt):
        t = labels[target] if isinstance(target, str) else target
        r = t - nxt
        assert -128 <= r <= 127, ('Sprung zu weit', target)
        return r & 0xff
    for ins in prog:
        op, a = ins[0], ins[1:]
        if op == 'label': continue
        n = SIZES[op]; nxt = pc + n
        A = lambda x: labels[x] if isinstance(x, str) else x
        b = {
            'mov_dptr': lambda: [0x90, A(a[0]) >> 8, A(a[0]) & 0xff], 'movx_a_dptr': lambda: [0xE0], 'movx_dptr_a': lambda: [0xF0],
            'mov_r_a': lambda: [0xF8 | a[0]], 'mov_a_r': lambda: [0xE8 | a[0]], 'jz': lambda: [0x60, rel(a[0], nxt)], 'jnz': lambda: [0x70, rel(a[0], nxt)],
            'jc': lambda: [0x40, rel(a[0], nxt)], 'jnc': lambda: [0x50, rel(a[0], nxt)],
            'cjne_a_imm': lambda: [0xB4, a[0], rel(a[1], nxt)], 'mov_r_imm': lambda: [0x78 | a[0], a[1]], 'sjmp': lambda: [0x80, rel(a[0], nxt)],
            'jb': lambda: [0x20, a[0], rel(a[1], nxt)], 'jnb': lambda: [0x30, a[0], rel(a[1], nxt)], 'orl_a_r': lambda: [0x48 | a[0]],
            'anl_a_r': lambda: [0x58 | a[0]], 'cpl_a': lambda: [0xF4], 'ljmp': lambda: [0x02, A(a[0]) >> 8, A(a[0]) & 0xff],
            'lcall': lambda: [0x12, A(a[0]) >> 8, A(a[0]) & 0xff], 'rr_a': lambda: [0x03], 'anl_a_imm': lambda: [0x54, a[0]],
            'add_a_imm': lambda: [0x24, a[0]], 'mov_dir_a': lambda: [0xF5, a[0]], 'mov_dir_imm': lambda: [0x75, a[0], a[1]],
            'mov_dir_r': lambda: [0x88 | a[1], a[0]], 'movc': lambda: [0x93], 'mul': lambda: [0xA4], 'mov_a_dir': lambda: [0xE5, a[0]],
            'add_a_r': lambda: [0x28 | a[0]], 'mov_a_imm': lambda: [0x74, a[0]], 'inc_dptr': lambda: [0xA3], 'djnz_r': lambda: [0xD8 | a[0], rel(a[1], nxt)],
            'ret': lambda: [0x22], 'clr_a': lambda: [0xE4], 'orl_a_dir': lambda: [0x45, a[0]], 'anl_a_dir': lambda: [0x55, a[0]], 'xrl_a_imm': lambda: [0x64, a[0]], 'setb_c': lambda: [0xD3], 'clr_c': lambda: [0xC3], 'rl_a': lambda: [0x23],
        }[op]()
        assert len(b) == n, op
        out += bytes(b); pc = nxt
    return bytes(out), labels

DPL, DPH, B = 0x82, 0x83, 0xF0
BIT_REL, BIT_NOFN = 0x1A, 0x1C   # 1A = Taste losgelassen, 1C = 1 wenn Fn NICHT gehalten

P = [
 ('label', 'HOOK'),
 # --- Erst-Initialisierung des eigenen RAM-Bereichs
 ('mov_dptr', MAG1), ('movx_a_dptr',), ('xrl_a_imm', 0x5A), ('jnz', 'INIT'),
 ('mov_dptr', MAG2), ('movx_a_dptr',), ('xrl_a_imm', 0xC4), ('jz', 'START'),
 ('label', 'INIT'),
 ('mov_dptr', MAPS), ('mov_r_imm', 5, 49), ('clr_a',),
 ('label', 'ILOOP'), ('movx_dptr_a',), ('inc_dptr',), ('djnz_r', 5, 'ILOOP'),
 ('mov_dptr', MAG1), ('mov_a_imm', 0x5A), ('movx_dptr_a',), ('inc_dptr',), ('mov_a_imm', 0xC4), ('movx_dptr_a',),
 ('label', 'START'),
 # --- 1) Gehaltene Modifikatoren mitfuehren (Typ 00 oder 06, Code E1/E5/E2/E6, ohne Zusatz-Modifikatoren)
 ('mov_dptr', 0x0AC9), ('movx_a_dptr',), ('jz', 'TOK'), ('cjne_a_imm', 0x06, 'SL'),
 ('label', 'TOK'),
 ('mov_dptr', 0x0AC7), ('movx_a_dptr',), ('jnz', 'SL'),
 ('mov_dptr', 0x0AC6), ('movx_a_dptr',),
 ('cjne_a_imm', 0xE1, 'C5'), ('mov_r_imm', 6, 0x02), ('sjmp', 'UPD'),
 ('label', 'C5'), ('cjne_a_imm', 0xE5, 'C2'), ('mov_r_imm', 6, 0x20), ('sjmp', 'UPD'),
 ('label', 'C2'), ('cjne_a_imm', 0xE2, 'C6'), ('mov_r_imm', 6, 0x04), ('sjmp', 'UPD'),
 ('label', 'C6'), ('cjne_a_imm', 0xE6, 'SL'), ('mov_r_imm', 6, 0x40),
 ('label', 'UPD'),
 ('mov_dptr', PHYS), ('movx_a_dptr',), ('jb', BIT_REL, 'UREL'), ('orl_a_r', 6), ('sjmp', 'USTO'),
 ('label', 'UREL'), ('mov_r_a', 5), ('mov_a_r', 6), ('cpl_a',), ('anl_a_r', 5),
 ('label', 'USTO'), ('movx_dptr_a',), ('label', 'D0'), ('ljmp', PROCESS),
 # --- 2) Ebenen
 ('label', 'SL'),
 ('mov_dptr', 0x0337), ('movx_a_dptr',), ('mov_r_a', 3), ('jb', ACC_E7, 'D0'),
 ('rr_a',), ('rr_a',), ('rr_a',), ('anl_a_imm', 0x1F), ('mov_r_a', 2),                       # R2 = k/8
 ('mov_a_r', 3), ('anl_a_imm', 0x07), ('mov_dptr', 0x01F7), ('movc',), ('cpl_a',), ('mov_r_a', 4),   # R4 = Bitmaske
 ('jb', BIT_REL, 'REL'),
 # Druecken: alte Markierungen der Taste loeschen
 ('mov_r_imm', 0, 0x80), ('lcall', 'TCLR'), ('mov_r_imm', 0, 0x90), ('lcall', 'TCLR'), ('mov_r_imm', 0, 0xA0), ('lcall', 'TCLR'),
 ('jnb', BIT_NOFN, 'DONE'),                     # Fn gehalten -> normale Fn-Logik
 ('mov_dptr', PHYS), ('movx_a_dptr',), ('mov_r_a', 1), ('jz', 'DONE'),
 ('jnb', ACC_E6, 'NOTG'), ('mov_r_imm', 7, 0xE0), ('mov_r_imm', 0, 0xA0), ('mov_r_imm', 6, 0x40), ('sjmp', 'GOTL'),
 ('label', 'NOTG'), ('jnb', ACC_E2, 'NOTA'), ('mov_r_imm', 7, 0xE4), ('mov_r_imm', 0, 0x90), ('mov_r_imm', 6, 0x04), ('sjmp', 'GOTL'),
 ('label', 'NOTA'), ('anl_a_imm', 0x22), ('jz', 'DONE'), ('mov_r_a', 6), ('mov_r_imm', 7, 0xE8), ('mov_r_imm', 0, 0x80),
 ('label', 'GOTL'),
 ('mov_dptr', VOFF), ('mov_a_r', 0), ('movx_dptr_a',), ('inc_dptr',), ('mov_a_r', 6), ('movx_dptr_a',),
 ('lcall', 'PROF'), ('jnc', 'DONE'),
 ('lcall', 'LOAD'),
 ('mov_a_r', 0), ('orl_a_r', 1), ('orl_a_r', 6), ('orl_a_r', 7), ('jz', 'DONE'),
 ('mov_dptr', VOFF), ('movx_a_dptr',), ('add_a_r', 2), ('mov_dir_a', DPL), ('mov_dir_imm', DPH, MAPS >> 8), ('movx_a_dptr',), ('orl_a_r', 4), ('movx_dptr_a',),
 ('lcall', 'STORE'),
 ('mov_a_r', 6), ('cpl_a',), ('mov_r_a', 5), ('mov_dptr', VMASK), ('movx_a_dptr',), ('anl_a_r', 5), ('cpl_a',), ('mov_r_a', 5),
 ('mov_dptr', 0x0575), ('movx_a_dptr',), ('anl_a_r', 5), ('movx_dptr_a',),
 ('label', 'DONE'), ('ljmp', PROCESS),
 # Loslassen: Ebene suchen, in der die Taste gedrueckt wurde
 ('label', 'REL'),
 ('mov_r_imm', 0, 0x80), ('mov_r_imm', 7, 0xE8), ('lcall', 'TCLR'), ('jc', 'RHIT'),
 ('mov_r_imm', 0, 0x90), ('mov_r_imm', 7, 0xE4), ('lcall', 'TCLR'), ('jc', 'RHIT'),
 ('mov_r_imm', 0, 0xA0), ('mov_r_imm', 7, 0xE0), ('lcall', 'TCLR'), ('jnc', 'DONE'),
 ('label', 'RHIT'),
 ('lcall', 'PROF'), ('jnc', 'DONE'),
 ('lcall', 'LOAD'), ('lcall', 'STORE'),
 ('lcall', PROCESS),
 ('mov_dptr', MAPS), ('mov_r_imm', 5, 48),
 ('label', 'RLOOP'), ('movx_a_dptr',), ('jnz', 'RRET'), ('inc_dptr',), ('djnz_r', 5, 'RLOOP'),
 ('mov_dptr', PHYS), ('movx_a_dptr',), ('mov_dir_a', B), ('mov_dptr', 0x0575), ('movx_a_dptr',), ('orl_a_dir', B), ('movx_dptr_a',),
 ('label', 'RRET'), ('ret',),
 # Unterprogramme
 ('label', 'TCLR'),                               # Bit der Taste in Bitmap R0 loeschen; C=1, wenn es gesetzt war
 ('mov_a_r', 0), ('add_a_r', 2), ('mov_dir_a', DPL), ('mov_dir_imm', DPH, MAPS >> 8),
 ('movx_a_dptr',), ('mov_r_a', 5), ('anl_a_r', 4), ('jz', 'TC0'),
 ('mov_a_r', 4), ('cpl_a',), ('anl_a_r', 5), ('movx_dptr_a',), ('setb_c',), ('ret',),
 ('label', 'TC0'), ('clr_c',), ('ret',),
 ('label', 'PROF'),                               # R5 = Tabellenseite R7 + 2*Profil; C=1 wenn Profil gueltig (0/1)
 ('mov_dptr', 0x0AE8), ('movx_a_dptr',), ('cjne_a_imm', 0x02, 'PF1'), ('label', 'PF1'), ('jnc', 'PF0'),
 ('rl_a',), ('add_a_r', 7), ('mov_r_a', 5), ('setb_c',), ('ret',),
 ('label', 'PF0'), ('clr_c',), ('ret',),
 ('label', 'LOAD'),                               # DPTR = R5:00 + R3*4 ; R0,R1,R6,R7 <- Eintrag
 ('mov_a_r', 3), ('mov_dir_imm', B, 4), ('mul',), ('mov_dir_a', DPL),
 ('mov_a_dir', B), ('add_a_r', 5), ('mov_dir_a', DPH),
 ('clr_a',), ('movc',), ('mov_r_a', 0),
 ('mov_a_imm', 1), ('movc',), ('mov_r_a', 1),
 ('mov_a_imm', 2), ('movc',), ('mov_r_a', 6),
 ('mov_a_imm', 3), ('movc',), ('mov_r_a', 7), ('ret',),
 ('label', 'STORE'),                              # AC6=Code, AC7=Mod, AC8, AC9=Typ
 ('mov_dptr', 0x0AC6), ('mov_a_r', 7), ('movx_dptr_a',), ('inc_dptr',), ('mov_a_r', 6), ('movx_dptr_a',), ('inc_dptr',),
 ('mov_a_r', 1), ('movx_dptr_a',), ('inc_dptr',), ('mov_a_r', 0), ('movx_dptr_a',), ('ret',),
]

CODE, LABELS = assemble(HOOK, P)
FREE_END = 0xD400
TABLES = [(p << 8, 0x400) for _, p, _ in LAYERS]

def build(raw):
    """raw = Firmware 1.07 im ISP-Layout (Original). Liefert gepatchtes Abbild mit leeren Tabellen."""
    img = bytearray(raw)
    assert img[0x67D9:0x67DC] == bytes([0x12, 0x3B, 0x3D]), 'Einhaengepunkt passt nicht'
    end = HOOK + len(CODE)
    assert end <= FREE_END and all(b == 0 for b in img[HOOK:FREE_END]), 'Platz fuer Patch nicht frei'
    img[HOOK:end] = CODE
    img[0x67D9:0x67DC] = bytes([0x12, HOOK >> 8, HOOK & 0xFF])
    for a, n in TABLES: img[a:a + n] = bytes(n)       # Makros 8-31 entfallen
    return bytes(img)

def read_hex(path, size=0xF000):
    m = bytearray(size)
    for l in open(path):
        l = l.strip()
        if l.startswith(':'):
            b = bytes.fromhex(l[1:]); n, a, t = b[0], b[1] << 8 | b[2], b[3]
            if t == 0 and a + n <= size: m[a:a + n] = b[4:4 + n]
    return bytes(m)

def write_hex(path, data):
    out = []
    for a in range(0, len(data), 16):
        ch = data[a:a + 16]; rec = bytes([len(ch), a >> 8, a & 0xFF, 0]) + ch
        out.append(':' + rec.hex().upper() + '%02X' % ((-sum(rec)) & 0xFF))
    open(path, 'w').write('\n'.join(out) + '\n:00000001FF\n')

if __name__ == '__main__':
    # Aufruf: python3 patch.py <ausgelesen.hex> <shift.hex>
    #   ausgelesen.hex = sinowisp read -d nuphy-air96 ausgelesen.hex (Firmware 1.07 der eigenen Tastatur)
    import sys
    if len(sys.argv) != 3: sys.exit(__doc__ or 'python3 patch.py <ausgelesen.hex> <shift.hex>')
    img = build(read_hex(sys.argv[1]))
    write_hex(sys.argv[2], img[:0xF000])
    print('Patch', len(CODE), 'Byte bei', hex(HOOK), '- geschrieben:', sys.argv[2])
