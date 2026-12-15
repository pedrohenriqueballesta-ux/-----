import { areaPorId } from '../nucleo/config.mjs';
import { mobStats } from '../nucleo/enemies.mjs';
import { AREA_ILHA, ilhaLiberada } from './saga-cell.mjs';
import { TAOS_POR_CYBORG } from './chefes-floresta.mjs';
import { CHEFES_TASK } from './chefes-task.mjs';

const objetivos = [
  ['terra-montanhas', 'estegossauro', 300, { zeni: 505, chefe: 'yamchaBoss' }],
  ['inicial', 'inseto', 1000, { zeni: 818, itens: { 'botas-brancas': 1 } }],
  ['terra-descampado', 'roboMai', 1000, { zeni: 1225, itens: { 'bastao-magico': 1 } }],
  ['vegeta-planicies', 'hatchiyack', 1000, { zeni: 1756, itens: { 'luvas-hatchiyack': 1 } }],
  ['media', 'guerreiro', 1200, { zeni: 3045, niveisXp: .5 }],
  ['terra-deserto', 'cellJr', 1200, { zeni: 4800, itens: { 'armadura-bardock': 1 } }],
  ['vegeta-canions', 'dodoria', 2000, { zeni: 5650, xp: 10075, itens: { 'calca-vegeta': 1 } }],
  ['terra-ilha', 'androide18Pos', 2000, { zeni: 20860, niveisXp: 1 }],
  ['dificil', 'porunga', 2000, { zeni: 50000, niveisXp: 1, chefe: 'boss' }],
  ['vegeta-floresta', 'nappa', 2500, { zeni: 140800, xp: 63240 }],
  ['terra-floresta', 'taoPaiPai', TAOS_POR_CYBORG, { zeni: 50630, xp: 63320, chefe: 'taoCyborg' }],
  ['vegeta-lava', 'oozaru', 3000, { zeni: 70150, xp: 123900, itens: { 'gi-goku': 1 } }],
  ['norte', 'nail', 3050, { zeni: 100248, xp: 173708, chefe: 'neva' }],
  ['vegeta-cratera', 'broly', 5000, { zeni: 150000, xp: 382950 }]
];

let catalogo, porArea;
export function tasksHunt() {
  if (catalogo) return catalogo;
  catalogo = Object.freeze(objetivos.map(([area, tipo, meta, recompensa]) => {
    const zona = areaPorId(area);
    const mob = mobStats(tipo, area);
    return Object.freeze({
      id: 'task-' + area, categoria: 'task', area, tipo, meta, nivel: zona.nivel[0], nome: zona.name,
      descricao: 'Derrote ' + meta + ' inimigos do tipo ' + mob.name + ' nesta hunt.',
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
  if (mob.teste || p.godmode || mob.dono !== p.id) return;
  if (chefesTaskPendentes(p).some(c => c.type === mob.type && c.area === mob.area)) {
    p.missoes.chefesTaskVencidos.push(mob.type);
  }
}

export function registrarAbateTask(p, mob) {
  if (p.godmode) return;
  tasksHunt();
  const task = porArea.get(mob.area);
  if (task?.tipo !== mob.type) return;
  const contagens = p.missoes.tasksAtivas;
  if (Object.hasOwn(contagens, task.id) && contagens[task.id] < task.meta) contagens[task.id]++;
}

function bloqueioTask(p, task) {
  if ((p.levelReal ?? p.level) < task.nivel) return 'Disponível a partir do nível ' + task.nivel + '.';
  if (task.area === AREA_ILHA && !ilhaLiberada(p)) return 'Libere a Ilha da Arena na Saga do Cell.';
  return null;
}

export function listarTasks(p) {
  const { tasksAtivas, resgatadas, acompanhada } = p.missoes;
  return tasksHunt().map(task => {
    const resgatada = resgatadas.includes(task.id);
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
  if (p.godmode) return { ok: false, reason: 'Desative o God Mode para aceitar tasks.' };
  if (p.missoes.resgatadas.includes(id) || Object.hasOwn(p.missoes.tasksAtivas, id))
    return { ok: false, reason: 'Você já aceitou esta task.' };
  const bloqueio = bloqueioTask(p, task);
  if (bloqueio) return { ok: false, reason: bloqueio };
  p.missoes.tasksAtivas[id] = 0;
  return { ok: true };
}
