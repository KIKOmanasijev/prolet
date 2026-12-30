"""The Cyrillic letters К and Ќ are mixed up in Pixelify Sans: swap them. Run again after an update of the font (needs fonttools and brotli)."""
import sys
from fontTools.ttLib import TTFont
f = TTFont(sys.argv[1])
for t in f['cmap'].tables:
    if 0x41A in t.cmap and 0x40C in t.cmap and f['glyf'][t.cmap[0x41A]].yMax > f['glyf'][t.cmap[0x40C]].yMax:
        t.cmap[0x41A], t.cmap[0x40C] = t.cmap[0x40C], t.cmap[0x41A]
f.flavor = 'woff2'; f.save(sys.argv[2])
c = f.getBestCmap(); print({chr(k): f['glyf'][c[k]].yMax for k in (0x41A, 0x40C, 0x43A, 0x45C)})
