# Shift, Alt and AltGr layers for the NuPhy Air96 V1 (SH68F90 / BYK916, firmware 1.07), patch version 2
# Hooks into 0x67D9 (LCALL 3B3D = key processing); code at 0xD180 (free flash up to 0xD3FF).
# Tables in code flash, 128 entries x 4 bytes per profile in keymap format (type, -, modifiers, code),
# 0 = no own assignment; profile 0 (Mac) at the start of the page, profile 1 (Windows) at +0x200:
#   Shift  0xE800 (macros 24-31)   active while left (E1) or right (E5) Shift is held
#   Alt    0xE400 (macros 16-23)   active while left Alt/Option (E2) is held
#   AltGr  0xE000 (macros  8-15)   active while right Alt/Option (E6) is held
# Priority: Fn > AltGr > Alt > Shift. If the layer of the strongest held modifier has no entry for the key,
# the key behaves normally. The layer's modifier is hidden for that key unless the entry contains it itself.
# RAM (XDATA): 0x0D80/0x0D90/0x0DA0 16-byte bitmaps "key pressed on Shift/Alt/AltGr layer",
#   0x0DB0 PHYS (held modifiers, bits as in the HID report), 0x0DB3/0x0DB4 scratch,
#   0x0DB5/0x0DB6 magic bytes for first-time initialisation.
import struct

HOOK = 0xD180
MAPS, PHYS, VOFF, VMASK, MAG1, MAG2 = 0x0D80, 0x0DB0, 0x0DB3, 0x0DB4, 0x0DB5, 0x0DB6
PROCESS = 0x3B3D
ACC_E7, ACC_E6, ACC_E2 = 0xE7, 0xE6, 0xE2
LAYERS = [('shift', 0xE8, 0x80), ('alt', 0xE4, 0x90), ('altgr', 0xE0, 0xA0)]   # name, table page, bitmap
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
        assert -128 <= r <= 127, ('jump too far', target)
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
BIT_REL, BIT_NOFN = 0x1A, 0x1C   # 1A = key released, 1C = 1 if Fn is NOT held

P = [
 ('label', 'HOOK'),
 # --- first-time initialisation of our own RAM area
 ('mov_dptr', MAG1), ('movx_a_dptr',), ('xrl_a_imm', 0x5A), ('jnz', 'INIT'),
 ('mov_dptr', MAG2), ('movx_a_dptr',), ('xrl_a_imm', 0xC4), ('jz', 'START'),
 ('label', 'INIT'),
 ('mov_dptr', MAPS), ('mov_r_imm', 5, 49), ('clr_a',),
 ('label', 'ILOOP'), ('movx_dptr_a',), ('inc_dptr',), ('djnz_r', 5, 'ILOOP'),
 ('mov_dptr', MAG1), ('mov_a_imm', 0x5A), ('movx_dptr_a',), ('inc_dptr',), ('mov_a_imm', 0xC4), ('movx_dptr_a',),
 ('label', 'START'),
 # --- 1) Track held modifiers (type 00 or 06, code E1/E5/E2/E6, no extra modifiers)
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
 # --- 2) Layers
 ('label', 'SL'),
 ('mov_dptr', 0x0337), ('movx_a_dptr',), ('mov_r_a', 3), ('jb', ACC_E7, 'D0'),
 ('rr_a',), ('rr_a',), ('rr_a',), ('anl_a_imm', 0x1F), ('mov_r_a', 2),                       # R2 = k/8
 ('mov_a_r', 3), ('anl_a_imm', 0x07), ('mov_dptr', 0x01F7), ('movc',), ('cpl_a',), ('mov_r_a', 4),   # R4 = bit mask
 ('jb', BIT_REL, 'REL'),
 # Press: clear old marks of this key
 ('mov_r_imm', 0, 0x80), ('lcall', 'TCLR'), ('mov_r_imm', 0, 0x90), ('lcall', 'TCLR'), ('mov_r_imm', 0, 0xA0), ('lcall', 'TCLR'),
 ('jnb', BIT_NOFN, 'DONE'),                     # Fn held -> normal Fn logic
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
 # Release: find the layer the key was pressed on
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
 # Subroutines
 ('label', 'TCLR'),                               # clear the key's bit in bitmap R0; C=1 if it was set
 ('mov_a_r', 0), ('add_a_r', 2), ('mov_dir_a', DPL), ('mov_dir_imm', DPH, MAPS >> 8),
 ('movx_a_dptr',), ('mov_r_a', 5), ('anl_a_r', 4), ('jz', 'TC0'),
 ('mov_a_r', 4), ('cpl_a',), ('anl_a_r', 5), ('movx_dptr_a',), ('setb_c',), ('ret',),
 ('label', 'TC0'), ('clr_c',), ('ret',),
 ('label', 'PROF'),                               # R5 = table page R7 + 2*profile; C=1 if the profile is valid (0/1)
 ('mov_dptr', 0x0AE8), ('movx_a_dptr',), ('cjne_a_imm', 0x02, 'PF1'), ('label', 'PF1'), ('jnc', 'PF0'),
 ('rl_a',), ('add_a_r', 7), ('mov_r_a', 5), ('setb_c',), ('ret',),
 ('label', 'PF0'), ('clr_c',), ('ret',),
 ('label', 'LOAD'),                               # DPTR = R5:00 + R3*4 ; R0,R1,R6,R7 <- entry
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
    """raw = firmware 1.07 in ISP layout (original). Returns the patched image with empty tables."""
    img = bytearray(raw)
    assert img[0x67D9:0x67DC] == bytes([0x12, 0x3B, 0x3D]), 'hook point does not match'
    end = HOOK + len(CODE)
    assert end <= FREE_END and all(b == 0 for b in img[HOOK:FREE_END]), 'space for the patch is not free'
    img[HOOK:end] = CODE
    img[0x67D9:0x67DC] = bytes([0x12, HOOK >> 8, HOOK & 0xFF])
    for a, n in TABLES: img[a:a + n] = bytes(n)       # macros 8-31 are dropped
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
    # Usage: python3 patch.py <dump.hex> <patched.hex>
    #   dump.hex = sinowisp read -d nuphy-air96 dump.hex (firmware 1.07 of your own keyboard)
    import sys
    if len(sys.argv) != 3: sys.exit(__doc__ or 'python3 patch.py <dump.hex> <patched.hex>')
    img = build(read_hex(sys.argv[1]))
    write_hex(sys.argv[2], img[:0xF000])
    print('Patch', len(CODE), 'bytes at', hex(HOOK), '- written:', sys.argv[2])
