# Junta os prints de cada assunto numa folha. Uso: python3 -I folhas.py <pasta dos prints> <saída>
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
FOLHAS = {
    '1-comprar': 'p1 p2 p3 p4 p5', '2-entrar-e-continuar': 'e1 e2 e3 c1 c2', '3-emails-e-empresa': 'm1 m2 m3 s1',
    '4-reembolso-recusado-e-disputa': 'r1 r2 r3 d1', '5-parceiro': 't1 t2 t3 t4 t5', '6-console-reembolso': 'k1 k2 k3',
    '7-console-disputa-e-conferencia': 'k4 k5 k6 k7',
}
for name, ids in FOLHAS.items():
    ims = [Image.open(f'{src}/{i}.png').convert('RGB') for i in ids.split()]
    gap = 28
    sheet = Image.new('RGB', (sum(i.width + gap for i in ims) + gap, max(i.height for i in ims) + 2 * gap), '#5a5a5a')
    x = gap
    for im in ims:
        sheet.paste(im, (x, gap)); x += im.width + gap
    sheet.quantize(192, dither=Image.Dither.NONE).save(f'{out}/{name}.png', optimize=True)
    print(name, sheet.size)
