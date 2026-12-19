// Kamehameha do Cell Perfeito. Pedro, 18/12/2026: usa a arte do Galick Gun do Vegeta (carga, raio e impacto), já que
// as duas técnicas são parecidas; a folha do Kamehameha do Goku "quebrava" no Cell. Continua se chamando Kamehameha.
// O servidor não muda: o golpe é TARGET (persegue e acerta) e chega ao alvo em CELL_PERFEITO.kameTempoVoo.
import { GALICK } from '../../shared/tecnicas/galick-gun.mjs';
// Altura do Cell Perfeito no jogo (LUTADORES.cellPerfeito.altura; o teste confere que é a mesma).
// Fica aqui como número para este módulo não carregar a arte dos lutadores.
export const ALTURA_CELL = 92;
// Maior versão da folha do Galick: o Cell Perfeito é chefe de fim de saga.
export const KAME_CELL = Object.freeze({ versao: 5 });

const norm = (x, y) => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
// Onde fica a energia nas mãos do Cell na folha da pose do Kamehameha, em unidades a partir dos pés (x para a direita,
// y para baixo na tela), medido na prévia /kamehameha-cell.html?corpo=1. Ordem: Leste, Sudeste, Sul, Sudoeste, Oeste,
// Noroeste, Norte, Nordeste. O raio nasce exatamente ali em cada direção.
export const MAOS_CELL = Object.freeze([[38, -52], [27, -44], [2, -39], [-28, -44], [-40, -52], [-38, -62], [21, -66], [36, -62]]);
export const indiceDirecao = d => ((Math.round(Math.atan2(d.y, d.x) / (Math.PI / 4)) % 8) + 8) % 8;
// Devolve o ponto no chão sob as mãos: desenharGalick sobe GALICK.alturaMao a partir dele.
export function maoDoCell(pes, direcao) {
  const [x, y] = MAOS_CELL[indiceDirecao(direcao)];
  return { x: pes.x + x, y: pes.y + y + GALICK.alturaMao };
}

// Carga no aviso: os 4 quadros de carga do Galick nas mãos, segurando o último até soltar.
export function efeitoCargaCell(pes, telegraph) {
  const direction = norm(telegraph.dx, telegraph.dy), mao = maoDoCell(pes, direction);
  return { ...mao, direction, versao: KAME_CELL.versao, carga: true, started: telegraph.started };
}

// O projétil some do servidor ao acertar, mas o raio e o impacto ainda se desfazem: o cliente guarda o raio desde o
// disparo até o último quadro.
const feixes = new Map();
export function registrarFeixeCell(projetil) {
  if (feixes.has(projetil.id) || !projetil.emissor) return;
  feixes.set(projetil.id, { id: projetil.id, owner: projetil.owner, alvoId: projetil.alvoId, emissor: projetil.emissor,
    solto: projetil.started, chegaEm: projetil.chegaEm, ultimoAlvo: null });
}
// Fica até o raio se desfazer e o impacto do Galick terminar (os mesmos tempos do Vegeta).
export const fimDoFeixeCell = f => f.chegaEm + Math.max(GALICK.sustentacaoContato + GALICK.dissipacao,
  GALICK.impactoQuadros * GALICK.impactoQuadro);
export function feixesCell(tempo) {
  for (const [id, f] of feixes) if (tempo > fimDoFeixeCell(f) + .05 || tempo < f.solto - 5) feixes.delete(id);
  return [...feixes.values()];
}
export function limparFeixesCell() { feixes.clear(); }

// Raio das mãos do Cell até o alvo, como o Galick do Vegeta com alvo: cresce durante o voo, segura no contato e se
// desfaz; o impacto (explosão e fumaça) fica no corpo do alvo. Devolve o efeito, a mão e os pés do alvo para
// desenharGalick / desenharImpactoGalick.
export function efeitoFeixeCell(f, posAlvo, tempo) {
  if (posAlvo) f.ultimoAlvo = { x: posAlvo.x, y: posAlvo.y };
  const pesAlvo = f.ultimoAlvo; if (!pesAlvo) return null;
  // A direção geral escolhe a mão (8 direções da folha); o raio mira da própria mão até o alvo.
  const mao = maoDoCell(f.emissor, norm(pesAlvo.x - f.emissor.x, pesAlvo.y - f.emissor.y));
  const distancia = Math.hypot(pesAlvo.x - mao.x, pesAlvo.y - mao.y);
  const efeito = { x: mao.x, y: mao.y, direction: norm(pesAlvo.x - mao.x, pesAlvo.y - mao.y), versao: KAME_CELL.versao,
    started: f.solto, tempoVoo: Math.max(.01, f.chegaEm - f.solto), distanciaContato: distancia, distancia };
  if (tempo >= f.chegaEm) efeito.impacto = { started: f.chegaEm, pesAlvo: { ...pesAlvo } };
  return { efeito, mao, pesAlvo };
}
