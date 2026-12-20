// Fenda Dimensional: regras puras (sorteio do tempo, quem vira fenda, onde nascem os invasores). O fluxo fica em
// Game (sincronizarFendas). Valores em fenda-dimensional-config.mjs.
import { FENDA } from './fenda-dimensional-config.mjs';

export { FENDA };

// Estado do jogador (só na memória, PROVISÓRIO: relogar zera o relógio e some com a fenda aberta).
export function novoEstadoFenda(random) {
  return { segundos: 0, alvo: sortearIntervalo(random), aberta: null, invasao: null };
}

export function sortearIntervalo(random) {
  const [min, max] = FENDA.intervalo;
  return min + Math.floor(random() * (max - min + 1));
}

// Segundos de caça que faltam valer para abrir a fenda (God Mode: rápido, para testar).
export const alvoDoRelogio = (estado, godmode) => godmode ? FENDA.intervaloGodMode : estado.alvo;

// Só mob comum vivo da cópia da hunt vira fenda: nada de chefe, chefe pessoal ou outro invasor.
export function podeVirarFenda(m, tiposChefe) {
  return Boolean(m && m.hp > 0 && !m.raro && !m.chefeRaroDeHunt && !m.dono && !m.fenda && !m.teste && !tiposChefe.has(m.type));
}

// Tipo da invasão ao romper: normal, influenciado ou guardião (faixas somadas na ordem de FENDA.chances).
export function sortearInvasao(random) {
  let r = random();
  for (const [tipo, chance] of Object.entries(FENDA.chances)) { if (r < chance) return tipo; r -= chance; }
  return 'normal';
}

// Pontos em roda em volta da fenda; se o ponto não dá para andar (água, parede), tenta mais perto do centro.
export function pontosDaInvasao(fenda, livre, quantidade = FENDA.invasores, raio = FENDA.raioInvasao) {
  const pontos = [];
  for (let i = 0; i < quantidade; i++) {
    const angulo = i * 2 * Math.PI / quantidade;
    let ponto = { x: fenda.x, y: fenda.y };
    for (const r of [raio, raio * .7, raio * .4, raio * .2]) {
      const p = { x: Math.round(fenda.x + Math.cos(angulo) * r), y: Math.round(fenda.y + Math.sin(angulo) * r) };
      if (livre(p.x, p.y)) { ponto = p; break; }
    }
    pontos.push(ponto);
  }
  return pontos;
}
