// Big Bang Kamehameha (Pedro, 03/12/2026): esfera em voo (loop de 16 quadros) e impacto de 8 quadros ("ruptura do
// eclipse"). As folhas do ChatGPT vieram em fundo verde (o efeito tem preto); o verde virou transparência em
// ferramentas/chroma_verde.py, então o desenho é normal.
import { BIG_BANG_KAME } from '../../shared/tecnicas/bigbang-kame.mjs';

const PASTA = '/assets/skills/bigbang-kame/';
const folhas = {};
export function carregarBigBangKame() {
  for (const nome of ['voo', 'impacto']) {
    if (folhas[nome]) continue;
    const imagem = new Image(); imagem.src = PASTA + nome + '.png'; folhas[nome] = imagem;
  }
}
// Voo: 1024×1024, 4×4 células de 256. O núcleo da esfera fica em (149,5; 135) da célula (medido nos 16 quadros), com
// o rastro para a esquerda; a folha gira em volta do núcleo para a direção do voo.
const VOO = { celula: 256, nucleoX: 149.5, nucleoY: 135.3, escala: .3 };
// Impacto: 1536×1024, 4×2 células de 384×512. O anel do chão fica em y≈415 e o meio da explosão ~120 px acima dele.
// O anel vai nos pés do mob e a explosão no meio do corpo dele (como o Purificador, Pedro 03/12): a escala sai da altura.
const IMPACTO = { largura: 384, altura: 512, centroX: 192, chao: 415, meioAcimaDoChao: 120, min: .2, max: .75 };
const pronta = img => img?.complete && img.naturalWidth;

// `alturaAlvo`: altura do mob no jogo (topoDoMob no cliente); padrão 60.
export function desenharBigBangKame(ctx, efeito, tempo, pos, alturaAlvo = 60) {
  carregarBigBangKame();
  ctx.save();
  if (efeito.impactoEm !== undefined) {
    const quadro = Math.floor(Math.max(0, tempo - efeito.impactoEm) / (BIG_BANG_KAME.impacto / 8));
    const img = folhas.impacto;
    if (quadro < 8 && pronta(img)) {
      const { largura: w, altura: h, centroX, chao } = IMPACTO;
      const e = Math.min(IMPACTO.max, Math.max(IMPACTO.min, alturaAlvo / 2 / IMPACTO.meioAcimaDoChao));
      ctx.drawImage(img, (quadro % 4) * w, Math.floor(quadro / 4) * h, w, h, pos.x - centroX * e, pos.y - chao * e, w * e, h * e);
    }
  } else if (pronta(folhas.voo)) {
    const quadro = Math.floor(Math.max(0, tempo - efeito.started) * 20) % 16, c = VOO.celula, e = VOO.escala;
    ctx.translate(pos.x, pos.y - (efeito.altura ?? BIG_BANG_KAME.alturaMao));
    ctx.rotate(Math.atan2(efeito.dy || 0, efeito.dx || 1));
    ctx.drawImage(folhas.voo, (quadro % 4) * c, Math.floor(quadro / 4) * c, c, c, -VOO.nucleoX * e, -VOO.nucleoY * e, c * e, c * e);
  }
  ctx.restore();
}
// Posição de desenho: a do servidor, com um pequeno avanço até o próximo snapshot (como os outros projéteis).
export function posicaoBigBangKame(efeito, segundosAposSnapshot) {
  if (efeito.impactoEm !== undefined) return efeito.pesAlvo;
  const avanco = efeito.speed * Math.min(.07, Math.max(0, segundosAposSnapshot));
  return { x: efeito.x + (efeito.dx || 0) * avanco, y: efeito.y + (efeito.dy || 0) * avanco };
}
