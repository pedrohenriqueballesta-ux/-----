// Proficiência de Armas (Pedro, 18/12/2026; proposta aprovada em docs/sistemas/PROFICIENCIA.md). Inspirada na Weapon
// Proficiency do Tibia: a arma melhora à medida que é usada. Etapa 1: o progresso (XP por abate e níveis), guardado
// no save do personagem. Etapa 2: bônus, árvores e escolhas da janela. Os efeitos em combate vêm na etapa 3.
import { NOVOS_ITENS } from './catalogo-itens.mjs';
import { xpForLevel } from './progressao.mjs';

export const PROFICIENCIA = Object.freeze({
  // Abates acumulados de um mob comum da faixa da arma para chegar a cada nível (1 a 7). PROVISÓRIO.
  abates: Object.freeze([300, 1000, 2500, 5000, 8500, 13000, 20000]),
  // Abaixo deste nível exigido a faixa conta como este (a Espada do Yamcha é nível 1).
  faixaMinima: 10
});
export const NIVEIS_PROFICIENCIA = PROFICIENCIA.abates.length;

// XP de um mob comum no nível da faixa: a mesma conta de balancearInimigo (enemies.mjs) para a XP do mob.
export function xpMobDaFaixa(nivel) {
  const faixa = Math.max(PROFICIENCIA.faixaMinima, nivel);
  return Math.max(1, Math.round(xpForLevel(faixa) / (4 + 10 * faixa ** 0.48)));
}

// A arma base: as variantes de tier da Forja ("espada-z+2") somam na mesma arma ("espada-z").
export function armaBase(id) {
  const item = Object.hasOwn(NOVOS_ITENS, id) ? NOVOS_ITENS[id] : null;
  if (item?.slot !== 'arma') return null;
  return item.base ?? item.id;
}
export const ARMAS_PROFICIENCIA = Object.freeze(Object.values(NOVOS_ITENS)
  .filter(item => item.slot === 'arma' && !item.tier).sort((a, b) => a.nivel - b.nivel).map(item => item.id));

// XP acumulada para chegar a cada nível (índice 0 = nível 1).
export function metasProficiencia(id) {
  const base = armaBase(id); if (!base) return [];
  const xpMob = xpMobDaFaixa(NOVOS_ITENS[base].nivel);
  return PROFICIENCIA.abates.map(abates => abates * xpMob);
}
export function nivelProficiencia(id, xp) {
  return metasProficiencia(id).filter(meta => xp >= meta).length;
}

const inteiro = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const novaArma = () => ({ xp: 0, escolhas: Array(NIVEIS_PROFICIENCIA).fill(null) });
// Save: { armas: { [arma base]: { xp, escolhas: [opção escolhida em cada nível, ou null] } } }.
export function restaurarProficiencia(v) {
  const armas = {};
  for (const [id, dados] of Object.entries(v?.armas ?? {})) {
    if (armaBase(id) !== id) continue;
    const metas = metasProficiencia(id);
    const escolhas = Array.from({ length: NIVEIS_PROFICIENCIA }, (_, i) => {
      const e = dados?.escolhas?.[i];
      return Number.isInteger(e) && e >= 0 && e <= 2 ? e : null;
    });
    armas[id] = { xp: Math.min(inteiro(dados?.xp), metas.at(-1)), escolhas };
  }
  return { armas };
}

// Abate com a arma equipada: a arma ganha a XP do mob. Devolve o nível novo quando a arma sobe, senão null.
export function registrarAbateProficiencia(p, xpDoMob) {
  if (p.godmode || !p.proficiencia) return null;
  const base = armaBase(p.equipamentos?.arma); if (!base) return null;
  const xp = inteiro(Math.round(xpDoMob)); if (!xp) return null;
  const metas = metasProficiencia(base), arma = p.proficiencia.armas[base] ??= novaArma();
  const antes = nivelProficiencia(base, arma.xp);
  arma.xp = Math.min(arma.xp + xp, metas.at(-1));
  const depois = nivelProficiencia(base, arma.xp);
  return depois > antes ? depois : null;
}

// Resumo de uma arma para a janela (etapa 2) e para testes.
export function progressoArma(p, id) {
  const base = armaBase(id); if (!base) return null;
  const arma = p.proficiencia?.armas?.[base] ?? novaArma(), metas = metasProficiencia(base);
  const nivel = nivelProficiencia(base, arma.xp);
  return { arma: base, xp: arma.xp, nivel, metas, proxima: metas[nivel] ?? null, escolhas: [...arma.escolhas] };
}

// Etapa 2: bônus e árvores (docs/sistemas/PROFICIENCIA.md). Valores por grau da arma (I até o nível 99, II do 100 ao
// 499, III do 500 em diante); o nível 7 vale o dobro. Tudo PROVISÓRIO. Os efeitos em combate vêm na etapa 3.
export const BONUS_PROFICIENCIA = Object.freeze({
  chanceCritico: { nome: 'Chance de crítico', graus: [3, 4, 5], formato: v => '+' + v + '% de chance de crítico', icone: '/assets/proficiencia-de-armas/chance-critico.png' },
  danoCritico: { nome: 'Dano crítico', graus: [15, 25, 35], formato: v => '+' + v + ' pts de dano crítico', icone: '/assets/proficiencia-de-armas/dano-critico.png' },
  danoFisico: { nome: 'Dano físico', graus: [4, 6, 8], formato: v => '+' + v + '% de dano do soco', icone: '/assets/proficiencia-de-armas/dano-fisico.png' },
  danoKi: { nome: 'Dano de Ki', graus: [4, 6, 8], formato: v => '+' + v + '% de dano das técnicas de Ki', icone: '/assets/proficiencia-de-armas/dano-ki.png' },
  danoChefes: { nome: 'Dano contra chefes', graus: [5, 8, 12], formato: v => '+' + v + '% de dano contra chefes', icone: '/assets/proficiencia-de-armas/dano-chefes.png' },
  rouboVida: { nome: 'Roubo de vida', graus: [1.5, 2, 3], formato: v => fmt(v) + '% do dano do soco vira vida', icone: '/assets/proficiencia-de-armas/roubo-vida.png' },
  rouboKi: { nome: 'Roubo de Ki', graus: [1, 1.5, 2], formato: v => fmt(v) + '% do dano do soco vira Ki', icone: '/assets/proficiencia-de-armas/roubo-ki.png' },
  regenVida: { nome: 'Regeneração de vida', graus: [2, 5, 10], formato: v => '+' + fmt(v) + ' de vida por segundo', icone: '/assets/proficiencia-de-armas/regeneracao-vida.png' },
  regenKi: { nome: 'Regeneração de Ki', graus: [0.5, 1.5, 3], formato: v => '+' + fmt(v) + ' de Ki por segundo', icone: '/assets/proficiencia-de-armas/regeneracao-ki.png' },
  esquiva: { nome: 'Esquiva', graus: [0.5, 0.8, 1.2], formato: v => '+' + fmt(v) + '% de chance de esquivar', icone: '/assets/proficiencia-de-armas/esquiva.png' },
  vidaMaxima: { nome: 'Vida máxima', graus: [200, 600, 1500], formato: v => '+' + fmt(v) + ' de vida máxima', icone: '/assets/proficiencia-de-armas/vida-maxima.png' },
  kiMaximo: { nome: 'Ki máximo', graus: [100, 300, 800], formato: v => '+' + fmt(v) + ' de Ki máximo', icone: '/assets/proficiencia-de-armas/ki-maximo.png' },
  defesa: { nome: 'Defesa', graus: [3, 8, 20], formato: v => '+' + v + ' de defesa', icone: '/assets/proficiencia-de-armas/defesa.png' },
  recarga: { nome: 'Recarga', graus: [1, 1.5, 2], formato: v => '−' + fmt(v) + '% na recarga das técnicas', icone: '/assets/proficiencia-de-armas/reducao-recarga.png' },
  velocidade: { nome: 'Velocidade', graus: [10, 15, 20], formato: v => '+' + v + ' de velocidade a pé', icone: '/assets/proficiencia-de-armas/velocidade-pe.png' },
  xpExtra: { nome: 'XP extra', graus: [2, 3, 5], formato: v => '+' + v + '% de XP dos abates', icone: '/assets/proficiencia-de-armas/xp-extra-abates.png' }
});
function fmt(v) { return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }

// Árvores: 7 colunas (níveis), cada uma com 1 a 3 opções. Colunas 1 e 7 têm opção única, como no Tibia.
export const ARVORES_PROFICIENCIA = Object.freeze({
  'espada-yamcha': [['danoFisico'], ['regenVida', 'regenKi'], ['chanceCritico', 'velocidade'], ['rouboVida', 'defesa'], ['danoFisico', 'danoKi'], ['esquiva', 'vidaMaxima'], ['xpExtra']],
  'bastao-magico': [['danoKi'], ['regenKi', 'kiMaximo'], ['recarga', 'chanceCritico'], ['rouboKi', 'regenVida'], ['danoKi', 'danoChefes', 'velocidade'], ['esquiva', 'defesa'], ['danoKi']],
  'espada-tao-pai-pai': [['chanceCritico'], ['danoCritico', 'danoFisico'], ['velocidade', 'esquiva'], ['rouboVida', 'regenKi'], ['chanceCritico', 'danoChefes'], ['vidaMaxima', 'defesa', 'recarga'], ['danoCritico']],
  'espada-janemba': [['danoFisico'], ['rouboVida', 'rouboKi'], ['chanceCritico', 'danoKi'], ['vidaMaxima', 'kiMaximo', 'defesa'], ['danoChefes', 'recarga'], ['esquiva', 'regenVida'], ['rouboVida']],
  'espada-z': [['danoFisico'], ['chanceCritico', 'danoKi'], ['defesa', 'vidaMaxima'], ['danoCritico', 'danoChefes', 'xpExtra'], ['recarga', 'regenKi'], ['esquiva', 'rouboVida'], ['danoFisico']],
  'luvas-super-c17': [['danoKi'], ['regenKi', 'rouboKi'], ['recarga', 'velocidade'], ['danoKi', 'chanceCritico', 'danoChefes'], ['vidaMaxima', 'kiMaximo'], ['esquiva', 'defesa'], ['recarga']],
  'lamina-grande-cratera': [['danoFisico'], ['danoChefes', 'danoCritico'], ['regenVida', 'rouboVida'], ['chanceCritico', 'danoKi', 'defesa'], ['vidaMaxima', 'esquiva'], ['recarga', 'xpExtra'], ['danoChefes']]
});

export function grauArma(id) {
  const base = armaBase(id); if (!base) return 0;
  const nivel = NOVOS_ITENS[base].nivel;
  return nivel >= 500 ? 3 : nivel >= 100 ? 2 : 1;
}
// Valor de um bônus numa coluna da arma (coluna 0 a 6; a última vale o dobro).
export function valorBonus(id, coluna, bonus) {
  const def = BONUS_PROFICIENCIA[bonus], grau = grauArma(id); if (!def || !grau) return 0;
  return def.graus[grau - 1] * (coluna === NIVEIS_PROFICIENCIA - 1 ? 2 : 1);
}
export function descricaoBonus(id, coluna, bonus) {
  return BONUS_PROFICIENCIA[bonus]?.formato(valorBonus(id, coluna, bonus)) ?? '';
}
export function arvoreArma(id) { return ARVORES_PROFICIENCIA[armaBase(id)] ?? null; }

// Aplica as escolhas da janela: só em colunas liberadas e com opção existente. Trocar é livre e de graça (Pedro).
export function aplicarEscolhasProficiencia(p, id, escolhas) {
  const base = armaBase(id), arvore = arvoreArma(id);
  if (!base || !arvore) return { ok: false, reason: 'Essa arma não tem proficiência.' };
  if (!Array.isArray(escolhas) || escolhas.length !== NIVEIS_PROFICIENCIA) return { ok: false, reason: 'Escolhas inválidas.' };
  const arma = p.proficiencia.armas[base] ?? novaArma(), nivel = nivelProficiencia(base, arma.xp);
  const novas = [];
  for (let i = 0; i < NIVEIS_PROFICIENCIA; i++) {
    const e = escolhas[i];
    if (e === null) { novas.push(null); continue; }
    if (!Number.isInteger(e) || e < 0 || e >= arvore[i].length) return { ok: false, reason: 'Escolhas inválidas.' };
    if (i >= nivel) return { ok: false, reason: 'O nível ' + (i + 1) + ' dessa arma ainda não foi liberado.' };
    novas.push(e);
  }
  arma.escolhas = novas;
  p.proficiencia.armas[base] = arma;
  if (p.proficienciaReal && !Object.hasOwn(p.proficienciaTeste.armas, base)) p.proficienciaReal.armas[base] = arma;
  return { ok: true };
}

// Etapa 3: efeitos. Soma dos bônus escolhidos (em níveis liberados) da arma; valores na unidade da tabela (% ou pontos).
// Só valem com a arma equipada e com o nível exigido da arma atingido, como os atributos da peça.
export const CRITICO_BASE = 10;   // +10% de dano no crítico, como no Tibia; o "Dano crítico" soma a isso. PROVISÓRIO.
const ZERADO = Object.freeze(Object.fromEntries(Object.keys(BONUS_PROFICIENCIA).map(b => [b, 0])));
const cacheBonus = new Map();
export function somarBonusArma(id, proficiencia) {
  const base = armaBase(id), arvore = arvoreArma(id), dados = base && proficiencia?.armas?.[base];
  if (!arvore || !dados) return ZERADO;
  const nivel = nivelProficiencia(base, dados.xp), chave = base + ':' + nivel + ':' + dados.escolhas.join(',');
  let total = cacheBonus.get(chave);
  if (!total) {
    total = { ...ZERADO };
    dados.escolhas.forEach((e, i) => { if (e != null && i < nivel && arvore[i][e]) total[arvore[i][e]] += valorBonus(base, i, arvore[i][e]); });
    for (const b of Object.keys(total)) total[b] = Math.round(total[b] * 1000) / 1000;
    if (cacheBonus.size > 500) cacheBonus.clear();
    cacheBonus.set(chave, total = Object.freeze(total));
  }
  return total;
}
export function bonusProficiencia(p) {
  const id = p?.equipamentos?.arma, item = id && Object.hasOwn(NOVOS_ITENS, id) ? NOVOS_ITENS[id] : null;
  if (!item || item.nivel > (p.level ?? 0)) return ZERADO;
  return somarBonusArma(id, p.proficiencia);
}

// Teste (God Mode): põe a arma exatamente no nível pedido (0 a 7) e tira as escolhas dos níveis que ficaram bloqueados.
export function definirNivelProficiencia(p, id, nivel) {
  const base = armaBase(id);
  if (!base || !arvoreArma(id)) return { ok: false, reason: 'Essa arma não tem proficiência.' };
  if (!Number.isInteger(nivel) || nivel < 0 || nivel > NIVEIS_PROFICIENCIA) return { ok: false, reason: 'Nível inválido.' };
  const anterior = p.proficiencia.armas[base] ?? novaArma();
  const arma = {
    xp: nivel ? metasProficiencia(base)[nivel - 1] : 0,
    escolhas: anterior.escolhas.map((e, i) => i < nivel ? e : null)
  };
  p.proficiencia.armas[base] = p.proficienciaTeste.armas[base] = arma;
  return { ok: true };
}

export function resetarProficiencia(p, id) {
  const base = armaBase(id);
  if (p.godmode && base && Object.hasOwn(p.proficienciaTeste.armas, base)) {
    delete p.proficienciaTeste.armas[base];
    const real = p.proficienciaReal.armas[base];
    if (real) p.proficiencia.armas[base] = real;
    else delete p.proficiencia.armas[base];
    return { ok: true };
  }
  return aplicarEscolhasProficiencia(p, id, novaArma().escolhas);
}
