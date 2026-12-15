import { CONFIG } from '../nucleo/config.mjs';

// XP necessário para passar do nível informado para o próximo.
// A curva de 1–100 é mantida por compatibilidade com o progresso já acumulado.
export function xpForLevel(level) {
  const nivel = Math.max(1, Math.floor(Number(level) || 1));
  const curva = CONFIG.progression.curvaXP;
  if (nivel <= curva.preservarAteNivel) {
    return Math.round(curva.coeficiente * Math.pow(nivel, curva.expoentePreservado));
  }
  const base = curva.coeficiente * Math.pow(curva.preservarAteNivel, curva.expoentePreservado);
  return Math.round(base * Math.pow(nivel / curva.preservarAteNivel, curva.expoenteAvancado));
}

// Perde níveis inteiros e transporta a porcentagem da barra de XP para o nível de destino.
export function progressoAposMorte(nivel, xp, protecao = 0) {
  const reducao = Math.max(0, Math.min(1, Number(protecao) || 0));
  if (nivel <= 1) {
    const perda = xp - Math.floor(xp * reducao);
    return { nivel: 1, xp: xp - perda, perda };
  }
  const { niveisPorFaixa } = CONFIG.progression.perdaXpMorte;
  const destino = Math.max(1, nivel - 1 - Math.floor((nivel - 1) / niveisPorFaixa));
  const fracao = Math.min(xp / xpForLevel(nivel), 1 - 1 / xpForLevel(nivel));
  const xpRestante = Math.floor(fracao * xpForLevel(destino));
  let perda = xp - xpRestante;
  for (let n = destino; n < nivel; n++) perda += xpForLevel(n);
  const protegido = Math.floor(perda * reducao);
  let nivelFinal = destino, xpFinal = xpRestante + protegido;
  while (nivelFinal < nivel && xpFinal >= xpForLevel(nivelFinal)) {
    xpFinal -= xpForLevel(nivelFinal++);
  }
  return { nivel: nivelFinal, xp: xpFinal, perda: perda - protegido };
}

// Mobs abaixo do jogador continuam rendendo XP, em escala progressiva e sem corte abrupto.
export function fatorXPPorDiferencaNivel(nivelJogador, nivelMob) {
  const diferenca = Math.max(0, Math.floor(Number(nivelJogador) || 1) - Math.floor(Number(nivelMob) || 1));
  const regra = CONFIG.progression.penalidadeXP;
  return Math.max(regra.minimo, Math.pow(1 + diferenca / regra.escalaDiferenca, -regra.expoente));
}

// Compara com a entrada da hunt, para que todos os inimigos da faixa usem a mesma regra.
function proporcaoNivelNaHunt(nivelJogador, nivelMinimo) {
  return nivelMinimo > 0 ? Math.min(1, Math.max(1, nivelJogador) / nivelMinimo) : 1;
}

export function fatorDanoDaHunt(nivelJogador, nivelMinimo) {
  const { danoPorDeficit, danoPorDeficitQuadratico, danoMaximo } = CONFIG.progression.riscoHunt;
  const deficit = 1 - proporcaoNivelNaHunt(nivelJogador, nivelMinimo);
  return Math.min(danoMaximo, 1 + deficit * (danoPorDeficit + deficit * danoPorDeficitQuadratico));
}

export function xpAjustadoPorNivel(xpBase, nivelJogador, nivelMob) {
  const xp = Number(xpBase);
  if (!Number.isFinite(xp) || xp <= 0) return 0;
  return Math.max(1, Math.round(xp * fatorXPPorDiferencaNivel(nivelJogador, nivelMob)));
}
