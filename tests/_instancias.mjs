// Hunts instanciadas (10/12/2026): os mobs de uma hunt só nascem na cópia de quem entra nela. Para conferir o que
// nasce em cada hunt sem um jogador, os testes abrem a cópia de todas as hunts para um dono fictício (ou para `jogador`).
export function abrirHunts(game, jogador = { id: 'molde' }) {
  for (const area of game.moldesHunt.keys()) game.garantirInstancia(jogador, area);
  return game;
}
