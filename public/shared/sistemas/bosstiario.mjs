import { BOSSTIARIO } from './bosstiario-config.mjs';
import { TIPOS_CHEFE } from './recompensas-mobs.mjs';
import { CHEFES_PESSOAIS_BESTIARIO, abatesDeChefeUnico, chaveBestiario } from './progresso-bestiario.mjs';

export const idBossColetivo = especie => 'world-boss:' + especie;
// Subchefe conta só para o Bestiário, não para o Bosstiário (pedido do Pedro, 16/12/2026).
export const SO_BESTIARIO = new Set(['subboss']);
const chefeDoBosstiario = tipo => TIPOS_CHEFE.has(tipo) && !SO_BESTIARIO.has(tipo);
export const chefeDoCatalogo = mob => chefeDoBosstiario(mob.type);
const tipoDaFicha = id => id.slice(id.indexOf(':') + 1);
const inteiro = valor => Number.isSafeInteger(valor) && valor >= 0 ? valor : 0;
const melhorias = Object.entries(BOSSTIARIO.melhorias);

export function restaurarBosstiario(salvo) {
  const niveis = Object.fromEntries(melhorias.map(([id, m]) => [id, Math.min(m.limite, inteiro(salvo?.niveis?.[id]))]));
  const gastos = salvo?.gastos ?? melhorias.reduce((total, [id, m]) => total + niveis[id] * m.custo, 0);
  return {
    versao: inteiro(salvo?.versao),
    historicoMigrado: salvo?.historicoMigrado === true,
    niveis,
    gastos: inteiro(gastos),
    coletivos: Object.fromEntries(Object.entries(salvo?.coletivos ?? {})
      .filter(([id, v]) => /^world-boss:[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(id) && inteiro(v) > 0))
  };
}

export function importarAbatesBoss(p) {
  if (p.bosstiario.historicoMigrado) return;
  for (const chefe of CHEFES_PESSOAIS_BESTIARIO) {
    const id = chaveBestiario(chefe);
    const anterior = abatesDeChefeUnico(p, id);
    if (anterior > (p.bestiarioAbates[id] ?? 0)) p.bestiarioAbates[id] = anterior;
  }
  p.bosstiario.historicoMigrado = true;
}

export function progressoBoss(id, abates) {
  const marcos = BOSSTIARIO.marcosPorBoss[id] ?? BOSSTIARIO.marcosPadrao;
  const proximo = marcos.find(m => abates < m.abates);
  return { abates, marcos, pontos:marcos.reduce((n, m) => n + (abates >= m.abates ? m.pontos : 0), 0),
    proximo:proximo?.abates ?? null, recompensa:proximo?.pontos ?? 0 };
}

export function abatesBoss(p, id) {
  if (id.startsWith('world-boss:')) return p.bosstiario.coletivos[id] ?? 0;
  return p.bestiarioAbates[id] ?? 0;
}

export function estadoBosstiario(p) {
  const ids = [...Object.keys(p.bestiarioAbates).filter(id => chefeDoBosstiario(tipoDaFicha(id))),
    ...Object.keys(p.bosstiario.coletivos)];
  const ganhos = [...ids].reduce((soma, id) => soma + progressoBoss(id, abatesBoss(p, id)).pontos, 0);
  const { gastos } = p.bosstiario;
  const opcoes = melhorias.map(([id, m]) => {
    const nivel = p.bosstiario.niveis[id];
    return { id, nome:m.nome, nivel, limite:m.limite, custo:m.custo, efeito:nivel * m.porNivel,
      proximo:nivel < m.limite ? (nivel + 1) * m.porNivel : null };
  });
  return { ganhos, gastos, saldo:Math.max(0, ganhos - gastos), melhorias:opcoes, versao:p.bosstiario.versao };
}

export function comprarMelhoriaBoss(p, { melhoria, versao }) {
  const antes = estadoBosstiario(p);
  const m = antes.melhorias.find(m => m.id === melhoria);
  const falha = reason => ({ ok:false, reason, bosstiario:antes });
  if (!p.connected || p.hp <= 0 || p.godmode || p.observacaoCriador || p.salaTreino) return falha('Melhoria indisponível agora.');
  if (versao !== antes.versao) return falha('O saldo mudou. Confira o nível atual.');
  if (!m || m.proximo === null) return falha('Melhoria inválida ou no nível máximo.');
  if (antes.saldo < m.custo) return falha('Pontos de Boss insuficientes.');
  p.bosstiario.niveis[melhoria]++;
  p.bosstiario.gastos += m.custo;
  p.bosstiario.versao++;
  return { ok:true, bosstiario:estadoBosstiario(p) };
}

export function bonusBoss(p, id) {
  if (p.godmode || p.salaTreino) return 0;
  return (p.bosstiario?.niveis[id] ?? 0) * BOSSTIARIO.melhorias[id].porNivel / 100;
}
export const lootElegivelBoss = mob => !mob.teste && !mob.invocacaoDeTeste && !mob.eventoOcorrenciaId && !mob.eventoInstanciaId && !mob.worldBoss;
export const spawnElegivelBoss = (huntPrivada, garantido) => huntPrivada && !garantido;
