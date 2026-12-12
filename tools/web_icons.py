#!/usr/bin/env python3
"""App-Symbole (PNG) für die installierbare PC-/Windows-Version aus dem «Fr.»-Symbol von Android.
Nur Python-Bordmittel (zlib) – kein Pillow nötig, damit der Build überall gleich läuft.
Aufruf aus build_www.py: write_icons(ziel_ordner)."""
import re, zlib, struct, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
BG = (0x17, 0x32, 0x5A)


def _paths():
    src = (ROOT / 'android/app/src/main/res/drawable/ic_launcher_foreground.xml').read_text(encoding='utf-8')
    return re.findall(r'fillColor="#([0-9A-Fa-f]{6})"\s+android:pathData="([^"]+)"', src)


def _flatten(d):
    """Pfad (M, H, V, L, C, A, Z) in Polygone umwandeln – gleiche Regeln wie tools/ios_assets.py."""
    toks = re.findall(r'[MHVLCAZmhvlcaz]|-?\d*\.?\d+', d)
    polys, cur, x, y, i, cmd = [], [], 0.0, 0.0, 0, None
    while i < len(toks):
        t = toks[i]
        if re.fullmatch(r'[A-Za-z]', t): cmd = t; i += 1
        if cmd in 'Zz':
            if cur: polys.append(cur); cur = []
            continue
        if cmd == 'M': x, y = float(toks[i]), float(toks[i+1]); i += 2; cur = [(x, y)]; cmd = 'L'
        elif cmd == 'L': x, y = float(toks[i]), float(toks[i+1]); i += 2; cur.append((x, y))
        elif cmd == 'H': x = float(toks[i]); i += 1; cur.append((x, y))
        elif cmd == 'V': y = float(toks[i]); i += 1; cur.append((x, y))
        elif cmd == 'C':
            x1, y1, x2, y2, x3, y3 = map(float, toks[i:i+6]); i += 6
            for k in range(1, 17):
                s = k / 16; a = (1-s)**3; b = 3*(1-s)**2*s; c = 3*(1-s)*s**2; e = s**3
                cur.append((a*x+b*x1+c*x2+e*x3, a*y+b*y1+c*y2+e*y3))
            x, y = x3, y3
        elif cmd == 'A':
            x, y = float(toks[i+5]), float(toks[i+6]); i += 7; cur.append((x, y))
        else: i += 1
    if cur: polys.append(cur)
    return polys


def _fill(cov, W, pts):
    """Polygon (gerade/ungerade-Regel) in die Abdeckungsmaske W×W setzen (Werte 0/1)."""
    n = len(pts)
    ys = [p[1] for p in pts]
    for row in range(max(0, int(min(ys))), min(W, int(max(ys)) + 1)):
        yc = row + 0.5; xs = []
        for j in range(n):
            (x0, y0), (x1, y1) = pts[j], pts[(j + 1) % n]
            if (y0 <= yc < y1) or (y1 <= yc < y0):
                xs.append(x0 + (yc - y0) * (x1 - x0) / (y1 - y0))
        xs.sort(); base = row * W
        for a, b in zip(xs[0::2], xs[1::2]):
            s, e = max(0, int(a + 0.5)), min(W, int(b + 0.5))
            if e > s: cov[base + s:base + e] = b'\x01' * (e - s)


def render(size, scale):
    """size×size RGB-Pixel (bytes). scale = Anteil des Symbols an der Fläche."""
    ss = 3; W = size * ss
    layers = []
    for n, (col, d) in enumerate(_paths()):
        rgb = tuple(int(col[j:j+2], 16) for j in (0, 2, 4))
        g = (0.78, -12) if n == 0 else (1.0, 0)          # wie Android-Symbol (erste Gruppe skaliert/verschoben)
        k = W / 512 * scale; off = W * (1 - scale) / 2
        cov = bytearray(W * W)
        for poly in _flatten(d):
            pts = [(((px-256)*g[0]+256)*k+off, ((py-256)*g[0]+256+g[1])*k+off) for px, py in poly]
            if len(pts) > 2: _fill(cov, W, pts)
        layers.append((rgb, cov))
    out = bytearray(size * size * 3)
    for y in range(size):
        for x in range(size):
            r, gg, b = BG
            for rgb, cov in layers:
                c = 0
                for dy in range(ss):
                    o = (y*ss + dy) * W + x*ss
                    c += cov[o] + cov[o+1] + cov[o+2]
                if c:
                    a = c / (ss*ss)
                    r = r + (rgb[0]-r)*a; gg = gg + (rgb[1]-gg)*a; b = b + (rgb[2]-b)*a
            i = (y*size + x) * 3
            out[i] = int(r + .5); out[i+1] = int(gg + .5); out[i+2] = int(b + .5)
    return bytes(out)


def png(size, rgb):
    raw = b''.join(b'\x00' + rgb[y*size*3:(y+1)*size*3] for y in range(size))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b'')


ICONS = [('icon-192.png', 192, 1.3), ('icon-512.png', 512, 1.3), ('icon-maskable-512.png', 512, 1.0)]


def write_icons(out):
    out = pathlib.Path(out)
    for name, size, scale in ICONS:
        (out / name).write_bytes(png(size, render(size, scale)))
    return [n for n, _, _ in ICONS]


if __name__ == '__main__':
    import sys
    print(write_icons(sys.argv[1] if len(sys.argv) > 1 else '.'))
