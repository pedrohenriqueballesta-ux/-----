// Kamehameha do Cell Perfeito (Pedro, 01/12/2026): mesma folha e mesma animação do Kamehameha do Goku, sem arte nova
// e sem mudar as cores. Só a apresentação: o servidor continua com o golpe TARGET (persegue e acerta), que chega ao alvo
// quando o raio da arte atinge o tamanho máximo (CELL_PERFEITO.kameTempoVoo).
import { KAME, ESTAGIOS_KAME, IMPACTO_KAME } from '../../shared/tecnicas/kamehameha.mjs';
// Altura do Cell Perfeito no jogo (LUTADORES.cellPerfeito.altura; o teste confere que é a mesma) e do Goku (70).
// Fica aqui como número para este módulo não carregar a arte dos lutadores.
export const ALTURA_CELL = 92;
const ESCALA = ALTURA_CELL / 70;
export const KAME_CELL = Object.freeze({
  // Maior estágio do Goku: o Cell Perfeito é chefe de fim de saga.
  nivel: ESTAGIOS_KAME.at(-1).nivel,
  escalaCorpo: ESCALA,
  alturaMao: KAME.alturaMao * ESCALA,
  // Meia largura do corpo do jogador atingido, onde o raio para e explode.
  corpoAlvo: 12,
  // Do primeiro quadro do raio ao último da folha (os 4 primeiros são a carga nas mãos).
  duracaoFeixe: (KAME.quadros - KAME.primeiroFeixe) * KAME.quadro
});

const norm = (x, y) => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
// Onde fica a energia nas mãos do Cell na folha da pose do Kamehameha, em unidades a partir dos pés (x para a direita,
// y para baixo na tela), medido na prévia /kamehameha-cell.html?corpo=1. Ordem: Leste, Sudeste, Sul, Sudoeste, Oeste,
// Noroeste, Norte, Nordeste. O raio nasce exatamente ali em cada direção.
export const MAOS_CELL = Object.freeze([[38, -52], [27, -44], [2, -39], [-28, -44], [-40, -52], [-38, -62], [21, -66], [36, -62]]);
export const indiceDirecao = d => ((Math.round(Math.atan2(d.y, d.x) / (Math.PI / 4)) % 8) + 8) % 8;
// Devolve o ponto no chão sob as mãos; o desenho sobe KAME_CELL.alturaMao a partir dele.
export function maoDoCell(pes, direcao) {
  const [x, y] = MAOS_CELL[indiceDirecao(direcao)];
  return { x: pes.x + x, y: pes.y + y + KAME_CELL.alturaMao };
}

// Carga no aviso: quadros 0 a 3 da folha nas mãos, segurando o último até soltar (igual à carga do Goku).
export function efeitoCargaCell(pes, telegraph, tempo) {
  const direction = norm(telegraph.dx, telegraph.dy), mao = maoDoCell(pes, direction);
  const t = Math.min(Math.max(tempo, telegraph.started), telegraph.started + KAME.primeiroFeixe * KAME.quadro - .001);
  return { efeito: { ...mao, direction, nivel: KAME_CELL.nivel, started: telegraph.started,
    alturaMao: KAME_CELL.alturaMao, escalaCorpo: KAME_CELL.escalaCorpo }, tempo: t };
}

// O projétil some do servidor ao acertar, mas a arte do raio ainda se desfaz por mais meio segundo: o cliente guarda o
// raio desde o disparo até o último quadro.
const feixes = new Map();
export function registrarFeixeCell(projetil) {
  if (feixes.has(projetil.id) || !projetil.emissor) return;
  feixes.set(projetil.id, { id: projetil.id, owner: projetil.owner, alvoId: projetil.alvoId, emissor: projetil.emissor,
    solto: projetil.started, chegaEm: projetil.chegaEm, ultimoAlvo: null });
}
// Fica até o raio acabar e a explosão de contato terminar (como o Kamehameha do Goku no servidor).
export const fimDoFeixeCell = f => Math.max(f.solto + KAME_CELL.duracaoFeixe, f.chegaEm + IMPACTO_KAME.quadros * IMPACTO_KAME.quadro);
export function feixesCell(tempo) {
  for (const [id, f] of feixes) if (tempo > fimDoFeixeCell(f) + .05 || tempo < f.solto - 5) feixes.delete(id);
  return [...feixes.values()];
}
export function limparFeixesCell() { feixes.clear(); }

// Raio das mãos do Cell até o alvo; no contato, a explosão do Kamehameha do Goku.
export function efeitoFeixeCell(f, posAlvo, tempo) {
  if (posAlvo) f.ultimoAlvo = { x: posAlvo.x, y: posAlvo.y };
  const alvo = f.ultimoAlvo; if (!alvo) return null;
  // A direção geral escolhe a mão (8 direções da folha); o raio mira da própria mão até o alvo.
  const mao = maoDoCell(f.emissor, norm(alvo.x - f.emissor.x, alvo.y - f.emissor.y));
  const direction = norm(alvo.x - mao.x, alvo.y - mao.y);
  // Como no Goku (distanciaContatoKame), o contato é na borda do corpo do alvo, não no centro.
  const distancia = Math.max(KAME.mao, Math.hypot(alvo.x - mao.x, alvo.y - mao.y) - KAME_CELL.corpoAlvo);
  const efeito = { ...mao, direction, nivel: KAME_CELL.nivel, started: f.solto - KAME.primeiroFeixe * KAME.quadro,
    alcanceAlvo: distancia, alturaMao: KAME_CELL.alturaMao, escalaCorpo: KAME_CELL.escalaCorpo };
  if (tempo >= f.chegaEm) efeito.impacto = { started: f.chegaEm, distancia,
    contatoX: mao.x + direction.x * distancia, contatoY: mao.y + direction.y * distancia };
  return efeito;
}
