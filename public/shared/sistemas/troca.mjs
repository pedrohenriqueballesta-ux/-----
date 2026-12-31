// Safe Trade (Pedro, 19/12/2026; proposta aprovada em docs/sistemas/SAFE_TRADE.md). Troca direta entre dois personagens,
// como no Tibia: cada lado oferta 1 item (uma pilha, com a quantidade escolhida), a oferta é fixa e a troca acontece na
// hora em que os dois aceitam. Só itens (zeni fica para quando existir o zeni em item). Tudo conferido aqui no servidor.
import { mochilaComporta } from '../nucleo/characters.mjs';
import { ITENS_NEGOCIAVEIS } from './itens-negociaveis.mjs';
import { quantidadeAnunciavel } from './mercado.mjs';

export const TROCA = Object.freeze({
  distanciaInicio: 160,   // para começar (um pouco mais que o alcance do soco). PROVISÓRIO.
  distanciaMaxima: 400,   // afastar mais que isso cancela. PROVISÓRIO.
  expiraPedido: 120       // segundos sem resposta do outro lado. PROVISÓRIO.
});

const falha = reason => ({ ok: false, reason });
const nomeItem = id => ITENS_NEGOCIAVEIS[id]?.nome ?? id;
const descricao = o => o.quantidade + ' × ' + nomeItem(o.item);

// O que impede um personagem de trocar agora (texto do aviso) ou null.
function impedimento(p) {
  if (!p?.connected || p.hp <= 0) return 'indisponível';
  if (p.godmode) return 'com o God Mode ligado (itens de teste não são trocados)';
  if (p.salaTreino) return 'na Sala de Treino';
  if (p.dueloId) return 'num duelo';
  return null;
}
// Na cidade, também a mesma instância (cidades em instâncias de até 150, 10/12/2026): sair dela (encontro) cancela.
const mesmoLugar = (a, b) => a.planet === b.planet && (a.area || null) === (b.area || null) && (a.instanciaCidade || null) === (b.instanciaCidade || null);
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Oferta válida: item que existe, inteiro, na mochila (não equipado) e na quantidade pedida.
function validarOferta(p, item, quantidade) {
  if (typeof item !== 'string' || !Object.hasOwn(ITENS_NEGOCIAVEIS, item)) return 'Item inválido.';
  if (!Number.isSafeInteger(quantidade) || quantidade < 1) return 'Quantidade inválida.';
  if (quantidadeAnunciavel(p, item, 'mochila') < quantidade) return 'Você não tem essa quantidade na mochila.';
  return null;
}

export class Trocas {
  constructor() { this.ativas = new Map(); this.serial = 0; }

  de(p) { const t = p?.trocaId ? this.ativas.get(p.trocaId) : null; return t && (t.a.id === p.id || t.b.id === p.id) ? t : null; }

  // "Trocar com…" (mira num personagem) ou "Oferecer na troca" (resposta de quem recebeu o pedido).
  oferecer(p, alvo, { item, quantidade }, agora) {
    const motivo = impedimento(p);
    if (motivo) return falha(motivo === 'indisponível' ? 'Personagem indisponível.' : 'Não dá para trocar ' + motivo + '.');
    const erro = validarOferta(p, item, quantidade); if (erro) return falha(erro);
    const atual = this.de(p);
    if (atual) {
      const eu = atual.a.id === p.id ? atual.a : atual.b;
      if (alvo && alvo.id !== (eu === atual.a ? atual.b.id : atual.a.id)) return falha('Você já está numa troca. Termine ou rejeite antes.');
      if (eu.item) return falha('A oferta é fixa. Rejeite a troca para oferecer outro item.');
      Object.assign(eu, { item, quantidade }); atual.a.aceitou = atual.b.aceitou = false;
      return { ok: true, troca: atual.id, resposta: true };
    }
    if (!alvo || alvo.id === p.id) return falha('Escolha outro personagem para trocar.');
    const motivoAlvo = impedimento(alvo);
    if (motivoAlvo) return falha(alvo.name + ' não pode trocar agora (' + motivoAlvo + ').');
    if (this.de(alvo)) return falha(alvo.name + ' está numa troca.');
    if (!mesmoLugar(p, alvo) || distancia(p, alvo) > TROCA.distanciaInicio) return falha('Chegue mais perto de ' + alvo.name + ' para trocar.');
    const id = 'troca-' + (++this.serial);
    const troca = { id, criadaEm: agora, a: { id: p.id, nome: p.name, item, quantidade, aceitou: false },
      b: { id: alvo.id, nome: alvo.name, item: null, quantidade: 0, aceitou: false } };
    this.ativas.set(id, troca); p.trocaId = alvo.trocaId = id;
    return { ok: true, troca: id };
  }

  aceitar(p, jogadores) {
    const t = this.de(p); if (!t) return falha('Nenhuma troca aberta.');
    if (!t.a.item || !t.b.item) return falha('Espere os dois lados oferecerem um item.');
    (t.a.id === p.id ? t.a : t.b).aceitou = true;
    if (!t.a.aceitou || !t.b.aceitou) return { ok: true, concluida: false };
    return this.concluir(t, jogadores);
  }

  // Os dois aceitaram: confere tudo de novo e troca na hora. Se algo falhar, nada muda e a troca é cancelada.
  concluir(t, jogadores) {
    const pa = jogadores.get(t.a.id), pb = jogadores.get(t.b.id);
    for (const [p, lado] of [[pa, t.a], [pb, t.b]]) {
      if (!p || impedimento(p) || validarOferta(p, lado.item, lado.quantidade)) return this.encerrar(t, 'O item de ' + lado.nome + ' não está mais disponível.');
    }
    const semEspaco = [[pa, t.b, t.a], [pb, t.a, t.b]].find(([p, recebe, da]) =>
      !mochilaComporta(p, { [recebe.item]: recebe.quantidade }, { [da.item]: da.quantidade }));
    if (semEspaco) return this.encerrar(t, semEspaco[0].name + ' não tem espaço ou capacidade na mochila para receber o item.');
    for (const [p, da, recebe] of [[pa, t.a, t.b], [pb, t.b, t.a]]) {
      p.inventory[da.item] -= da.quantidade;
      if (!p.inventory[da.item]) delete p.inventory[da.item];
    }
    for (const [p, recebe] of [[pa, t.b], [pb, t.a]]) p.inventory[recebe.item] = (p.inventory[recebe.item] || 0) + recebe.quantidade;
    this.remover(t);
    return { ok: true, concluida: true, mensagens: [
      [pa, 'Troca concluída: você deu ' + descricao(t.a) + ' e recebeu ' + descricao(t.b) + '.'],
      [pb, 'Troca concluída: você deu ' + descricao(t.b) + ' e recebeu ' + descricao(t.a) + '.']] };
  }

  rejeitar(p) {
    const t = this.de(p); if (!t) return falha('Nenhuma troca aberta.');
    return this.encerrar(t, p.name + ' rejeitou a troca.', true);
  }

  remover(t) { this.ativas.delete(t.id); return t; }
  // Cancela e devolve quem avisar; nada sai da mochila de ninguém (os itens só se movem no concluir).
  encerrar(t, motivo, rejeitada = false) {
    this.remover(t);
    return { ok: rejeitada, cancelada: true, reason: motivo, avisar: [t.a.id, t.b.id] };
  }

  // A cada tick: cancela a troca que deixou de valer (afastou, mudou de área, morreu, saiu, God Mode, Sala de Treino,
  // item ofertado saiu da mochila ou pedido sem resposta). Devolve [{ ids, motivo }] para avisar os dois.
  verificar(jogadores, agora) {
    const canceladas = [];
    for (const t of [...this.ativas.values()]) {
      const pa = jogadores.get(t.a.id), pb = jogadores.get(t.b.id);
      let motivo = null;
      for (const [p, lado] of [[pa, t.a], [pb, t.b]]) {
        if (motivo) break;
        if (!p || p.trocaId !== t.id) motivo = lado.nome + ' saiu da troca.';
        else if (impedimento(p)) motivo = lado.nome + ' ficou ' + impedimento(p) + '.';
        else if (lado.item && validarOferta(p, lado.item, lado.quantidade)) motivo = 'O item ofertado por ' + lado.nome + ' saiu da mochila.';
      }
      if (!motivo && (!mesmoLugar(pa, pb) || distancia(pa, pb) > TROCA.distanciaMaxima)) motivo = 'Os personagens se afastaram.';
      if (!motivo && !t.b.item && agora - t.criadaEm > TROCA.expiraPedido) motivo = t.b.nome + ' não respondeu ao pedido de troca.';
      if (motivo) { this.remover(t); canceladas.push({ ids: [t.a.id, t.b.id], motivo }); }
    }
    for (const p of jogadores.values()) if (p.trocaId && !this.ativas.has(p.trocaId)) p.trocaId = null;
    return canceladas;
  }

  // Para a janela: o meu lado e o do outro.
  resumo(p) {
    const t = this.de(p); if (!t) return null;
    const [eu, outro] = t.a.id === p.id ? [t.a, t.b] : [t.b, t.a];
    const lado = l => ({ nome: l.nome, item: l.item, quantidade: l.quantidade, aceitou: l.aceitou });
    return { id: t.id, eu: lado(eu), outro: lado(outro), comecouComigo: t.a.id === p.id };
  }
}
