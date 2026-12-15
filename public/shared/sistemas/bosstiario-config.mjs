const marcosPadrao = Object.freeze([
  { abates: 1, pontos: 2 }, { abates: 5, pontos: 2 }, { abates: 15, pontos: 3 }, { abates: 30, pontos: 3 }
]);
const marcoEncontroUnico = Object.freeze([{ abates: 1, pontos: 2 }]);

export const BOSSTIARIO = Object.freeze({
  marcosPadrao,
  marcosPorBoss: Object.freeze(Object.fromEntries([
    'terra-montanhas:yamchaBoss', 'dificil:boss', 'norte:neva', 'terra-deserto:cellSemiperfeito',
    'terra-ilha:cellSemiperfeito', 'terra-deserto:cellPerfeito', 'terra-neve:c17Infernal'
  ].map(id => [id, marcoEncontroUnico]))),
  melhorias: Object.freeze({
    drop: { nome: 'Chance de drop', custo: 3, porNivel: 2, limite: 5 },
    xp: { nome: 'XP de combate', custo: 3, porNivel: 2, limite: 5 },
    protecao: { nome: 'Proteção de XP', custo: 3, porNivel: 3, limite: 5 },
    spawn: { nome: 'Spawn de boss', custo: 3, porNivel: 2, limite: 5 }
  })
});
