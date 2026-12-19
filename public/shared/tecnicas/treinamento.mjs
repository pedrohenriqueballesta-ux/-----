import { areaPorId, naZonaSegura } from '../nucleo/config.mjs';
import { nivelDaTecnica, tecnicasDoPerfil } from './barra-tecnicas.mjs';
import { GRANADAS_PICCOLO } from './granadas-piccolo.mjs';
import { TIPOS_CHEFE } from '../sistemas/recompensas-mobs.mjs';
import { TREINAMENTO, UNIDADE_ATRIBUTO, chaveAtributo } from './treinamento-config.mjs';
import { bonusDoExtensor, recalcularAtributos, reterCapacidadeDoExtensor, statsFor } from '../nucleo/characters.mjs';

const ataque = Object.freeze(['dano', 'ki', 'recarga']);
const cura = Object.freeze(['cura', 'ki', 'recarga']);
const tecnicasComuns = new Set(['skill:heal', 'skill:ki', 'skill:basic']);
const melhorias = Object.freeze({
  ...Object.fromEntries([
    'ki', 'kame', 'galick', 'bigBangAttack', 'finalFlash', 'genki', 'ryuken',
    'superKamehameha', 'purificador', 'bigBangKame', 'makankosappo', 'mysticAttack',
    'chocolateBeam', 'supernova', 'angryExplosion', ...Object.keys(GRANADAS_PICCOLO),
  ].map(id => ['skill:' + id, ataque])),
  'skill:heal': cura,
  'skill:basic': Object.freeze(['dano', 'recarga']),
  'skill:regeneracaoNamekuseijin': cura,
  'skill:barrier': Object.freeze(['absorcao', 'duracao']),
  'skill:cloneSummoning': Object.freeze([...ataque, 'duracao']),
  'form:gogeta': Object.freeze(['duracao']),
});

// Atributos do personagem treinados com os mesmos pontos; não dependem de nível nem de vocação.
export const ID_ATRIBUTOS = 'atributos';
export const ATRIBUTOS_TREINO = Object.freeze(Object.keys(TREINAMENTO.atributos));
const chavesAtributos = ATRIBUTOS_TREINO.map(chaveAtributo);
// Atributo de stats que cada melhoria altera, para mostrar o valor real calculado pelo servidor.
const STAT_DO_ATRIBUTO = Object.freeze({ vida:'hp', kiMaximo:'ki', defesa:'defense', capacidade:'capacity', velocidade:'mobility' });

export function restaurarTreinamento(salvo) {
  const ranks = {};
  for (const [tecnica, opcoes] of Object.entries(melhorias)) {
    for (const melhoria of opcoes) {
      const chave = tecnica + ':' + melhoria;
      const rank = salvo?.ranks?.[chave];
      if (Number.isSafeInteger(rank) && rank > 0 && rank <= TREINAMENTO.limite) ranks[chave] = rank;
    }
  }
  for (const chave of chavesAtributos) {
    const rank = salvo?.ranks?.[chave];
    if (Number.isSafeInteger(rank) && rank > 0 && rank <= TREINAMENTO.limite) ranks[chave] = rank;
  }
  return { ranks, versao: Number.isSafeInteger(salvo?.versao) && salvo.versao >= 0 ? salvo.versao : 0 };
}

export function progressoPorEspecie(abates) {
  const especies = new Map();
  for (const [id, quantidade] of Object.entries(abates)) {
    const tipo = id.slice(id.indexOf(':') + 1);
    especies.set(tipo, Math.min(Number.MAX_SAFE_INTEGER, (especies.get(tipo) ?? 0) + quantidade));
  }
  return especies;
}

export function marcosDaEspecie(abates) {
  let pontos = 0;
  for (const marco of TREINAMENTO.marcos) {
    if (abates < marco.abates) return { abates, pontos, proximo: marco.abates, recompensa: marco.pontos };
    pontos += marco.pontos;
  }
  return { abates, pontos, proximo: null, recompensa: 0 };
}
export function restaurarCreditoTreinoChefes(valor, abates) {
  if (Number.isSafeInteger(valor) && valor >= 0) return valor;
  return [...progressoPorEspecie(abates)].reduce((total, [tipo, qtd]) =>
    total + (TIPOS_CHEFE.has(tipo) ? marcosDaEspecie(qtd).pontos : 0), 0);
}

function saldo(p, especies) {
  let ganhos = (p.creditoTreinoChefes ?? 0) + (p.creditoTreinoDaily ?? 0);
  for (const [tipo, abates] of especies) if (!TIPOS_CHEFE.has(tipo)) ganhos += marcosDaEspecie(abates).pontos;
  const investidos = Object.values(p.treinamento.ranks).reduce((total, rank) => total + rank * TREINAMENTO.custo, 0);
  return { ganhos, investidos, disponiveis: Math.max(0, ganhos - investidos) };
}

export const podeRedistribuir = p => Boolean(p.connected && p.hp > 0 && !p.observacaoCriador &&
  (areaPorId(p.area)?.segura || naZonaSegura(p)));

export function catalogoTreinamento(p) {
  const nivel = p.treinamentoNivel ?? p.levelReal ?? p.level;
  return tecnicasDoPerfil(p.vocacao).filter(t => Object.hasOwn(melhorias, t.id)).map(t => {
    const nivelMinimo = nivelDaTecnica(t, p.vocacao);
    return { ...t, nivelMinimo, liberada: nivel >= nivelMinimo, comum: tecnicasComuns.has(t.id) };
  });
}

// Valor do atributo (sem forma, montaria, God Mode ou peso retido) com um rank hipotético, para a prévia da HUD.
function valorAtributo(p, id, rank) {
  const ranks = { ...p.treinamento.ranks, [chaveAtributo(id)]: rank };
  const extensor = id === 'capacidade' ? bonusDoExtensor(p) : 0;
  return statsFor(p.level, p.vocacao, p.equipamentos, extensor, { ranks }, p.proficiencia)[STAT_DO_ATRIBUTO[id]];
}

export function atributosTreinamento(p) {
  return ATRIBUTOS_TREINO.map(id => {
    const rank = p.treinamento.ranks[chaveAtributo(id)] ?? 0;
    return { id, rank, porRank: TREINAMENTO.atributos[id], unidade: UNIDADE_ATRIBUTO[id],
      valor: valorAtributo(p, id, rank), proximo: rank < TREINAMENTO.limite ? valorAtributo(p, id, rank + 1) : null,
      maximo: valorAtributo(p, id, TREINAMENTO.limite) };
  });
}

export function estadoTreinamento(p, especies = progressoPorEspecie(p.bestiarioAbates)) {
  return {
    ...saldo(p, especies), versao: p.treinamento.versao, podeRedistribuir: podeRedistribuir(p),
    tecnicas: catalogoTreinamento(p).map(({ id, nome, imagem, icone, comum, nivelMinimo, liberada }) => ({
      id, nome, imagem, icone, comum, nivelMinimo, liberada,
      melhorias: melhorias[id].map(idMelhoria => ({ id: idMelhoria,
        rank: p.treinamento.ranks[id + ':' + idMelhoria] ?? 0, porRank: TREINAMENTO.porRank[idMelhoria] })) })),
    atributos: atributosTreinamento(p),
    limite: TREINAMENTO.limite, custo: TREINAMENTO.custo,
  };
}

export function alterarTreinamento(p, dados) {
  const estado = () => estadoTreinamento(p);
  const falha = erro => ({ ok: false, erro, treinamento: estado() });
  if (!p.connected || p.hp <= 0 || p.observacaoCriador) return falha('treinoIndisponivel');
  const { operacao, tecnica, melhoria, rank, versao } = dados;
  if (versao !== p.treinamento.versao) return falha('treinoDesatualizado');
  if (operacao === 'resetar' || operacao === 'resetarTecnica') {
    if (!podeRedistribuir(p)) return falha('treinoZonaSegura');
    let chaves = Object.keys(p.treinamento.ranks);
    if (operacao === 'resetarTecnica') {
      if (tecnica === ID_ATRIBUTOS) chaves = chavesAtributos;
      else if (!catalogoTreinamento(p).some(t => t.id === tecnica)) return falha('treinoMelhoriaInvalida');
      else chaves = melhorias[tecnica].map(id => tecnica + ':' + id);
      chaves = chaves.filter(chave => Object.hasOwn(p.treinamento.ranks, chave));
    }
    if (!chaves.length) return falha('treinoSemRanks');
    // Como ao tirar o extensor: o limite de peso atual fica retido e cai conforme a mochila é esvaziada.
    if (chaves.includes(chaveAtributo('capacidade'))) reterCapacidadeDoExtensor(p);
    for (const chave of chaves) delete p.treinamento.ranks[chave];
  } else if (operacao === 'comprar' && tecnica === ID_ATRIBUTOS) {
    if (!ATRIBUTOS_TREINO.includes(melhoria)) return falha('treinoMelhoriaInvalida');
    const chave = chaveAtributo(melhoria), atual = p.treinamento.ranks[chave] ?? 0;
    if (rank !== atual) return falha('treinoDesatualizado');
    if (atual >= TREINAMENTO.limite) return falha('treinoRankMaximo');
    if (saldo(p, progressoPorEspecie(p.bestiarioAbates)).disponiveis < TREINAMENTO.custo) return falha('treinoSemSaldo');
    p.treinamento.ranks[chave] = atual + 1;
  } else if (operacao === 'comprar') {
    if (!catalogoTreinamento(p).some(t => t.id === tecnica && t.liberada)) return falha('treinoBloqueado');
    if (!melhorias[tecnica].includes(melhoria)) return falha('treinoMelhoriaInvalida');
    const chave = tecnica + ':' + melhoria, atual = p.treinamento.ranks[chave] ?? 0;
    if (rank !== atual) return falha('treinoDesatualizado');
    if (atual >= TREINAMENTO.limite) return falha('treinoRankMaximo');
    if (saldo(p, progressoPorEspecie(p.bestiarioAbates)).disponiveis < TREINAMENTO.custo) return falha('treinoSemSaldo');
    p.treinamento.ranks[chave] = atual + 1;
  } else return falha('treinoMelhoriaInvalida');
  p.treinamento.versao++;
  recalcularAtributos(p);
  return { ok: true, treinamento: estado() };
}
