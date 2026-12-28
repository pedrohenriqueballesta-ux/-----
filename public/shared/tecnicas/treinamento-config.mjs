export const TREINAMENTO = Object.freeze({
  marcos: Object.freeze([
    Object.freeze({ abates: 1000, pontos: 1 }),
    Object.freeze({ abates: 5000, pontos: 1 }),
    Object.freeze({ abates: 10000, pontos: 2 }),
  ]),
  custo: 1,
  limite: 5,
  porRank: Object.freeze({ dano: .02, cura: .02, ki: -.02, recarga: -.02, absorcao: .02, duracao: .02 }),
  // Treino de atributos do personagem (aprovado em 15/12/2026; valores PROVISÓRIOS de equilíbrio). Mesmos pontos,
  // custo e limite das técnicas. Frações valem sobre o atributo da vocação; a velocidade soma unidades e vale só a pé
  // (montarias mantêm velocidade fixa). A capacidade soma ao percentual do extensor, sem multiplicar por ele.
  atributos: Object.freeze({ vida: .02, kiMaximo: .02, defesa: .02, capacidade: .02, velocidade: 5 }),
});

export const UNIDADE_ATRIBUTO = Object.freeze({ vida: '%', kiMaximo: '%', defesa: '%', capacidade: '%', velocidade: 'un' });
export const chaveAtributo = id => 'atributo:' + id;

// Bônus total de cada atributo para os ranks salvos; sem ranks, tudo zero (atributos iguais aos de antes).
export function bonusAtributosTreino(treinamento) {
  const ranks = treinamento?.ranks ?? {};
  return Object.fromEntries(Object.entries(TREINAMENTO.atributos)
    .map(([id, porRank]) => [id, (ranks[chaveAtributo(id)] ?? 0) * porRank]));
}

export function fatorTreinamento(p, tecnica, melhoria) {
  const rank = p.treinamento?.ranks['skill:' + tecnica + ':' + melhoria] ?? 0;
  const fator = 1 + rank * (TREINAMENTO.porRank[melhoria] ?? 0);
  // Equipamento que fortalece a Cura de Vida (Botas de Goku, 28/12/2026): soma com o treino dela, como mais ranks.
  if (tecnica === 'heal' && melhoria === 'cura') return fator + (p.stats?.curaVida ?? 0);
  // Equipamento que reduz a recarga (Luvas do Super C17, 1%): vale para todas as técnicas, menos o golpe básico.
  return melhoria === 'recarga' && tecnica !== 'basic' ? fator * (1 - (p.stats?.reducaoRecarga ?? 0)) : fator;
}

export function custoTreinado(p, tecnica, custo) {
  return custo * fatorTreinamento(p, tecnica, 'ki');
}

export function fatorFormaTreinada(p, forma) {
  return 1 + (p.treinamento?.ranks['form:' + forma + ':duracao'] ?? 0) * TREINAMENTO.porRank.duracao;
}
