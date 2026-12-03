"""Troca o fundo verde puro (#00FF00) de uma folha de efeito por transparência.

Uso: python3 chroma_verde.py <entrada.png> <saida.png> [largura altura]
Criado para o Big Bang Kamehameha (03/12/2026): o efeito tem vermelho, branco e PRETO (eclipse, lascas), então o
fundo não pode ser preto nem magenta. O alfa vem do quanto o verde passa dos outros canais (fundo = 0); a borda tem o
verde retirado (despill) para não ficar contorno esverdeado. Largura/altura opcionais redimensionam (ex.: 1254→1024).
"""
import sys
import numpy as np
from PIL import Image

entrada, saida = sys.argv[1:3]
im = Image.open(entrada).convert('RGB')
if len(sys.argv) > 4:
    im = im.resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
excesso = g - np.maximum(r, b)
# fundo puro tem excesso ~245; abaixo de 40 é efeito opaco
alfa = np.clip(1 - (excesso - 40) / (200 - 40), 0, 1)
# despill: o efeito é vermelho, branco e preto — não tem amarelo nem verde. Na borda misturada com o fundo, o verde
# sobra junto do vermelho (vira contorno amarelo-oliva); ele é rebaixado ao nível do azul (branco continua branco,
# porque lá o azul é alto) ou a 35% do vermelho.
g2 = np.minimum(g, np.maximum(b, 0.35 * r))
out = np.dstack([r, g2, b, alfa * 255]).clip(0, 255).astype(np.uint8)
out[alfa <= 0] = 0
Image.fromarray(out, 'RGBA').save(saida, optimize=True)
print(saida, im.size, 'opacos:', int((alfa > .5).sum()))
