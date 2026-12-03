"""Escurece o cabelo vinho de uma folha (fundo magenta) para preto bem escuro, mantendo luz e sombra.

Uso: python3 escurecer_cabelo.py <folha.png> <saida.png> [linhas=5] [colunas=4] [fracao_cabeca=0.42] [--energia]
--energia: folha com estouro de energia vermelho/branco perto da cabeça (Big Bang). Protege o estouro e uma margem
em volta (os raios têm o mesmo tom do cabelo, então só a forma separa).
Criado para o Vegetto (03/12/2026): o ChatGPT entregou o cabelo vinho (o fundo magenta "tingiu"). Só mexe em pixels
de tom vinho/rosado (matiz 285–355°) na parte de cima de cada personagem (fração `fracao_cabeca` da altura dele) e
ligados ao topo da cabeça (a mancha do cabelo), para não pegar raios/esferas vermelhos de energia. Todo o resto da arte fica igual; o fundo magenta não é tocado.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ENERGIA = '--energia' in sys.argv
args = [a for a in sys.argv[1:] if a != '--energia']
entrada, saida = args[0:2]
LINHAS = int(args[2]) if len(args) > 2 else 5
COLUNAS = int(args[3]) if len(args) > 3 else 4
CABECA = float(args[4]) if len(args) > 4 else 0.42

rgb = np.asarray(Image.open(entrada).convert('RGB')).astype(np.float32)
H, W, _ = rgb.shape
fundo = (np.abs(rgb - [255, 0, 255]).sum(2) < 120)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
mx, mn = rgb.max(2), rgb.min(2)
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
hue = np.zeros_like(mx)
d = np.maximum(mx - mn, 1e-3)
hue = np.where(mx == r, (60 * ((g - b) / d)) % 360, hue)
hue = np.where(mx == g, 60 * ((b - r) / d) + 120, hue)
hue = np.where(mx == b, 60 * ((r - g) / d) + 240, hue)
vinho = (~fundo) & (((hue >= 285) & (hue <= 359.9)) | (hue <= 2)) & (sat > 0.15) & (mx < 240)

cabeca = np.zeros((H, W), bool)
ch, cw = H / LINHAS, W / COLUNAS
for l in range(LINHAS):
    for c in range(COLUNAS):
        y0, y1, x0, x1 = int(l * ch), int((l + 1) * ch), int(c * cw), int((c + 1) * cw)
        corpo = ~fundo[y0:y1, x0:x1]
        ys = np.nonzero(corpo.any(1))[0]
        if not len(ys):
            continue
        topo, base = ys.min(), ys.max()
        limite = topo + int((base - topo) * CABECA)
        # Só a mancha do cabelo: componentes de tom vinho que encostam no topo do personagem. Raios e esferas de
        # energia vermelhos (Big Bang) ficam de fora mesmo sendo do mesmo tom, porque não se ligam ao topo da cabeça.
        # O contorno escuro (luz < 45) não serve de ponte: senão a mancha vaza pelo contorno do rosto/ombros até os
        # raios. A mancha é feita com os tons médios/claros do cabelo; depois entra o contorno que fica dentro dela.
        vin = vinho[y0:y1, x0:x1].copy()
        vin[limite + 1:] = False
        claro = vin & (mx[y0:y1, x0:x1] >= 45)
        rot, n = ndimage.label(ndimage.binary_dilation(claro, iterations=2), structure=np.ones((3, 3)))
        faixa_topo = rot[topo:topo + max(4, int((base - topo) * 0.10))]
        ids = set(np.unique(faixa_topo)) - {0}
        regiao = ndimage.binary_fill_holes(np.isin(rot, list(ids)))
        # Franja e mechas separadas por contorno grosso: entram os pedaços vinho que ficam a até 8 px da mancha.
        pedacos, n2 = ndimage.label(claro, structure=np.ones((3, 3)))
        for _ in range(3):
            perto = ndimage.binary_dilation(regiao, iterations=8)
            ids2 = set(np.unique(pedacos[perto & claro])) - {0}
            regiao = ndimage.binary_fill_holes(regiao | np.isin(pedacos, list(ids2)))
        cabeca[y0:y1, x0:x1] |= regiao & vin

alvo = cabeca
if ENERGIA:
    # Sementes do estouro: manchas grandes de branco puro e de vermelho vivo (o cabelo não tem nenhum dos dois).
    branco = (~fundo) & (mx > 235) & (sat < 0.2)
    vermelho = (~fundo) & (r > 170) & (r > 2.2 * b) & (g < 0.45 * r)
    sementes = np.zeros_like(branco)
    for m in (branco, vermelho):
        rot, n = ndimage.label(m, structure=np.ones((3, 3)))
        if n:
            tam = ndimage.sum(m, rot, index=np.arange(1, n + 1))
            sementes |= np.isin(rot, np.nonzero(tam >= 60)[0] + 1)
    energia = ndimage.binary_dilation(sementes, iterations=12)
    alvo = alvo & ~energia
# Preto bem escuro com leve tom azulado, preservando a luz relativa do desenho.
v = mx[alvo]
novo = np.stack([v * 0.40, v * 0.40, v * 0.48], axis=1)
out = rgb.copy()
out[alvo] = novo
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGB').save(saida)
print(saida, 'pixels escurecidos:', int(alvo.sum()))
