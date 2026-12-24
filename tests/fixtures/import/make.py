"""Draws the invented label, data sheet and parts list that the import tests use. Nothing here is a real product."""
import sys
from PIL import Image, ImageDraw, ImageFont
L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111']
P = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL']
def ean(s):
    assert (10 - sum(int(c) * (3 if i % 2 else 1) for i, c in enumerate(s[:12])) % 10) % 10 == int(s[12]); b = '101'
    for c, p in zip(s[1:7], P[int(s[0])]): b += (L if p == 'L' else G)[int(c)]
    return b + '01010' + ''.join(''.join('1' if x == '0' else '0' for x in L[int(c)]) for c in s[7:]) + '101'
out = sys.argv[1]; F = lambda n, b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), n)
im = Image.new('L', (1200, 760), 255); d = ImageDraw.Draw(im); d.rectangle((20, 20, 1180, 740), outline=0, width=4)
d.text((60, 50), 'TESTWERK', font=F(64, True), fill=0); d.text((60, 140), 'DC POWER SUPPLY', font=F(38), fill=0)
for i, t in enumerate(['Model: TW-350-24', 'Input: 100-240 V~  50/60 Hz  4.5 A', 'Output: 24 V DC  14.6 A  350 W', 'Made for software tests']): d.text((60, 215 + i * 58), t, font=F(36), fill=0)
code = '4006381333931'; x0 = 60
for i, c in enumerate(ean(code)):
    if c == '1': d.rectangle((x0 + i * 5, 480, x0 + i * 5 + 4, 660), fill=0)
d.text((160, 672), code, font=F(36), fill=0); im.save(f'{out}/label.png', optimize=True)
