export const TREINAMENTO = Object.freeze({
  marcos: Object.freeze([
    Object.freeze({ abates: 1000, pontos: 1 }),
    Object.freeze({ abates: 5000, pontos: 1 }),
    Object.freeze({ abates: 10000, pontos: 2 }),
  ]),
  custo: 1,
  limite: 5,
  porRank: Object.freeze({ dano: .02, cura: .02, ki: -.02, recarga: -.02, absorcao: .02, duracao: .02 }),
});

export function fatorTreinamento(p, tecnica, melhoria) {
  const rank = p.treinamento?.ranks['skill:' + tecnica + ':' + melhoria] ?? 0;
  return 1 + rank * (TREINAMENTO.porRank[melhoria] ?? 0);
}

export function custoTreinado(p, tecnica, custo) {
  return custo * fatorTreinamento(p, tecnica, 'ki');
}

export function fatorFormaTreinada(p, forma) {
  return 1 + (p.treinamento?.ranks['form:' + forma + ':duracao'] ?? 0) * TREINAMENTO.porRank.duracao;
}
