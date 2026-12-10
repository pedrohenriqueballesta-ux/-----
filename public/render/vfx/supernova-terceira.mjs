// Explosão da Supernova do Freeza 3ª Forma (Pedro, 10/12/2026): 16 quadros do ChatGPT em fundo preto; na integração o
// preto virou transparência (alfa pela luz, cor preservada), como no Purificador e no Raio da Morte.
import { SUPERNOVA_TERCEIRA } from '../../shared/sistemas/freeza-terceira.mjs';

let folha = null;
export function carregarSupernovaTerceira() {
  if (!folha) { folha = new Image(); folha.src = '/assets/skills/supernova-terceira/explosao.png'; }
}
// 1024×1024, 4×4 células de 256, centro da explosão no centro da célula; no maior quadro ela mede ~240 px, que viram
// o diâmetro da área do golpe (2 × raio) no jogo. 16 quadros em 0,9 s.
export const EXPLOSAO_SUPERNOVA_TERCEIRA = { celula: 256, larguraEfeito: 240, duracao: .9, quadros: 16, altura: 32 };

// `centro`: pés do alvo no momento do impacto (a explosão fica onde a bola caiu).
export function desenharExplosaoSupernovaTerceira(ctx, evento, tempo, centro) {
  carregarSupernovaTerceira();
  const X = EXPLOSAO_SUPERNOVA_TERCEIRA, idade = tempo - evento.at, quadro = Math.floor(Math.max(0, idade) / (X.duracao / X.quadros));
  if (idade < 0 || quadro >= X.quadros || !folha.complete || !folha.naturalWidth) return;
  const c = X.celula, e = 2 * (evento.radius || SUPERNOVA_TERCEIRA.raio) / X.larguraEfeito;
  ctx.drawImage(folha, (quadro % 4) * c, Math.floor(quadro / 4) * c, c, c, centro.x - c * e / 2, centro.y - X.altura - c * e / 2, c * e, c * e);
}
