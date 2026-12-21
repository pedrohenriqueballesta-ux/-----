// Regras do Prey (ver prey-config.mjs). O estado fica no personagem (`p.prey`) e é salvo com ele:
//   segundoSlot: true depois de liberado na Store (permanente);
//   slots[i].lista: as 3 criaturas sorteadas que esperam a escolha (vazia enquanto há prey ativa no slot);
//   slots[i].ativa: { tipo, bonus, estrelas, restante (s de caça), lock, autoBonus } ou null;
//   slots[i].proximoGratis: quando (ms, tempo real) a próxima lista do slot sai de graça; girosPagos: giros pagos desde então.
// Cada lista sorteia três espécies diferentes e pode incluir até um chefe.
import { areaPorId, naZonaSegura } from '../nucleo/config.mjs';
import { spawnPoints, mobStats, TIPOS_CHEFE } from '../nucleo/enemies.mjs';
import { CHEFES_PESSOAIS_BESTIARIO } from './progresso-bestiario.mjs';
import { PREY, TIPOS_BONUS_PREY, percentualPrey } from './prey-config.mjs';
import { novaPrey, novoSlotPrey } from './prey-estado.mjs';
export { novaPrey, restaurarPrey } from './prey-estado.mjs';

let especies = null;
// A mesma espécie em várias hunts vira uma entrada só, com todas as áreas.
export function especiesPrey() {
  if (especies) return especies;
  especies = new Map();
  for (const m of [...spawnPoints(() => 0.5), ...CHEFES_PESSOAIS_BESTIARIO]) {
    const area = areaPorId(m.area);
    if (!area || area.segura) continue;
    if (!especies.has(m.type)) {
      const s = mobStats(m.type, m.area);
      especies.set(m.type, { tipo: m.type, nome: s.name, nivel: s.level, chefe: Boolean(m.raro) || TIPOS_CHEFE.has(m.type), areas: new Set(), locais: [] });
    }
    const e = especies.get(m.type);
    if (!e.areas.has(m.area)) { e.areas.add(m.area); e.locais.push(area.name); }
  }
  return especies;
}

const aleatorioEntre = (random, a, b) => a + Math.floor(random() * (b - a + 1));
// `excluir`: espécies da seleção anterior e do outro slot.
export function sortearLista(random, excluir = []) {
  const fora = new Set(excluir), lista = [];
  let candidatos = [...especiesPrey().values()].filter(e => !fora.has(e.tipo));
  while (lista.length < PREY.tamanhoLista && candidatos.length) {
    const [escolhida] = candidatos.splice(Math.floor(random() * candidatos.length), 1);
    lista.push(escolhida.tipo);
    if (escolhida.chefe) candidatos = candidatos.filter(e => !e.chefe);
  }
  return lista;
}
// Bônus novo: tipo sorteado; estrelas entre as iniciais. Na troca com card, as estrelas nunca caem (como no Tibia) e o
// tipo é sempre outro (Pedro, 16/12/2026: gastar card e ficar no mesmo bônus não pode).
export function sortearBonus(random, estrelasAtuais = 0, bonusAtual = null) {
  const tipos = TIPOS_BONUS_PREY.filter(b => b !== bonusAtual);
  const bonus = tipos[Math.floor(random() * tipos.length)];
  const estrelas = estrelasAtuais ? Math.max(estrelasAtuais, aleatorioEntre(random, 1, PREY.estrelasMaximas))
    : aleatorioEntre(random, ...PREY.estrelasIniciais);
  return { bonus, estrelas };
}

export const slotsLiberados = p => p.prey?.segundoSlot ? PREY.slots : 1;
// Espécies ocupadas pelos outros slots liberados (prey ativa e lista): a mesma criatura não fica em dois slots.
function emOutrosSlots(p, indice) {
  const usados = new Set();
  p.prey.slots.slice(0, slotsLiberados(p)).forEach((s, i) => {
    if (i === indice) return;
    if (s.ativa) usados.add(s.ativa.tipo);
    for (const t of s.lista) usados.add(t);
  });
  return usados;
}

function proximaLista(p, indice, random) {
  const s = p.prey.slots[indice];
  const anteriores = s.lista.length ? s.lista : s.listaAnterior;
  return sortearLista(random, [...emOutrosSlots(p, indice), ...anteriores, s.ativa?.tipo]);
}

// Remove do estado espécies que não existem mais (ou repetidas entre slots) e garante uma lista em cada slot liberado
// sem prey ativa.
export function garantirPrey(p, random) {
  p.prey ??= novaPrey();
  const mapa = especiesPrey(), ativas = new Set();
  p.prey.slots.slice(0, slotsLiberados(p)).forEach(s => {
    if (s.ativa && (!mapa.has(s.ativa.tipo) || ativas.has(s.ativa.tipo))) s.ativa = null;
    if (s.ativa) ativas.add(s.ativa.tipo);
  });
  p.prey.slots.slice(0, slotsLiberados(p)).forEach((s, i) => {
    if (s.ativa) { s.lista = []; return; }
    const outros = emOutrosSlots(p, i);
    const listaValida = [...new Set(s.lista)].filter(t => mapa.has(t) && !outros.has(t));
    const quantidadeChefes = listaValida.filter(t => mapa.get(t).chefe).length;
    s.lista = listaValida.length === PREY.tamanhoLista && quantidadeChefes <= 1 ? listaValida : proximaLista(p, i, random);
  });
  return p.prey;
}

// Libera o 2º slot (compra na Store). Devolve false se já estava liberado.
export function liberarSegundoSlotPrey(p, random) {
  garantirPrey(p, random);
  if (p.prey.segundoSlot) return false;
  p.prey.segundoSlot = true;
  p.prey.slots[1] = novoSlotPrey();
  garantirPrey(p, random);
  return true;
}

export const cardsPrey = p => p.prey?.cards ?? 0;
function gastarCards(p, n) {
  if (cardsPrey(p) < n) return false;
  p.prey.cards -= n;
  return true;
}
// Mesma regra da loja (buy em game.mjs): no God Mode com Zeni infinito usa o saldo de teste e não toca no real;
// no God Mode sem Zeni infinito, cobra do saldo real.
const cobraDoReal = p => p.godmode && p.zeniReal != null && !p.godmodeOptions?.zeniInfinite;
// Saldo que paga o giro (é o que a aba Prey mostra no rodapé).
export const saldoZeniPrey = p => (cobraDoReal(p) ? p.zeniReal : p.zeni) ?? 0;
function debitarZeni(p, valor) {
  const real = cobraDoReal(p);
  if (saldoZeniPrey(p) < valor) return false;
  if (real) { p.zeniReal -= valor; p.zeni = p.zeniReal; }
  else p.zeni -= valor;
  return true;
}
// Preço do próximo giro pago do slot: base (nível × 10 Z) dobrado a cada giro pago desde o último giro grátis.
export const custoListaPrey = (p, slot = 0) => Math.max(1, (p.levelReal ?? p.level) * PREY.zeniPorNivel)
  * 2 ** Math.min(p.prey?.slots?.[slot]?.girosPagos ?? 0, PREY.maxDobras);
const novaAtiva = (tipo, random) => ({ tipo, ...sortearBonus(random), restante: PREY.duracao, lock: false, autoBonus: false });
function ativarPrey(prey, tipo, random) {
  if (prey.lista.length) prey.listaAnterior = prey.lista;
  prey.lista = [];
  prey.ativa = novaAtiva(tipo, random);
}
const falha = reason => ({ ok: false, reason });

// Ações da aba Prey. Tudo é validado aqui; o cliente só manda a operação, o slot e o índice/tipo.
export function acaoPrey(p, dados, { random, agora }) {
  garantirPrey(p, random);
  const indice = dados?.slot ?? 0, op = dados?.operacao;
  // Acompanhar na tela vale para a prey toda (os dois slots), não para um slot.
  if (op === 'acompanhar') { p.prey.acompanhar = dados.ligado === true; return { ok: true }; }
  if (!Number.isInteger(indice) || indice < 0 || indice >= PREY.slots) return falha('Slot inválido.');
  if (indice >= slotsLiberados(p)) return falha('Libere o 2º slot de Prey na Store.');
  const prey = p.prey.slots[indice];
  const r = executarAcao(p, prey, indice, op, dados, random, agora);
  if (r.ok) garantirPrey(p, random);
  return r;
}
function executarAcao(p, prey, indice, op, dados, random, agora) {
  if (op === 'escolher') {
    const tipo = prey.lista[dados.indice];
    if (prey.ativa) return falha('Você já tem uma prey ativa neste slot.');
    if (!Number.isInteger(dados.indice) || !tipo) return falha('Criatura inválida.');
    ativarPrey(prey, tipo, random);
    return { ok: true };
  }
  if (op === 'trocarBonus') {
    if (!prey.ativa) return falha('Escolha uma prey antes.');
    if (!gastarCards(p, PREY.cards.bonus)) return falha('Precisa de ' + PREY.cards.bonus + ' Prey Card.');
    // Trocar o bônus recomeça as 2 h (Pedro, 16/12/2026), como no Tibia.
    Object.assign(prey.ativa, sortearBonus(random, prey.ativa.estrelas, prey.ativa.bonus), { restante: PREY.duracao });
    return { ok: true };
  }
  if (op === 'escolherDireto') {
    if (!especiesPrey().has(dados.tipo)) return falha('Criatura inválida.');
    if (prey.ativa?.tipo === dados.tipo) return falha('Essa já é a sua prey.');
    if (p.prey.slots.slice(0, slotsLiberados(p)).some((s, i) => i !== indice && s.ativa?.tipo === dados.tipo))
      return falha('Essa criatura já está no outro slot.');
    if (!gastarCards(p, PREY.cards.escolher)) return falha('Precisa de ' + PREY.cards.escolher + ' Prey Cards.');
    ativarPrey(prey, dados.tipo, random);
    return { ok: true };
  }
  if (op === 'novaLista') {
    // Como no Tibia, a lista nova descarta a prey ativa do slot.
    const lista = proximaLista(p, indice, random);
    if (lista.length < PREY.tamanhoLista) return falha('Não há três criaturas diferentes disponíveis para uma nova lista.');
    if (agora >= prey.proximoGratis) { prey.proximoGratis = agora + PREY.intervaloGratis; prey.girosPagos = 0; }
    else if (!debitarZeni(p, custoListaPrey(p, indice))) return falha('Zeni insuficiente para uma nova lista.');
    else prey.girosPagos = Math.min((prey.girosPagos ?? 0) + 1, PREY.maxDobras);
    prey.ativa = null; prey.lista = lista;
    return { ok: true };
  }
  // Caixas de renovação automática: só uma ligada por vez (ligar uma desliga a outra).
  if (op === 'lock' || op === 'autoBonus') {
    if (!prey.ativa) return falha('Escolha uma prey antes.');
    const ligado = dados.ligado === true;
    prey.ativa[op] = ligado;
    if (ligado) prey.ativa[op === 'lock' ? 'autoBonus' : 'lock'] = false;
    return { ok: true };
  }
  return falha('Operação inválida.');
}

// O tempo só desce caçando, como no Tibia (Pedro, 16/12/2026): online, vivo, fora da cidade e da zona segura, e tendo
// matado algum monstro (qualquer um, em qualquer hunt) nos últimos `janelaCaca` segundos. Vale para todos os slots
// ao mesmo tempo. Ao acabar, a caixa ligada renova gastando cards; sem caixa (ou sem cards), a prey termina e sai uma
// lista nova. Devolve os eventos de cada slot ({ slot, tipo, renovou | acabou, ... }).
export function passarTempoPrey(p, dt, random, tempo) {
  const eventos = [];
  if (!cacandoPrey(p, tempo)) return eventos;
  p.prey.slots.slice(0, slotsLiberados(p)).forEach((prey, slot) => {
    const ativa = prey.ativa;
    if (!ativa) return;
    ativa.restante -= dt;
    if (ativa.restante > 0) return;
    if (ativa.lock && gastarCards(p, PREY.cards.lock)) { ativa.restante += PREY.duracao; eventos.push({ slot, renovou: true, tipo: ativa.tipo }); return; }
    if (ativa.autoBonus && gastarCards(p, PREY.cards.autoBonus)) {
      Object.assign(ativa, sortearBonus(random, ativa.estrelas, ativa.bonus)); ativa.restante += PREY.duracao;
      eventos.push({ slot, renovou: true, bonusNovo: true, tipo: ativa.tipo }); return;
    }
    prey.lista = proximaLista(p, slot, random);
    prey.ativa = null;
    eventos.push({ slot, acabou: true, tipo: ativa.tipo, semCards: ativa.lock || ativa.autoBonus });
  });
  return eventos;
}
const temPreyAtiva = p => Boolean(p.prey?.slots?.slice(0, slotsLiberados(p)).some(s => s.ativa));
export const cacandoPrey = (p, tempo) => temPreyAtiva(p) && Boolean(p.connected && p.hp > 0 && p.area && !areaPorId(p.area)?.segura
  && !naZonaSegura(p) && tempo - (p.ultimoAbate ?? -Infinity) <= PREY.janelaCaca);

// Percentual do bônus das preys contra esta espécie (0 se nenhuma prey ativa for dela ou se o bônus for de outro tipo).
// A mesma espécie não fica em dois slots, então no máximo uma prey conta.
export function bonusPrey(p, tipo, bonus) {
  if (!p?.prey?.slots || !especiesPrey().has(tipo)) return 0;
  let total = 0;
  for (const s of p.prey.slots.slice(0, slotsLiberados(p))) {
    const a = s.ativa;
    if (a && a.tipo === tipo && a.bonus === bonus && a.restante > 0) total += percentualPrey(a.bonus, a.estrelas);
  }
  return total;
}

const resumoEspecie = tipo => { const e = especiesPrey().get(tipo); return e && { tipo, nome: e.nome, nivel: e.nivel, chefe: e.chefe, locais: e.locais }; };
export function estadoPrey(p, agora, tempo) {
  const prey = p.prey ?? novaPrey(), liberados = slotsLiberados(p), cacando = cacandoPrey(p, tempo);
  return {
    cards: cardsPrey(p), zeni: saldoZeniPrey(p), custos: PREY.cards, precoSlot: PREY.precoSlot, segundoSlot: prey.segundoSlot === true,
    acompanhar: prey.acompanhar === true,
    slots: prey.slots.map((s, i) => {
      if (i >= liberados) return { bloqueado: true };
      const a = s.ativa;
      return {
        bloqueado: false, custoLista: custoListaPrey(p, i), gratisEm: Math.max(0, s.proximoGratis - agora),
        lista: s.lista.map(resumoEspecie).filter(Boolean),
        ativa: a && { ...resumoEspecie(a.tipo), bonus: a.bonus, nomeBonus: PREY.bonus[a.bonus].nome, estrelas: a.estrelas,
          percentual: percentualPrey(a.bonus, a.estrelas), restante: Math.ceil(a.restante), duracao: PREY.duracao, lock: a.lock, autoBonus: a.autoBonus === true, cacando }
      };
    })
  };
}
// Lista completa, para escolher a criatura direto (vai com a Enciclopédia, não com cada snapshot).
export const catalogoPrey = () => [...especiesPrey().keys()].map(resumoEspecie)
  .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR'));
