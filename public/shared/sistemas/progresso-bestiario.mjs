import { TIPOS_CHEFE } from '../nucleo/enemies.mjs';
import { CHEFES_DA_SAGA } from './saga-cell.mjs';
import { CHEFE_INFERNAL } from './saga-androides.mjs';
import { CHEFES_TASK } from './chefes-task.mjs';
import { CHEFE_CYBORG, CHEFE_TSURU } from './chefes-floresta.mjs';

// O Rei Piccolo da Jarra Selada aparece em qualquer hunt, mas é uma ficha só (sem área própria). O Super C17 da Passagem
// Infernal (Sala Infernal) conta na mesma ficha do Super C17 das Montanhas Nevadas.
export const chaveBestiario = mob => (mob.type === 'reiPiccolo' ? 'jarra-selada' : mob.type === 'superC17' ? 'terra-neve' : mob.area) + ':' + mob.type;

const chefesUnicos = [...Object.values(CHEFES_DA_SAGA), CHEFE_INFERNAL];
export const CHEFES_PESSOAIS_BESTIARIO = [...chefesUnicos, ...CHEFES_TASK, CHEFE_CYBORG, CHEFE_TSURU, { type:'superC17', area:'terra-neve', raro:true }];

export function metaDrops(mob) {
  return mob.raro || TIPOS_CHEFE.has(mob.type) ? 1 : 50;
}

export function restaurarAbatesBestiario(salvo) {
  return Object.fromEntries(Object.entries(salvo ?? {}).filter(([chave, abates]) =>
    /^[\w-]+:[\w-]+$/.test(chave) && Number.isSafeInteger(abates) && abates > 0));
}

export const idDeFichaBestiarioValido = id => typeof id === 'string' && /^[\w-]+:[\w-]+$/.test(id);

export function registrarAbateBestiario(p, mob, quantidade = 1) {
  if (!mob.area || mob.teste || mob.invocacaoDeTeste || (p.godmode && !p.beneficiosDeTeste)) return;
  if (TIPOS_CHEFE.has(mob.type) && (mob.worldBoss || mob.eventoOcorrenciaId || mob.eventoInstanciaId)) return;
  const chave = chaveBestiario(mob);
  const abates = p.bestiarioAbates[chave] ?? 0;
  if (abates >= Number.MAX_SAFE_INTEGER) return;
  // Invasor da Fenda Dimensional conta mais de um abate (quantidade).
  p.bestiarioAbates[chave] = Math.min(Number.MAX_SAFE_INTEGER, abates + quantidade);
  p.bestiarioRevisao++;
}

export function abatesDeChefeUnico(p, chave) {
  // Saga do Cell repetível (20/12/2026): cada saga concluída venceu os três chefes uma vez.
  const { etapa, venceu, concluidas = 0 } = p.sagaCell ?? {};
  if (chave === chaveBestiario(CHEFES_DA_SAGA.semiDeserto)) return concluidas + Number(etapa >= 3 || (etapa === 2 && venceu === true));
  if (chave === chaveBestiario(CHEFES_DA_SAGA.semiIlha)) return concluidas + Number(etapa >= 4 || (etapa === 3 && venceu === true));
  if (chave === chaveBestiario(CHEFES_DA_SAGA.perfeito)) return concluidas + Number(etapa >= 5 || (etapa === 4 && venceu === true));
  if (chave === chaveBestiario(CHEFE_INFERNAL)) return Number(p.sagaAndroides?.venceuInfernal === true);
  if (CHEFES_TASK.some(c => chaveBestiario(c) === chave && p.missoes?.chefesTaskVencidos?.includes(c.type))) return 1;
  if (chave === chaveBestiario(CHEFE_CYBORG)) return Number(p.chefesFloresta?.cyborgVencido === true);
  if (chave === chaveBestiario(CHEFE_TSURU)) return p.chefesFloresta?.tsuruVencidos ?? 0;
  if (chave === 'terra-neve:superC17') return p.sagaAndroides?.superVencidos ?? 0;
  return 0;
}
