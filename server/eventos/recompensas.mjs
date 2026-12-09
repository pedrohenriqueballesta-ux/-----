import { inteiro } from './registro.mjs';

export function rankingDe(ocorrencia) {
  return Object.values(ocorrencia.participantes).filter(p => p.saiu==null && !p.simulado && !p.invalido)
    .sort((a,b) => b.pontos-a.pontos || a.entrada-b.entrada || a.personagem.localeCompare(b.personagem));
}

export function distribuirRecompensas(estado, d, o, agora, condecorar) {
  const ranking = rankingDe(o).filter(p => p.pontos >= d.contribuicaoMinima);
  ranking.forEach((p,i) => {
    p.colocacao = i+1;
    condecorar?.(p);
    const primeira = o.resultado === 'COMPLETED' && !estado.primeiras[d.id+':'+p.personagem];
    for (const regra of d.recompensas) {
      const atende = {
        participacao:true, faixa:p.pontos>=regra.min && p.pontos<=(regra.max ?? Infinity),
        ranking:p.colocacao<=regra.ate, objetivo:p.objetivos.includes(regra.objetivo),
        primeira, vitoria:o.resultado==='COMPLETED',
      }[regra.criterio];
      if (!atende) continue;
      const id = o.id+':'+p.personagem+':'+regra.id;
      estado.recompensas[id] ??= {
        id, ocorrencia:o.id, conta:p.conta, personagem:p.personagem, premios:structuredClone(regra.premios), criadaEm:agora, entregueEm:null,
      };
    }
    if (primeira) estado.primeiras[d.id+':'+p.personagem] = agora;
  });
}

export function movimentarFichas(estado, { conta, id, quantidade, motivo, agora }) {
  if (!inteiro(Math.abs(quantidade),1,Number.MAX_SAFE_INTEGER)) return false;
  const carteira = estado.carteiras[conta] ?? { saldo:0, movimentos:{} };
  const existente = carteira.movimentos[id];
  if (existente) return existente.quantidade===quantidade && existente.motivo===motivo;
  const saldo = carteira.saldo + quantidade;
  if (!inteiro(saldo,0)) return false;
  estado.carteiras[conta]=carteira;
  carteira.saldo = saldo;
  carteira.movimentos[id] = { id, quantidade, motivo, quando:agora };
  return true;
}
