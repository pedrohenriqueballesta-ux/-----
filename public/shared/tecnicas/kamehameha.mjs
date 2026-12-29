import { SILHUETA_IMPACTO_KAME } from './kamehameha-impacto-dados.mjs';
import { QUADROS_KAME } from './kamehameha-dados.mjs';
import { CONFIG } from '../nucleo/config.mjs';
import { formasDaVocacao, multiplicadorDaForma } from './formas.mjs';

// Tiles dos pacotes = 32 unidades do mundo; a escala da imagem do mapa não altera técnicas.
export const KAME = Object.freeze({ tile: 32, quadro: .08, quadros: 16, carga: .65, primeiroFeixe: 4, mao: 20, alturaMao: 28, escalaVisual: .5 });
const NIVEIS_ESTAGIO_KAME = [40, 80, 120, 160, 200];
const PACOTES_KAME = [1, 20, 50, 100, 150];
export const ESTAGIOS_KAME = NIVEIS_ESTAGIO_KAME.map((nivel, i) => {
  const pacote = PACOTES_KAME[i], quadros = QUADROS_KAME[pacote], alcance = (4 + i * 2) * KAME.tile;
  return Object.freeze({ nivel, alcance, quadros, escala: alcance / Math.max(...quadros.slice(4).map(q => q.ponta - q.origemX)),
    pacote, imagem: '/assets/skills/kamehameha/nivel-' + pacote + '/spritesheet.png' });
});
// A partir deste nível o Kamehameha custa mais (pedido de 29/12/2026, PROVISÓRIO): sem isso o Goku mal equipado não gastava poção de
// Ki. Abaixo dele vale CONFIG.skillCosts.kame.
export const KAME_AVANCADO = Object.freeze({ nivel: 100, custo: 40 });
export const custoKame = nivel => nivel >= KAME_AVANCADO.nivel ? KAME_AVANCADO.custo : CONFIG.skillCosts.kame;
// Super Kamehameha (Pedro, 16/11/2026): técnica do Goku a partir do Super Saiyajin 4, atribuível à barra, vermelho-carmesim e sempre
// no visual e no alcance do último nível; o Kamehameha azul continua disponível. Mesma mecânica do Kamehameha
// (carga, feixe, dano completo no alvo e área no impacto). Mesmo desenho da folha azul do nivel-150, só a cor muda.
// O “10×” é temático. O dano fica 25% acima do Kamehameha normal no SSJ4.
export const SUPER_KAME = Object.freeze({ custo: 50, recarga: 12, dano: multiplicadorDaForma('ssj4', 'kame') * 1.25, cor: 'carmesim',
  imagem: '/assets/skills/kamehameha/carmesim/spritesheet.png', impacto: '/assets/skills/kamehameha/impacto-carmesim/spritesheet.png',
  icone: '/assets/skills/kamehameha/carmesim/icone.png' });
const formasSuperKame = formasDaVocacao('goku').filter(f => f.nivel >= CONFIG.skills.ssj4).map(f => f.forma);
export const usaSuperKame = p => p?.vocacao === 'goku' && formasSuperKame.includes(p.forma);
export const estagioKame = nivel => ESTAGIOS_KAME.findLast(e => Number(nivel) >= e.nivel) || ESTAGIOS_KAME[0];
export function quadroKame(idade) {
  return idade < 0 || idade >= KAME.quadros * KAME.quadro ? -1 : Math.min(15, Math.floor(idade / KAME.quadro + 1e-8));
}
export function geometriaKame(nivel, idade) {
  const estagio = estagioKame(nivel), frame = quadroKame(idade), q = estagio.quadros[frame];
  return q ? { estagio, frame, q, alcance: frame < 4 ? 0 : (q.ponta - q.origemX) * estagio.escala, raio: q.raio * estagio.escala * KAME.escalaVisual } : null;
}
export function origemKame(p, direcao, alvo = null) {
  const mao = alvo ? Math.min(KAME.mao, Math.hypot(alvo.x-p.x, alvo.y-p.y)) : KAME.mao;
  return { x: p.x + direcao.x * mao, y: p.y + direcao.y * mao };
}
// Projeção no feixe: não atinge atrás da mão, além da ponta ou fora da largura afunilada.
export function atingidoPeloKame(alvo, origem, direcao, geometria) {
  if (!geometria?.alcance) return false;
  const dx = alvo.x - origem.x, dy = alvo.y - origem.y, aoLongo = dx * direcao.x + dy * direcao.y;
  const corpo = alvo.corpo || 0;
  if (aoLongo < -corpo || aoLongo > geometria.alcance + corpo) return false;
  const largura = geometria.raio * (1 - .7 * Math.max(0, aoLongo) / geometria.alcance);
  return Math.abs(dx * direcao.y - dy * direcao.x) <= largura + corpo;
}

// Impacto no alvo selecionado e área da sprite (pedido do Pedro, 08/11/2026).
export const IMPACTO_KAME = Object.freeze({ quadros: 16, quadro: .08, tamanho: 192,
  imagem: '/assets/skills/kamehameha/impacto/spritesheet.png' });
export function distanciaContatoKame(alvo, origem, direcao) {
  return Math.max(0, (alvo.x - origem.x) * direcao.x + (alvo.y - origem.y) * direcao.y - (alvo.corpo || 0));
}
export function atingidoPeloImpactoKame(alvo, impacto, direcao) {
  const dx = alvo.x - impacto.contatoX, dy = alvo.y - impacto.contatoY;
  // Inversa da rotação, escala e espelhamento usados na renderização da folha.
  const escala = IMPACTO_KAME.tamanho / 256;
  const x = 128 - (dx * direcao.x + dy * direcao.y) / escala;
  const y = Math.floor(128 + (-dx * direcao.y + dy * direcao.x) / escala);
  const linha = SILHUETA_IMPACTO_KAME[y];
  return Boolean(linha && x >= linha[0] && x <= linha[1]);
}
