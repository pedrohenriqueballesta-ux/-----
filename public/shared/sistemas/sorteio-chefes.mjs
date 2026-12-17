// Chefe por tempo vira sorteio por hora de caça (Pedro, 10/12/2026). O chefe de task (sagas) não muda.
//
// - Relógio de caça: total do jogador (não por hunt). Anda numa hunt que tem chefe por tempo, ou na cidade, desde que
//   ele tenha matado um mob nos últimos 10 min. Numa hunt sem chefe por tempo, não anda.
// - Cada hora fechada vira um sorteio. Fechou dentro de uma hunt com chefe livre: sorteia ali na hora. Fechou na
//   cidade, ou numa hunt cujos chefes já estão vivos: fica pendente e sorteia na próxima hunt com chefe livre.
// - Um sorteio por hora, no máximo um chefe.
// - Chefe sorteado fica vivo esperando o jogador (na cópia da hunt dele) por até 24 h; enquanto vivo, não é sorteado
//   de novo.
// - Aviso só para o jogador; o Lendário também no chat Global. Hora sem chefe não avisa nada; o tempo que falta não
//   aparece para o jogador.
import { CHEFES_RAROS, CHEFE_RARO_POR_TIPO } from '../nucleo/enemies.mjs';

export const SORTEIO_CHEFES = Object.freeze({
  hora: 3600,          // segundos de caça por sorteio
  janela: 10 * 60,     // o relógio só anda até 10 min depois do último mob morto
  espera: 24 * 3600,   // quanto o chefe sorteado espera o jogador
  maxPendentes: 24     // trava de segurança: sorteios acumulados à espera de uma hunt com chefe livre
});

// Chance de cada categoria por sorteio.
// Frequente (pedido de 16/12/2026, PROVISÓRIO): para chefe de hunt baixa não demorar ~6,7 h para aparecer.
export const CATEGORIAS_CHEFE = Object.freeze({
  frequente: { nome: 'Frequente', chance: 0.30 },
  comum: { nome: 'Comum', chance: 0.15 },
  incomum: { nome: 'Incomum', chance: 0.05 },
  raro: { nome: 'Raro', chance: 0.015 },
  lendario: { nome: 'Lendário', chance: 0.003 }
});

// Categoria de cada chefe por tempo (Pedro, 10/12/2026).
export const CATEGORIA_DO_CHEFE = Object.freeze({
  maquinaPilaf: 'frequente',   // era Comum (15%); passou a Frequente em 16/12/2026
  c20: 'incomum',              // era Raro (1,5%); passou a Incomum em 17/12/2026 (PROVISÓRIO)
  tenshinhanBoss: 'comum',     // era Raro (1,5%); passou a Comum em 17/12/2026 (PROVISÓRIO)
  oozaruDourado: 'raro',
  freezaTerceira: 'lendario', freezaBoss: 'lendario', superC17: 'lendario'
});

export const chanceDoChefe = tipo => CATEGORIAS_CHEFE[CATEGORIA_DO_CHEFE[tipo]]?.chance ?? 0;
export const ehLendario = tipo => CATEGORIA_DO_CHEFE[tipo] === 'lendario';

// Um número sorteado; cada chefe livre ocupa uma faixa do tamanho da sua chance (o mais raro primeiro).
// Devolve o tipo sorteado ou null. `garantido` (modo de teste do chefe) sempre devolve um dos livres.
export function sortearChefe(livres, random = Math.random, { garantido = false, bonusRelativo = 0 } = {}) {
  const ordem = [...livres].sort((a, b) => chanceDoChefe(a) - chanceDoChefe(b));
  if (!ordem.length) return null;
  if (garantido) return ordem[Math.min(ordem.length - 1, Math.floor(random() * ordem.length))];
  let r = random(), acumulado = 0;
  for (const tipo of ordem) { acumulado = Math.min(1, acumulado + chanceDoChefe(tipo) * (1 + bonusRelativo)); if (r < acumulado) return tipo; }
  return null;
}

// Estado salvo no personagem.
export function novoRelogioCaca() { return { segundos: 0, pendentes: 0, vivos: {} }; }
export function restaurarRelogioCaca(salvo) {
  const r = novoRelogioCaca();
  if (!salvo || typeof salvo !== 'object') return r;
  const s = Number(salvo.segundos); if (Number.isFinite(s)) r.segundos = Math.min(Math.max(s, 0), SORTEIO_CHEFES.hora);
  const n = Number(salvo.pendentes); if (Number.isInteger(n)) r.pendentes = Math.min(Math.max(n, 0), SORTEIO_CHEFES.maxPendentes);
  for (const [tipo, v] of Object.entries(salvo.vivos ?? {}))
    if (CATEGORIA_DO_CHEFE[tipo] && typeof v?.area === 'string' && Number.isFinite(Number(v.ate))) r.vivos[tipo] = { area: v.area, ate: Number(v.ate) };
  return r;
}

export const avisoDoChefe = (nome, tipo, area) => nome + ' ' + ((CHEFE_RARO_POR_TIPO[tipo] || CHEFES_RAROS[area])?.aviso || 'apareceu!');
