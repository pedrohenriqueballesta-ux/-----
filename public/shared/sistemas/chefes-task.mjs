// Encontros pessoais liberados pela conclusão de task.
// `repetivel` (pedido de 22/12/2026): a task volta a ficar disponível depois do resgate e o chefe nasce de novo a cada
// vez que a meta é batida (um encontro por conclusão, guardado em missoes.chefesTaskEncontros). Sem `repetivel`: um
// encontro só, na primeira conclusão (missoes.chefesTaskVencidos).
export const CHEFES_TASK = Object.freeze([
  { type: 'yamchaBoss', area: 'terra-montanhas', distancia: 240, repetivel: true },
  { type: 'boss', area: 'dificil', raro: true, repetivel: true },
  { type: 'neva', area: 'norte', raro: true, repetivel: true }   // repetível desde 28/12/2026
]);
