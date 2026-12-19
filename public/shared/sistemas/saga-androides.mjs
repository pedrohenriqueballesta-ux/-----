// Saga dos Androides (Pedro, 26/11/2026). Primeira hunt dos androides, nas Montanhas Nevadas da Terra Selvagem:
//   1. O jogador ACEITA a task no painel de Missões; só depois disso os abates contam.
//   2. Meta compartilhada de abates de C16, C17 e C18 (mobs comuns da hunt).
//   3. Cumprida a meta, o C17 Infernal (chefe da task) aparece só para este personagem. Vencê-lo conclui a task
//      e registra o desbloqueio do Super C17 no personagem.
//   4. Super C17 entra no sorteio lendário da hunt depois que o jogador vence o C17 Infernal.
// Os chefes da saga são pessoais (campo `dono` do mob, Game.mesmoLugar), como os da Saga do Cell.
// QUANTIDADES, RECOMPENSAS E NÍVEIS SÃO PROVISÓRIOS (Pedro: "as quantidades ficam em aberto para o balanceamento").

export const AREA_NEVE = 'terra-neve';
export const ID_TASK_ANDROIDES = 'saga-androides-1';
export const META_ANDROIDES = 5000;
const TIPOS_ANDROIDES = ['androide18', 'androide17', 'androide16'];
// C17 Infernal: a distância da chegada onde nasce (ponto exato em chão livre, procurado pelo Game), como o Semiperfeito.
export const CHEFE_INFERNAL = Object.freeze({ type: 'c17Infernal', area: AREA_NEVE, distancia: 240 });
export const MISSAO_ANDROIDES = Object.freeze({
  id: ID_TASK_ANDROIDES, categoria: 'saga', saga: 'Saga dos Androides', aceitar: true, area: AREA_NEVE,
  nome: 'Os Androides · Caçada nas Montanhas Nevadas',
  descricao: 'Derrote 5.000 androides no total entre C16, C17 e C18 nas Montanhas Nevadas para enfrentar o C17 Infernal.',
  recompensa: { zeni: 1500, xp: 1500 }
});

const inteiro = n => Number.isSafeInteger(n) && n >= 0 ? Math.min(n, 1e6) : 0;
export function restaurarSagaAndroides(v, missoes) {
  const contagens = Object.fromEntries(TIPOS_ANDROIDES.map(k => [k, inteiro(v?.contagens?.[k])]));
  const resgatada = Array.isArray(missoes?.resgatadas) && missoes.resgatadas.includes('task-terra-neve');
  const antiga = resgatada ? 1300 : missoes?.tasksAtivas?.['task-terra-neve'];
  contagens.androide17 = Math.max(contagens.androide17, Math.min(1300, inteiro(antiga)));
  return { aceita: v?.aceita === true || Number.isInteger(antiga), contagens, venceuInfernal: v?.venceuInfernal === true, resgatada: v?.resgatada === true,
    superVencidos: inteiro(v?.superVencidos) };
}
const abates = s => TIPOS_ANDROIDES.reduce((total, tipo) => total + s.contagens[tipo], 0);
const metasCumpridas = s => abates(s) >= META_ANDROIDES;
// O Super C17 fica liberado para o personagem que venceu o C17 Infernal.
export const superC17Liberado = p => p.sagaAndroides?.venceuInfernal === true;

// Chefe pessoal que o personagem deve encontrar agora nesta saga (ou null). O Super C17 depende do relógio, que é do Game.
export function chefeInfernalPendente(p) {
  const s = p.sagaAndroides;
  return s?.aceita && !s.venceuInfernal && metasCumpridas(s) ? CHEFE_INFERNAL : null;
}
// Abate feito pelo personagem. Devolve um texto de aviso quando algo da saga mudou.
export function registrarAbateAndroides(p, mob) {
  const s = p.sagaAndroides; if (!s || p.godmode) return null;
  if (mob.dono === p.id && mob.type === CHEFE_INFERNAL.type && chefeInfernalPendente(p)) {
    s.venceuInfernal = true;
    return 'C17 Infernal derrotado! Task concluída: resgate a recompensa. O Super C17 agora pode aparecer para você nas Montanhas Nevadas.';
  }
  if (mob.chefeRaroDeHunt && !mob.invocacaoDeTeste && mob.instancia === p.id && mob.type === 'superC17' && superC17Liberado(p)) {
    s.superVencidos++; return null;
  }
  if (!s.aceita || s.venceuInfernal || mob.dono || mob.area !== AREA_NEVE || !TIPOS_ANDROIDES.includes(mob.type) || metasCumpridas(s)) return null;
  s.contagens[mob.type]++;
  return metasCumpridas(s) ? 'Metas cumpridas! O C17 Infernal está vindo atrás de você nas Montanhas Nevadas.' : null;
}
function progresso(s) {
  const atual = s.venceuInfernal ? META_ANDROIDES : Math.min(META_ANDROIDES, abates(s));
  return { atual: atual + Number(s.venceuInfernal), meta: META_ANDROIDES + 1,
    objetivos: [{ nome: 'Androides (C16, C17 e C18)', atual, meta: META_ANDROIDES }, { nome: 'C17 Infernal', atual: Number(s.venceuInfernal), meta: 1 }],
    texto: 'Androides ' + atual.toLocaleString('pt-BR') + '/5.000 · C17 Infernal ' + Number(s.venceuInfernal) + '/1' };
}
// Entrada no formato do painel de Missões (missoes.mjs).
export function listarSagaAndroides(p) {
  const s = p.sagaAndroides, pr = progresso(s);
  const estado = s.resgatada ? 'resgatada' : s.venceuInfernal ? 'concluida' : s.aceita ? 'andamento' : 'disponivel';
  const extra = s.venceuInfernal ? ' Super C17 liberado no sorteio lendário das Montanhas Nevadas.' : '';
  return [{ ...MISSAO_ANDROIDES, aceita: s.aceita, descricao: MISSAO_ANDROIDES.descricao + extra,
    objetivos: s.aceita ? pr.objetivos : undefined, progresso: Math.min(pr.atual, pr.meta), meta: pr.meta, estado }];
}
export function aceitarTaskAndroides(p) {
  const s = p.sagaAndroides; if (s.aceita) return { ok: false, reason: 'Task já aceita.' };
  s.aceita = true; return { ok: true, aviso: 'Task aceita: derrote C16, C17 e C18 nas Montanhas Nevadas.' };
}
export function entregarTaskAndroides(p) {
  const s = p.sagaAndroides;
  if (!s.venceuInfernal || s.resgatada) return { ok: false, reason: 'Missão indisponível para resgate.' };
  s.resgatada = true; return { ok: true };
}
// Golpes especiais (Pedro, 26/11/2026, folhas enviadas): os dois são TARGET (perseguem o alvo e acertam), o padrão do jogo.
// C17 Infernal: rajadas brancas das mãos. Super C17: Shocking Death Ball, a bola vermelha carregada na mão.
// Alcance, aviso antes de soltar, recarga, multiplicador do ataque e velocidade do projétil. PROVISÓRIOS.
export const ESPECIAIS_ANDROIDES = Object.freeze({
  c17Infernal: Object.freeze({ golpe: 'rajadasBrancas', visual: 'rajadaBranca', alcance: 520, aviso: 0.6, recarga: 7, dano: 1.6, velocidade: 480 }),
  superC17: Object.freeze({ golpe: 'deathBall', visual: 'deathBall', alcance: 560, aviso: 1.0, recarga: 9, dano: 2.4, velocidade: 380 })
});
