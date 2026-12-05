// Purificador de Almas (Pedro, 02/12/2026): esfera em voo (loop de 16 quadros) e impacto de 8 quadros (só a parte A). As folhas do
// ChatGPT vieram em fundo preto; na integração o preto virou transparência (alfa pela luz, cor preservada), então o
// desenho é normal e o arco-íris não fica lavado sobre o chão claro.
import { PURIFICADOR } from '../../shared/tecnicas/purificador.mjs';

const PASTA = '/assets/skills/purificador/';
const folhas = {};
export function carregarPurificador() {
  for (const nome of ['voo', 'impacto']) {
    if (folhas[nome]) continue;
    const imagem = new Image(); imagem.src = PASTA + nome + '.png'; folhas[nome] = imagem;
  }
}
// Voo: 1024×1024, 4×4 células de 256; esfera no centro, rastro para a esquerda (gira para a direção do voo).
const VOO = { celula: 256, escala: .34 };
// Impacto: 1536×1024, 4×2 células de 384×512 (só a parte A; a parte B, do pilar de luz, saiu a pedido do Pedro).
// O efeito fica EM VOLTA DO CORPO do mob (Pedro, 03/12): o centro do desenho (192, 250 na célula, medido nos 8
// quadros) vai no meio da altura do mob, e a largura do efeito (~330 px na célula) acompanha o tamanho dele.
const IMPACTO = { largura: 384, altura: 512, centroX: 192, centroY: 250, larguraEfeito: 330, porAltura: 1.6, min: .18, max: .7 };
const pronta = img => img?.complete && img.naturalWidth;

// `alturaAlvo`: altura do mob no jogo (topoDoMob no cliente); padrão 60.
export function desenharPurificador(ctx, efeito, tempo, pos, alturaAlvo = 60) {
  carregarPurificador();
  ctx.save();
  if (efeito.impactoEm !== undefined) {
    const quadro = Math.floor(Math.max(0, tempo - efeito.impactoEm) / (PURIFICADOR.impacto / 8));
    const img = folhas.impacto;
    if (quadro < 8 && pronta(img)) {
      const { largura: w, altura: h, centroX, centroY } = IMPACTO;
      const e = Math.min(IMPACTO.max, Math.max(IMPACTO.min, alturaAlvo * IMPACTO.porAltura / IMPACTO.larguraEfeito));
      const cx = pos.x, cy = pos.y - alturaAlvo / 2;
      ctx.drawImage(img, (quadro % 4) * w, Math.floor(quadro / 4) * h, w, h, cx - centroX * e, cy - centroY * e, w * e, h * e);
    }
  } else if (pronta(folhas.voo)) {
    const quadro = Math.floor(Math.max(0, tempo - efeito.started) * 20) % 16, c = VOO.celula, e = VOO.escala;
    ctx.translate(pos.x, pos.y - (efeito.altura ?? PURIFICADOR.alturaMao));
    ctx.rotate(Math.atan2(efeito.dy || 0, efeito.dx || 1));
    ctx.drawImage(folhas.voo, (quadro % 4) * c, Math.floor(quadro / 4) * c, c, c, -c * e / 2, -c * e / 2, c * e, c * e);
  }
  ctx.restore();
}
// Posição de desenho: a do servidor, com um pequeno avanço até o próximo snapshot (como os outros projéteis).
export function posicaoPurificador(efeito, segundosAposSnapshot) {
  if (efeito.impactoEm !== undefined) return efeito.pesAlvo;
  const avanco = efeito.speed * Math.min(.07, Math.max(0, segundosAposSnapshot));
  return { x: efeito.x + (efeito.dx || 0) * avanco, y: efeito.y + (efeito.dy || 0) * avanco };
}
