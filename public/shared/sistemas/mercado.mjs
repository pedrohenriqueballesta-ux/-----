import {ITENS_RENOMEADOS} from '../nucleo/characters.mjs';
import {ITENS_NEGOCIAVEIS,MAX_ZENI_NORMAL,saldoReal,creditarZeni} from './itens-negociaveis.mjs';
import {MAX_PREMIUM} from './premium-config.mjs';
import {LIMITE_ESTOQUE_LOJA} from './loja.mjs';
import {porNoDeposito,tirarDoDeposito,totaisDoDeposito} from './deposito.mjs';
import {PREY} from './prey-config.mjs';
export const ZENI_DOURADO_MARKET = 'zeni-dourado';
export const MOEDA_MARKET = Object.freeze({
 id: ZENI_DOURADO_MARKET, nome: 'Zeni Dourado', icone: '/assets/premium/catalogo/moedas_50_limpo.png'
});
export const produtoMarket = id => id === ZENI_DOURADO_MARKET ? MOEDA_MARKET
 : Object.hasOwn(ITENS_NEGOCIAVEIS, id) && ITENS_NEGOCIAVEIS[id].negociavel !== false ? ITENS_NEGOCIAVEIS[id] : null;
export const ofertaExpirada = (o, agora = Date.now()) => Number.isFinite(o?.expiraEm) && o.expiraEm <= agora;
export function quantidadeAnunciavel(p, item, origem) {
 if (origem === 'entrega') return p.entregasPremium?.[item] || 0;
 return p.inventory[item] || 0;
}
const falha=reason=>({ok:false,reason});
const inteiro=(n,max)=>Number.isSafeInteger(n)&&n>=1&&n<=max;
export function limiteOferta(estado,oferta){
 if (!estado || !oferta || !produtoMarket(oferta.item)) return 0;
 const dinheiro = Math.floor((estado.mercado?.carteiraReal ?? saldoReal(estado)) / oferta.preco);
 if (oferta.item === ZENI_DOURADO_MARKET)
  return Math.max(0, Math.min(oferta.quantidade, dinheiro, MAX_PREMIUM - (estado.mercado?.saldoPremium ?? 0)));
 // A compra vai para o Depot, sem limite de peso; o espaço livre de lá é conferido pelo servidor ao comprar.
 return Math.max(0, Math.min(oferta.quantidade, dinheiro));
}
const conta=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(id);
// DECIDIDO (30/12/2026): o Mercado de Jogadores funciona de qualquer lugar. Só a loja do NPC exige estar perto.
const ativo=p=>Boolean(p?.connected&&p.hp>0);
export class Mercado {
 constructor(){this.ofertas=new Map();this.creditos=new Map();this.revisao=0;this.serial=0;this.historico=[];}
 resumo(p){return{revisao:this.revisao,conta:p.mercadoId,saldo:this.creditos.get(p.mercadoId)||0,carteiraReal:saldoReal(p),limiteCarteira:MAX_ZENI_NORMAL};}
 publico(agora=Date.now(),dono){return{revisao:this.revisao,ofertas:[...this.ofertas.values()].filter(o=>o.item!==PREY.card&&(o.vendedorId===dono||!ofertaExpirada(o,agora))).map(({contaVendedora, ...o})=>o).sort((a,b)=>b.criadoEm-a.criadoEm)};}
 registrar(tipo,p,o,agora,quantidade,total) {
  this.historico.push({tipo,quando:agora,personagem:p.mercadoId,id:o?.id,item:o?.item,vendedor:o?.vendedorId,preco:o?.preco,quantidade,total});
 }
 devolverCardsPrey(p){
  for(const [id,o] of this.ofertas){
   if(o.item!==PREY.card||o.vendedorId!==p.mercadoId)continue;
   const saldo=p.prey.cards+o.quantidade;
   if(!Number.isSafeInteger(saldo))continue;
   p.prey.cards=saldo;
   this.ofertas.delete(id);
   this.revisao++;
  }
 }
 anunciar(p, {item, quantidade, preco, origem, dias}, tempo, carteira, {portal=false, agora=Date.now()}={}) {
  if (!p || (!portal && (!p.connected || p.hp <= 0))) return falha('Personagem indisponível.');
  const moeda = item === ZENI_DOURADO_MARKET;
  if (!produtoMarket(item) || !inteiro(quantidade, moeda ? MAX_PREMIUM : LIMITE_ESTOQUE_LOJA) ||
      !inteiro(preco, MAX_ZENI_NORMAL) ||
      (dias != null && (!portal || ![1,7,30].includes(dias))))
   return falha('Item, quantidade ou preço inválidos.');
  // DECIDIDO (30/12/2026): item só vai ao mercado se estiver guardado no Depot. A origem antiga (mochila ou entrega) é recusada.
  if (!moeda && (![undefined, 'deposito'].includes(origem) || !(totaisDoDeposito(p.deposito)[item] > 0)))
   return falha('Guarde o item no Depot antes de anunciar.');
  if (moeda ? !carteira || carteira.saldo < quantidade : totaisDoDeposito(p.deposito)[item] < quantidade)
   return falha('Quantidade indisponível para anunciar.');
  if (this.ofertas.size >= 1000 || [...this.ofertas.values()].filter(o => o.vendedorId === p.mercadoId).length >= 20)
   return falha('Limite de anúncios ativos atingido.');
  const id = 'oferta-' + (++this.serial);
  const oferta = {id, vendedorId: p.mercadoId, vendedor: p.name, item, quantidade, preco, criadoEm: agora,
   ...(dias != null && {expiraEm: agora + dias * 86400000})};
  if (moeda) {
   oferta.contaVendedora = p.contaId ?? p.mercadoId;
   carteira.saldo -= quantidade;
  } else if (!tirarDoDeposito(p, item, quantidade)) return falha('Quantidade indisponível para anunciar.');
  this.ofertas.set(id, oferta);
  this.registrar('anuncio',p,oferta,agora,quantidade);
  this.revisao++;
  return {ok:true, id};
 }
 comprar(p,{id,quantidade,precoEsperado},carteira,{portal=false,agora=Date.now()}={}){
  if(!portal&&!ativo(p))return falha('Você não pode comprar no mercado agora.');
  const o=this.ofertas.get(id);if(!o||o.item===PREY.card||ofertaExpirada(o,agora)||(portal&&o.preco!==precoEsperado))return falha('Esse anúncio não está mais disponível ou o preço mudou.');
  const moeda = o.item === ZENI_DOURADO_MARKET;
  if(o.vendedorId===p.mercadoId || (moeda && o.contaVendedora === (p.contaId ?? p.mercadoId)))return falha('Você não pode comprar seu próprio anúncio.');
  if(!inteiro(quantidade,moeda ? MAX_PREMIUM : LIMITE_ESTOQUE_LOJA)||quantidade>o.quantidade)return falha('A quantidade disponível mudou.');
  const total=o.preco*quantidade,credito=this.creditos.get(o.vendedorId)||0;
  if(!Number.isSafeInteger(total)||!Number.isSafeInteger(credito+total))return falha('Valor da negociação inválido.');
  if(saldoReal(p)<total)return falha('Zeni insuficiente.');
  if (moeda) {
   if (!carteira || carteira.saldo + quantidade > (carteira.limiteBazaar ?? MAX_PREMIUM)) return falha('Sua carteira de Zeni Dourado não comporta essa quantidade.');
  } else if (!porNoDeposito(p, o.item, quantidade))   // DECIDIDO (30/12/2026): a compra entra no Depot; é a última conferência
   return falha('Seu Depot está cheio. Libere espaço para comprar.');
  // Todas as verificações precedem as mudanças. O loop do servidor serializa as operações.
  if (p.godmode && p.zeniReal != null) {
   p.zeniReal -= total;
   if (!p.godmodeOptions?.zeniInfinite) p.zeni = p.zeniReal;
  } else p.zeni -= total;
  if (moeda) carteira.saldo += quantidade;
  o.quantidade-=quantidade;if(!o.quantidade)this.ofertas.delete(id);
  this.creditos.set(o.vendedorId,credito+total);this.revisao++;
  this.registrar('compra',p,o,agora,quantidade,total);
  return{ok:true,item:o.item,quantidade,total};
 }
 cancelar(p,{id},carteira,{portal=false,agora=Date.now()}={}){
  if(!portal&&!ativo(p))return falha('Você não pode cancelar o anúncio agora.');
  const o=this.ofertas.get(id);if(!o||o.item===PREY.card||o.vendedorId!==p.mercadoId)return falha('Anúncio não encontrado ou pertence a outro jogador.');
  if (o.item === ZENI_DOURADO_MARKET) {
   if (!carteira || carteira.saldo + o.quantidade > (carteira.limiteBazaar ?? MAX_PREMIUM)) return falha('Libere espaço na carteira de Zeni Dourado.');
   carteira.saldo += o.quantidade;
  } else if (o.origem === 'entrega') {   // anúncio antigo, feito direto da entrega da Store
   const qtd = (p.entregasPremium[o.item] || 0) + o.quantidade;
   if (qtd > LIMITE_ESTOQUE_LOJA) return falha('Recolha entregas pendentes antes de cancelar o anúncio.');
   p.entregasPremium[o.item] = qtd;
  } else if (!porNoDeposito(p, o.item, o.quantidade)) return falha('Libere espaço no Depot para recuperar os itens do anúncio.');
  this.ofertas.delete(id);this.revisao++;
  this.registrar(ofertaExpirada(o,agora)?'devolucao':'cancelamento',p,o,agora,o.quantidade);
  return{ok:true,quantidade:o.quantidade};
 }
 receber(p,{portal=false,agora=Date.now()}={}){
  if(!portal&&!ativo(p))return falha('Você não pode receber suas vendas agora.');
  const saldo=this.creditos.get(p.mercadoId)||0,valor=Math.min(saldo,MAX_ZENI_NORMAL-saldoReal(p));
  if(valor<=0)return falha(saldo?'Seu saldo de Zeni está no limite.':'Não há saldo de vendas a receber.');
  if(!creditarZeni(p,valor))return falha('Não foi possível receber o saldo.');
  this.creditos.set(p.mercadoId,saldo-valor);this.revisao++;this.registrar('recebimento',p,null,agora,undefined,valor);return{ok:true,total:valor};
 }
 exportar(){return{revisao:this.revisao,serial:this.serial,ofertas:[...this.ofertas.values()].map(o=>({...o})),creditos:[...this.creditos],historico:this.historico.slice()};}
 restaurar(estado){
  this.ofertas.clear();this.creditos.clear();this.revisao=Number.isSafeInteger(estado?.revisao)?Math.max(0,estado.revisao):0;this.serial=0;
  this.historico=(Array.isArray(estado?.historico)?estado.historico:[]).filter(h=>h&&Number.isFinite(h.quando)&&typeof h.tipo==='string');
  for(const o of (Array.isArray(estado?.ofertas)?estado.ofertas:[]).slice(0,1000)){
   const item = o?.item === 'crystal' ? 'cristal-azul' : ITENS_RENOMEADOS[o?.item] ?? o?.item;
   if(!o||typeof o.id!=='string'||!/^oferta-\d+$/.test(o.id)||!Number.isSafeInteger(Number(o.id.slice(7)))||!conta(o.vendedorId)||(item!==PREY.card&&!produtoMarket(item))||!inteiro(o.quantidade,item === ZENI_DOURADO_MARKET ? MAX_PREMIUM : LIMITE_ESTOQUE_LOJA)||!inteiro(o.preco,MAX_ZENI_NORMAL)||!Number.isFinite(o.criadoEm)||this.ofertas.has(o.id))continue;
   this.ofertas.set(o.id,{id:o.id,vendedorId:o.vendedorId,vendedor:String(o.vendedor||'Guerreiro').slice(0,18),item,quantidade:o.quantidade,preco:o.preco,criadoEm:o.criadoEm,
    ...(item === ZENI_DOURADO_MARKET && conta(o.contaVendedora) ? {contaVendedora:o.contaVendedora} : {}),
    ...(Number.isFinite(o.expiraEm) ? {expiraEm:o.expiraEm} : {}),
    ...(o.origem === 'entrega' ? {origem:o.origem} : {})});
   this.serial=Math.max(this.serial,Number(o.id.slice(7))||0);
  }
  if(Number.isSafeInteger(estado?.serial))this.serial=Math.max(this.serial,estado.serial);
  for(const par of Array.isArray(estado?.creditos)?estado.creditos:[])if(Array.isArray(par)&&conta(par[0])&&Number.isSafeInteger(par[1])&&par[1]>=0)this.creditos.set(par[0],par[1]);
 }
}
