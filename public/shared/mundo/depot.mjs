// Depot (30/12/2026): área murada ao ar livre em frente à Loja do Karin, na Terra, onde cada jogador abre o próprio
// depósito num posto (bancada com baú e divisória dos lados). Um jogador por posto, sem limite de tempo. Ocupa dois
// quarteirões e a rua entre eles; os portões mantêm a passagem para a ponte. Só geometria e regras de lugar: servidor e
// cliente usam as mesmas. Coordenadas da Terra; medidas PROVISÓRIAS (pelo menos 50 postos e um por jogador: decisão).
export const AREA_DEPOT = Object.freeze({ nome: 'Depot', cor: '#4aa8ff', x0: 2735, x1: 4865, y0: 2335, y1: 3130 });
export const POSTO = Object.freeze({ meia: 43, topo: 4, fundo: 62, bancada: 45 });
// Corredor no meio e um em cada ponta, junto ao muro.
const PASSO = 96, POR_GRUPO = 9, EIXO = 3800, FILEIRAS = [2530, 2720, 2910], GRUPOS = [2904, 3928];
// `x`, `y`: meio da base da bancada. O jogador fica logo abaixo dela, de frente para o baú.
export const POSTOS_DEPOT = Object.freeze(FILEIRAS.flatMap(y => GRUPOS.flatMap(x0 => Array.from({ length: POR_GRUPO }, (_, i) => ({ x: x0 + i * PASSO, y }))))
  .map((p, n) => Object.freeze({ n, ...p })));

// Portões (centro): norte em frente ao Karin e na linha da rua; sul na saída para a ponte.
const VAO = 90, MURO_NORTE = 2405, MURO_ALTO = 85, LADO = 34;
export const PORTOES_DEPOT = Object.freeze([[4400, MURO_NORTE], [EIXO, MURO_NORTE], [EIXO, AREA_DEPOT.y1]].map(([x, y]) => Object.freeze({ x, y, meia: VAO })));
const peca = (arte, x, y, w, h, bloqueio, imagem = '/assets/depot/' + arte + '.png') => Object.freeze({ id: 'depot-' + arte + '@' + x + ',' + y,
  arte: 'depot-' + arte, tipo: 'depot', solido: true, imagem, x, y, w, h, bloqueio: Object.freeze(bloqueio) });
function muro(y) {
  const pecas = [], vaos = PORTOES_DEPOT.filter(p => p.y === y).sort((a, b) => a.x - b.x);
  let x = AREA_DEPOT.x0;
  for (const fim of [...vaos.map(p => p.x - VAO), AREA_DEPOT.x1]) {
    const n = Math.max(1, Math.round((fim - x) / 330)), w = (fim - x) / n;
    for (let i = 0; i < n; i++) pecas.push(peca('parede', x + (i + .5) * w, y, w, MURO_ALTO, { x0: x + i * w - 1, x1: x + (i + 1) * w + 1, y0: y - 28, y1: y + 4 }));
    x = fim + VAO * 2;
  }
  return pecas;
}
const { x0, x1, y1 } = AREA_DEPOT;
// Tudo o que é desenhado e bloqueia. Entra nos objetos da cidade (terra-cidade.mjs), na mesma ordem de profundidade.
export const OBJETOS_DEPOT = Object.freeze([
  ...muro(MURO_NORTE), ...muro(y1),
  // Muros dos lados: vistos de cima, desenhados junto com o piso (sem imagem aqui).
  ...[x0, x1 - LADO].map(x => peca('lado', x + LADO / 2, y1 - 1, LADO, 1, { x0: x, x1: x + LADO, y0: MURO_NORTE - 28, y1 }, null)),
  ...POSTOS_DEPOT.map(p => peca('posto', p.x, p.y + 4, 89, 76, { x0: p.x - PASSO / 2, x1: p.x + PASSO / 2, y0: p.y - POSTO.bancada, y1: p.y + POSTO.topo })),
  ...FILEIRAS.flatMap(y => GRUPOS.flatMap(g => Array.from({ length: POR_GRUPO + 1 }, (_, i) => { const x = g + (i - .5) * PASSO;
    return peca('divisoria', x, y + POSTO.fundo, 22, 93, { x0: x - 5, x1: x + 5, y0: y - POSTO.bancada, y1: y + POSTO.fundo }); }))),
  // Correio é só enfeite por enquanto (decisão de 30/12/2026).
  peca('correio', 4100, 2432, 54, 90, { x0: 4076, x1: 4124, y0: 2412, y1: 2436 }),
  ...[2830, 4770].map(x => peca('vaso', x, 2436, 70, 66, { x0: x - 24, x1: x + 24, y0: 2414, y1: 2440 }, '/assets/terra/deco/vaso.png'))
]);
export const LADOS_DEPOT = Object.freeze([x0, x1 - LADO].map(x => Object.freeze({ x, y: MURO_NORTE - 60, w: LADO, h: y1 - MURO_NORTE + 40 })));

export const noDepot = (x, y, folga = 0) => x >= x0 - folga && x <= x1 + folga && y >= AREA_DEPOT.y0 - folga && y <= y1 + folga;
// Posto onde o ponto está (0 em diante), ou null no corredor.
export function postoEm(x, y) {
  if (!noDepot(x, y)) return null;
  const p = POSTOS_DEPOT.find(p => Math.abs(x - p.x) <= POSTO.meia && y >= p.y + POSTO.topo && y <= p.y + POSTO.fundo);
  return p ? p.n : null;
}
// Posto desenhado sob o ponto (a bancada e o baú também contam): serve para clicar nele.
export const postoDesenhadoEm = (x, y) => POSTOS_DEPOT.find(p => Math.abs(x - p.x) <= POSTO.meia && y >= p.y - 75 && y <= p.y + POSTO.fundo) ?? null;
export const lugarNoPosto = p => ({ x: p.x, y: p.y + 32 });
export const corredorDoPosto = n => ({ x: POSTOS_DEPOT[n].x, y: POSTOS_DEPOT[n].y + POSTO.fundo + 34 });
// Um jogador não entra no posto onde já há outro (`ocupados`: números dos postos dos outros). Vale no servidor e na
// predição do cliente; quem já está nele pode se mexer e sair.
export const bloqueioDePosto = ocupados => ocupados.size ? (x, y) => { const n = postoEm(x, y); return n !== null && ocupados.has(n); } : null;
