// Saga dos Androides (Pedro, 26/11/2026). Primeira hunt dos androides, nas Montanhas Nevadas da Terra Selvagem:
//   1. O jogador ACEITA a task no painel de Missões; só depois disso os abates contam.
//   2. Meta compartilhada de abates de C16, C17 e C18 (mobs comuns da hunt).
//   3. Cumprida a meta, o C17 Infernal (chefe da task) aparece só para este personagem. Vencê-lo conclui a task
//      e registra o desbloqueio do Super C17 no personagem.
//   4. Super C17 entra no sorteio lendário da hunt depois que o jogador vence o C17 Infernal.
//   5. Task repetível (pedido de 20/12/2026): depois de resgatar a recompensa, o jogador pode aceitar a task de novo
//      quantas vezes quiser. Cada repetição pede os 5.000 androides outra vez e termina no C17 Infernal, que deixa cair
//      o Fragmento do Inferno (Passagem Infernal). A recompensa de zeni e XP é só da primeira vez.
// Os chefes da saga são pessoais (campo `dono` do mob, Game.mesmoLugar), como os da Saga do Cell.
// QUANTIDADES, RECOMPENSAS E NÍVEIS SÃO PROVISÓRIOS (Pedro: "as quantidades ficam em aberto para o balanceamento").

import { PASSAGEM_INFERNAL } from './passagem-infernal-config.mjs';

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
  const resgatadaTask = v?.resgatada === true;
  // Depois do resgate, a task só está aceita numa repetição (antes do repetível ela ficava aceita para sempre).
  const repetindo = resgatadaTask && v?.repetindo === true;
  return { aceita: resgatadaTask ? repetindo : v?.aceita === true || Number.isInteger(antiga), contagens, venceuInfernal: v?.venceuInfernal === true,
    resgatada: resgatadaTask, repetindo, superVencidos: inteiro(v?.superVencidos), infernalVencidos: inteiro(v?.infernalVencidos) };
}
const abates = s => TIPOS_ANDROIDES.reduce((total, tipo) => total + s.contagens[tipo], 0);
const metasCumpridas = s => abates(s) >= META_ANDROIDES;
// Primeira vez concluída e ainda sem resgate: nada conta até o jogador resgatar a recompensa.
const aguardandoResgate = s => s.venceuInfernal && !s.resgatada;
const zerarContagens = s => { for (const tipo of TIPOS_ANDROIDES) s.contagens[tipo] = 0; };
// O Super C17 fica liberado para o personagem que venceu o C17 Infernal.
export const superC17Liberado = p => p.sagaAndroides?.venceuInfernal === true;

// Chefe pessoal que o personagem deve encontrar agora nesta saga (ou null). O Super C17 depende do relógio, que é do Game.
export function chefeInfernalPendente(p) {
  const s = p.sagaAndroides;
  return s?.aceita && !aguardandoResgate(s) && metasCumpridas(s) ? CHEFE_INFERNAL : null;
}
// Abate feito pelo personagem. Devolve um texto de aviso quando algo da saga mudou.
export function registrarAbateAndroides(p, mob) {
  const s = p.sagaAndroides; if (!s || (p.godmode && !p.beneficiosDeTeste)) return null;
  if (mob.dono === p.id && mob.type === CHEFE_INFERNAL.type && chefeInfernalPendente(p)) {
    s.infernalVencidos++;
    if (s.venceuInfernal) {   // repetição: a task volta a ficar disponível, sem recompensa
      s.aceita = s.repetindo = false; zerarContagens(s);
      return 'C17 Infernal derrotado de novo! Aceite a task outra vez no painel de Missões para enfrentá-lo de novo.';
    }
    s.venceuInfernal = true;
    return 'C17 Infernal derrotado! Task concluída: resgate a recompensa. O Super C17 agora pode aparecer para você nas Montanhas Nevadas.';
  }
  // Super C17: o lendário da hunt (depois do C17 Infernal) e o da Passagem Infernal (Sala Infernal, chefe pessoal).
  if (mob.type === 'superC17' && ((mob.chefeRaroDeHunt && !mob.invocacaoDeTeste && mob.instancia === p.id && superC17Liberado(p))
    || (mob.infernal && mob.dono === p.id))) {
    s.superVencidos++; return null;
  }
  if (!s.aceita || aguardandoResgate(s) || mob.dono || mob.area !== AREA_NEVE || !TIPOS_ANDROIDES.includes(mob.type) || metasCumpridas(s)) return null;
  s.contagens[mob.type]++;
  return metasCumpridas(s) ? 'Metas cumpridas! O C17 Infernal está vindo atrás de você nas Montanhas Nevadas.' : null;
}
// Painel de Missões (pedido de 20/12/2026): o caminho até o Super C17 na Sala Infernal, com os fragmentos e as
// passagens que o personagem já tem.
const numero = n => n.toLocaleString('pt-BR');
function caminhoSuperC17(p) {
  const s = p.sagaAndroides, P = PASSAGEM_INFERNAL;
  const vezes = s.infernalVencidos ? ' C17 Infernal vencido ' + numero(s.infernalVencidos) + (s.infernalVencidos === 1 ? ' vez.' : ' vezes.') : '';
  return {
    titulo: 'Como enfrentar o Super C17',
    passos: [
      'Derrote ' + numero(META_ANDROIDES) + ' androides (C16, C17 e C18) nas Montanhas Nevadas.',
      'Vença o C17 Infernal: ele deixa cair o Fragmento do Inferno (' + Math.round(P.chanceFragmento * 100) + '%).',
      'Junte ' + P.fragmentosPorPassagem + ' fragmentos e forje a Passagem Infernal com o Dr. Brief (' + numero(P.zeniPorPassagem) + ' Z).',
      'Use a passagem numa zona segura (menu da mochila) e vença o Super C17 na Sala Infernal em ' + Math.round(P.duracao / 60) + ' minutos.'
    ],
    fragmentos: p.inventory?.[P.fragmento] ?? 0, meta: P.fragmentosPorPassagem, passagens: p.inventory?.[P.passagem] ?? 0,
    nota: s.resgatada
      ? 'Task repetível: aceite de novo para enfrentar o C17 Infernal outra vez e buscar mais fragmentos. A recompensa foi só da primeira vez.' + vezes
      : 'A recompensa é só da primeira vez; depois a task pode ser repetida quantas vezes quiser. Vencer o C17 Infernal também coloca o Super C17 no sorteio lendário das Montanhas Nevadas.'
  };
}
function progresso(s) {
  const venceu = Number(aguardandoResgate(s));
  const atual = venceu ? META_ANDROIDES : Math.min(META_ANDROIDES, abates(s));
  return { atual: atual + venceu, meta: META_ANDROIDES + 1,
    objetivos: [{ nome: 'Androides (C16, C17 e C18)', atual, meta: META_ANDROIDES }, { nome: 'C17 Infernal', atual: venceu, meta: 1 }],
    texto: 'Androides ' + atual.toLocaleString('pt-BR') + '/5.000 · C17 Infernal ' + venceu + '/1' };
}
// Entrada no formato do painel de Missões (missoes.mjs).
export function listarSagaAndroides(p) {
  const s = p.sagaAndroides, pr = progresso(s);
  // Depois do resgate a task é repetível: volta a ficar disponível (ou em andamento), sem recompensa.
  const estado = aguardandoResgate(s) ? 'concluida' : s.aceita ? 'andamento' : 'disponivel';
  return [{ ...MISSAO_ANDROIDES, ...(s.resgatada ? { recompensa: {}, repetivel: true } : {}), aceita: s.aceita,
    objetivos: s.aceita ? pr.objetivos : undefined, progresso: Math.min(pr.atual, pr.meta), meta: pr.meta, estado,
    caminho: caminhoSuperC17(p) }];
}
export function aceitarTaskAndroides(p) {
  const s = p.sagaAndroides; if (s.aceita) return { ok: false, reason: 'Task já aceita.' };
  if (aguardandoResgate(s)) return { ok: false, reason: 'Resgate a recompensa da task antes de repeti-la.' };
  // Repetição: os 5.000 androides contam do zero de novo.
  if (s.resgatada) { zerarContagens(s); s.repetindo = true; }
  s.aceita = true; return { ok: true, aviso: 'Task aceita: derrote C16, C17 e C18 nas Montanhas Nevadas.' };
}
export function entregarTaskAndroides(p) {
  const s = p.sagaAndroides;
  if (!s.venceuInfernal || s.resgatada) return { ok: false, reason: 'Missão indisponível para resgate.' };
  // A task fica livre para ser aceita de novo (repetível).
  s.resgatada = true; s.aceita = s.repetindo = false; zerarContagens(s); return { ok: true };
}
// Golpes especiais (Pedro, 26/11/2026, folhas enviadas): os dois são TARGET (perseguem o alvo e acertam), o padrão do jogo.
// C17 Infernal: rajadas brancas das mãos. Super C17: Shocking Death Ball, a bola vermelha carregada na mão.
// Alcance, aviso antes de soltar, recarga, multiplicador do ataque e velocidade do projétil. PROVISÓRIOS.
export const ESPECIAIS_ANDROIDES = Object.freeze({
  c17Infernal: Object.freeze({ golpe: 'rajadasBrancas', visual: 'rajadaBranca', alcance: 520, aviso: 0.6, recarga: 7, dano: 1.6, velocidade: 480 }),
  superC17: Object.freeze({ golpe: 'deathBall', visual: 'deathBall', alcance: 560, aviso: 1.0, recarga: 9, dano: 2.4, velocidade: 380 })
});
