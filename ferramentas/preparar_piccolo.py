"""Prepara as folhas aprovadas do Piccolo, mantendo escala e pixels da arte.

Uso: python3 ferramentas/preparar_piccolo.py <pacote.zip> [--nail | --potencial | --orange]
Dependências de autoria: Pillow, NumPy, SciPy. O jogo só carrega os derivados.
"""
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

FOLHAS = {
    'parado': '01_parado',
    'andar': '02_caminhada',
    'soco': '03_soco',
    'rajada': '04_rajada_ki',
    'makankosappo': '05_makankosappo',
    'mysticAttack': '06_mystic_attack',
    'regeneracao': '07_regeneracao',
    'hellzoneGrenade': '08_hellzone_grenade',
    'lightGrenade': '09_light_grenade',
}
Y_PADRAO = [0, 307, 614, 922, 1229, 1536]
# Os braços erguidos no F4 das vistas E, NE e N passam da divisão teórica.
Y_HELLZONE = [0, 300, 600, 905, 1205, 1536]
# Centro dos pés da postura neutra em cada direção, relativo ao início da coluna.
PIVO_X = [126, 121, 127, 125, 126]
ALTURA_REFERENCIA = 250


def remover_fundo(rgb):
    distancia = np.abs(rgb.astype(np.int16) - [255, 0, 255]).sum(axis=2)
    candidatos, _ = ndi.label(distancia <= 85)
    borda = np.unique(np.concatenate((candidatos[0], candidatos[-1], candidatos[:, 0], candidatos[:, -1])))
    fundo = np.isin(candidatos, borda[borda > 0]) | (distancia <= 44)

    rotulos, _ = ndi.label(~fundo)
    tamanhos = np.bincount(rotulos.ravel())
    # Elimina pontos soltos do chroma. Contornos e matizes internos da roupa permanecem.
    opaco = (rotulos != 0) & (tamanhos[rotulos] >= 64)
    rgba = np.zeros((*opaco.shape, 4), dtype=np.uint8)
    rgba[opaco, :3] = rgb[opaco]
    rgba[opaco, 3] = 255
    return rgba


def limpar_contorno_orange(rgba):
    r, g, b, alfa = rgba.astype(np.int16).transpose(2, 0, 1)
    magenta = (r >= 190) & (g <= 90) & (b >= 145) & (abs(r - b) < 65)
    vazios = alfa == 0
    # Só retira o magenta acessível pelo fundo. As cores do corpo opaco ficam intactas.
    borda = ndi.binary_propagation(vazios, mask=vazios | magenta)
    rgba[borda] = 0


def recortes(nome, rgba, pivos=PIVO_X, limites=None):
    if limites is None:
        limites = Y_HELLZONE if nome == 'hellzoneGrenade' else Y_PADRAO
    alfa = rgba[:, :, 3]
    linhas = []
    for linha, (y0, y1) in enumerate(zip(limites, limites[1:])):
        quadros = []
        for coluna in range(4):
            x0 = coluna * 256
            celula = alfa[y0:y1, x0:x0 + 256]
            ys, xs = np.nonzero(celula)
            if len(ys) < 3000 or int(xs.min()) < 1 or int(xs.max()) >= 255 or int(ys.min()) < 1 or int(ys.max()) >= y1 - y0 - 1:
                raise ValueError(f'{nome}: quadro vazio ou encostado na divisão ({linha}, {coluna})')
            pe = y0 + int(ys.max()) + 1
            # Recorte da célula inteira para preservar os deslocamentos e manter as células independentes.
            quadros.append([x0, y0, 256, y1 - y0, x0 + pivos[linha], pe])
        linhas.append(quadros)
    return linhas


def main():
    repo = Path(__file__).resolve().parents[1]
    formas = {
        (): ('piccolo', 'folhas', 'FOLHAS_PICCOLO', PIVO_X),
        ('--nail',): ('piccolo/nail', 'folhas-nail', 'FOLHAS_PICCOLO_NAIL', [126, 122, 129, 123, 128]),
        ('--orange',): ('piccolo/orange', 'folhas-orange', 'FOLHAS_PICCOLO_ORANGE', [128, 132, 128, 126, 128]),
        ('--potencial',): ('piccolo/potencial', 'folhas-potencial', 'FOLHAS_PICCOLO_POTENCIAL', [126, 130, 128, 126, 128]),
    }
    pasta, modulo, exportacao, pivos = formas[tuple(sys.argv[2:])]
    publico = repo / 'public/assets' / pasta
    manifesto = repo / 'public/art/personagens/piccolo' / (modulo + '.mjs')
    publico.mkdir(parents=True, exist_ok=True)
    manifesto.parent.mkdir(parents=True, exist_ok=True)
    folhas = {}
    with ZipFile(sys.argv[1]) as pacote:
        for pose, nome in FOLHAS.items():
            arquivo = nome + '.png'
            with Image.open(io.BytesIO(pacote.read('sprites/' + arquivo))) as fonte:
                if fonte.size != (1024, 1536):
                    raise ValueError(f'{arquivo}: tamanho inesperado {fonte.size}')
                rgba = remover_fundo(np.asarray(fonte.convert('RGB')))
            limites = None
            if modulo == 'folhas-orange':
                limpar_contorno_orange(rgba)
                if pose == 'lightGrenade':
                    # A antena da vista NE começa em y=921 no primeiro quadro.
                    limites = [0, 307, 614, 920, 1229, 1536]
            folhas[pose] = recortes(pose, rgba, pivos, limites)
            imagem = Image.fromarray(rgba)
            imagem.save(publico / arquivo, optimize=True)
    mod = '// Gerado por ferramentas/preparar_piccolo.py. Cinco direções, quatro poses por direção.\n'
    mod += 'function folha(nome, frames) {\n'
    mod += "  return { file: '/assets/" + pasta + "/' + nome + '.png', width: 1024, height: 1536,\n"
    mod += f'    rows: 5, columns: 4, referenceHeight: {ALTURA_REFERENCIA}, frames }};\n'
    mod += '}\n\nexport const ' + exportacao + ' = Object.freeze({\n'
    for pose, linhas in folhas.items():
        corpo = ''.join('    ' + json.dumps(linha) + ',\n' for linha in linhas)
        mod += f"  {pose}: folha('{FOLHAS[pose]}', [\n{corpo}  ]),\n"
    manifesto.write_text(mod + '});\n', encoding='utf-8')


if __name__ == '__main__':
    main()
