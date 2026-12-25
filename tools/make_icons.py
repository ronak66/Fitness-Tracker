#!/usr/bin/env python3
"""Generate the app icons (no third-party deps).

A 3x3 grid of rounded dots on a near-black field - a calendar of coloured days.
Run:  python3 tools/make_icons.py
"""
import struct, zlib, os

BG     = (14, 14, 16)
GREEN  = (50, 189, 124)
YELLOW = (245, 179, 43)
RED    = (240, 86, 91)

PATTERN = [
    [GREEN,  GREEN,  YELLOW],
    [YELLOW, GREEN,  GREEN ],
    [GREEN,  RED,    GREEN ],
]

SS = 3  # supersampling factor


def rounded_rect_cover(px, py, x0, y0, w, h, r):
    """Is point (px,py) inside the rounded rect?"""
    x1, y1 = x0 + w, y0 + h
    if px < x0 or px > x1 or py < y0 or py > y1:
        return False
    cx = min(max(px, x0 + r), x1 - r)
    cy = min(max(py, y0 + r), y1 - r)
    return (px - cx) ** 2 + (py - cy) ** 2 <= r * r


def render(size, inset_ratio):
    """Return RGB rows for one icon."""
    S = size * SS
    content = S * inset_ratio
    origin = (S - content) / 2.0
    gap = content * 0.085
    cell = (content - gap * 2) / 3.0
    radius = cell * 0.30

    # pre-compute each dot's box
    dots = []
    for row in range(3):
        for col in range(3):
            x0 = origin + col * (cell + gap)
            y0 = origin + row * (cell + gap)
            dots.append((x0, y0, PATTERN[row][col]))

    rows = []
    for y in range(size):
        line = bytearray()
        for x in range(size):
            acc = [0, 0, 0]
            for sy in range(SS):
                py = y * SS + sy + 0.5
                for sx in range(SS):
                    px = x * SS + sx + 0.5
                    c = BG
                    for (dx, dy, col) in dots:
                        if dx - 1 <= px <= dx + cell + 1 and dy - 1 <= py <= dy + cell + 1:
                            if rounded_rect_cover(px, py, dx, dy, cell, cell, radius):
                                c = col
                            break
                    acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]
            n = SS * SS
            line += bytes((acc[0] // n, acc[1] // n, acc[2] // n))
        rows.append(bytes(line))
    return rows


def write_png(path, size, rows):
    raw = b''.join(b'\x00' + r for r in rows)

    def chunk(tag, data):
        return (struct.pack('>I', len(data)) + tag + data
                + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))

    png = (b'\x89PNG\r\n\x1a\n'
           + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
           + chunk(b'IDAT', zlib.compress(raw, 9))
           + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)
    print(f'{path}  {size}x{size}  {len(png)/1024:.1f} KB')


if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', 'icons')
    os.makedirs(out, exist_ok=True)
    for size, inset, name in [
        (180, 0.72, 'icon-180.png'),
        (192, 0.72, 'icon-192.png'),
        (512, 0.72, 'icon-512.png'),
        (512, 0.56, 'icon-512-maskable.png'),
    ]:
        write_png(os.path.join(out, name), size, render(size, inset))
