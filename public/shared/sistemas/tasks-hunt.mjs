import { areaPorId } from '../nucleo/config.mjs';
import { mobStats } from '../nucleo/enemies.mjs';
import { AREA_ILHA, ilhaLiberada } from './saga-cell.mjs';
import { TAOS_POR_CYBORG } from './chefes-floresta.mjs';
import { CHEFES_TASK } from './chefes-task.mjs';

// Na ordem das hunts por nível. Troca de faixas (pedido de 18/12/2026): zeni e XP seguem a posição da hunt na
// ordem, não a hunt (a 4ª hunt paga o que a 4ª pagava); itens e chefes continuam com a hunt de cada task. Antes:
// Floresta do Sudeste 50.630 Z + 63.320 XP; Planícies 1.756 Z; Campo de Batalha 3.045 Z + 0,5 nível;
// Deserto 4.800 Z; Ilha 20.860 Z + 1 nível; Planalto 50.000 Z + 1 nível.
// Deserto das Mesas sem task de hunt (pedido de 18/12/2026): a Saga do Cell já pede os Cell Jr. de lá.
const objetivos = [
  ['terra-montanhas', 'estegossauro', 300, { zeni: 505, chefe: 'yamchaBoss' }],
  ['inicial', 'inseto', 1000, { zeni: 818, itens: { 'botas-brancas': 1 } }],
  ['terra-descampado', 'roboMai', 1000, { zeni: 1225, itens: { 'bastao-magico': 1 } }],
  // Repetível (pedido de 18/12/2026): depois do resgate volta a ficar disponível para aceitar de novo.
  ['terra-floresta', 'taoPaiPai', TAOS_POR_CYBORG, { zeni: 1756, chefe: 'taoCyborg' }, { repetivel: true }],
  ['vegeta-planicies', 'hatchiyack', 1000, { zeni: 3045, niveisXp: .5, itens: { 'luvas-hatchiyack': 1 } }],
  ['media', 'guerreiro', 1200, { zeni: 4800 }],
  ['vegeta-canions', 'dodoria', 2000, { zeni: 5650, xp: 10075, itens: { 'calca-vegeta': 1 } }],
  ['terra-ilha', 'androide18Pos', 2000, { zeni: 50000, niveisXp: 1 }],
  ['vegeta-floresta', 'nappa', 2500, { zeni: 140800, xp: 63240 }],
  ['dificil', 'porunga', 2000, { zeni: 50630, xp: 63320, chefe: 'boss' }],
  ['vegeta-lava', 'oozaru', 3000, { zeni: 70150, xp: 123900, itens: { 'gi-goku': 1 } }],
  ['norte', 'nail', 3050, { zeni: 100248, xp: 173708, chefe: 'neva' }],
  ['vegeta-cratera', 'broly', 5000, { zeni: 150000, xp: 382950 }]
];

let catalogo, porArea;
export function tasksHunt() {
  if (catalogo) return catalogo;
  catalogo = Object.freeze(objetivos.map(([area, tipo, meta, recompensa, { repetivel = false } = {}]) => {
    const zona = areaPorId(area);
    const mob = mobStats(tipo, area);
    return Object.freeze({
      id: 'task-' + area, categoria: 'task', area, tipo, meta, nivel: zona.nivel[0], nome: zona.name, repetivel,
      descricao: 'Derrote ' + meta + ' inimigos do tipo ' + mob.name + ' nesta hunt.' + (repetivel ? ' Pode ser feita quantas vezes quiser.' : ''),
      recompensa: Object.freeze({ ...recompensa, itens: Object.freeze(recompensa.itens ?? {}),
        ...(recompensa.chefe && { chefe: mobStats(recompensa.chefe, area).name }) })
    });
  }));
  porArea = new Map(catalogo.map(t => [t.area, t]));
  return catalogo;
}

export function objetivoTaskCumprido(p, area) {
  tasksHunt();
  const task = porArea.get(area);
  return Boolean(task && (p.missoes.resgatadas.includes(task.id) || p.missoes.tasksAtivas[task.id] >= task.meta));
}

export function chefesTaskPendentes(p) {
  return CHEFES_TASK.filter(c => !p.missoes.chefesTaskVencidos.includes(c.type) && objetivoTaskCumprido(p, c.area));
}

export function registrarChefeDaTask(p, mob) {
  if (mob.teste || mob.invocacaoDeTeste || (p.godmode && !p.beneficiosDeTeste) || mob.dono !== p.id) return;
  if (chefesTaskPendentes(p).some(c => c.type === mob.type && c.area === mob.area)) {
    p.missoes.chefesTaskVencidos.push(mob.type);
  }
}

export function registrarAbateTask(p, mob) {
  if (mob.teste || mob.invocacaoDeTeste || (p.godmode && !p.beneficiosDeTeste)) return;
  tasksHunt();
  const task = porArea.get(mob.area);
  if (task?.tipo !== mob.type) return;
  const contagens = p.missoes.tasksAtivas;
  if (Object.hasOwn(contagens, task.id) && contagens[task.id] < task.meta) contagens[task.id]++;
}

function bloqueioTask(p, task) {
  const nivel = p.beneficiosDeTeste ? p.level : p.levelReal ?? p.level;
  if (nivel < task.nivel) return 'Disponível a partir do nível ' + task.nivel + '.';
  if (task.area === AREA_ILHA && !ilhaLiberada(p)) return 'Libere a Ilha da Arena na Saga do Cell.';
  return null;
}

export function listarTasks(p) {
  const { tasksAtivas, resgatadas, acompanhada } = p.missoes;
  return tasksHunt().map(task => {
    // Repetível: a lista de resgatadas só registra que já foi feita uma vez (o chefe da task usa isso); não trava.
    const resgatada = !task.repetivel && resgatadas.includes(task.id);
    const ativa = Object.hasOwn(tasksAtivas, task.id);
    const progresso = resgatada ? task.meta : (tasksAtivas[task.id] ?? 0);
    const bloqueio = ativa || resgatada ? null : bloqueioTask(p, task);
    const estado = resgatada ? 'resgatada' : progresso >= task.meta ? 'concluida' :
      ativa ? 'andamento' : bloqueio ? 'bloqueada' : 'disponivel';
    return { ...task, progresso, estado, bloqueio, acompanhada: ativa && acompanhada === task.id };
  });
}

export function aceitarTask(p, id) {
  const task = tasksHunt().find(t => t.id === id);
  if (!task) return { ok: false, reason: 'Task indisponível.' };
  if (p.godmode && !p.beneficiosDeTeste) return { ok: false, reason: 'Desative o God Mode para aceitar tasks.' };
  if ((!task.repetivel && p.missoes.resgatadas.includes(id)) || Object.hasOwn(p.missoes.tasksAtivas, id))
    return { ok: false, reason: 'Você já aceitou esta task.' };
  const bloqueio = bloqueioTask(p, task);
  if (bloqueio) return { ok: false, reason: bloqueio };
  p.missoes.tasksAtivas[id] = 0;
  return { ok: true };
}
