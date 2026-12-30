import {randomBytes} from 'node:crypto';
import {PRODUTOS_STORE,COLECIONAVEIS,MAX_PREMIUM,recompensaPasse,temporadaEm} from '../public/shared/sistemas/premium-config.mjs';
import {passeDoPersonagem,resumoBattlePass,temporadaAtiva,resgatarMissaoPasse,vincularPasseConta} from '../public/shared/sistemas/battle-pass.mjs';
import {CONFIG} from '../public/shared/nucleo/config.mjs';
import {ITENS_PREMIUM} from '../public/shared/sistemas/itens-premium.mjs';
import {LIMITE_ESTOQUE_LOJA} from '../public/shared/sistemas/loja.mjs';
import {bagWeight,encerrarExtensor,mochilaComporta,reconciliarSlots} from '../public/shared/nucleo/characters.mjs';
import {creditarZeni,saldoReal,MAX_ZENI_NORMAL} from '../public/shared/sistemas/itens-negociaveis.mjs';
import {PagamentoSimulado} from './pagamentos.mjs';
import {cardsPrey,liberarSegundoSlotPrey} from '../public/shared/sistemas/prey.mjs';
const falha=reason=>({ok:false,reason});
const produtoComQuantidade=produto=>Boolean(produto.item||produto.pacote||produto.cardsPrey);
export class EconomiaPremium{
 constructor({ambiente='production',agora=()=>Date.now()}={}){this.agora=agora;this.ambiente=ambiente;this.pagamentos=new PagamentoSimulado(ambiente);this.cotacoes=new Map();this.inicializadas=new WeakSet();}
 carteira(a){
  if(!this.inicializadas.has(a)){
   const v=a.premium;a.premium={saldo:Number.isSafeInteger(v?.saldo)&&v.saldo>=0?Math.min(MAX_PREMIUM,v.saldo):0,vipAte:Number.isSafeInteger(v?.vipAte)&&v.vipAte>0?v.vipAte:0,
    colecao:[...new Set((Array.isArray(v?.colecao)?v.colecao:[]).filter(id=>Object.hasOwn(COLECIONAVEIS,id)))],transacoes:(Array.isArray(v?.transacoes)?v.transacoes:[]).filter(t=>t&&typeof t.id==='string'&&Number.isSafeInteger(t.quando))};this.inicializadas.add(a);
   Object.defineProperty(a.premium,'limiteBazaar',{get:()=>this.limiteSaldo?.(a)??MAX_PREMIUM});
  }return a.premium;
 }
 vincularVip(a,p){p.vipAte=this.carteira(a).vipAte;}
 catalogo({incluirOcultos=false}={}){
  const t=temporadaEm(this.agora());
  return PRODUTOS_STORE.map(x=>x.temporada?{...x,id:"passe-"+t.id,temporada:t.id,preco:t.precoPremium,nome:"Passe Premium · "+t.nome}:x)
   .flatMap(produto=>{
    const dados=this.edicaoCatalogo?.(produto.id);
    if(!dados)return [produto];
    if(dados.oculto&&!incluirOcultos)return [];
    return [{...produto,descricao:dados.descricao||produto.descricao,destaque:dados.destaque,oculto:dados.oculto}];
   });
 }
 quantidadeNaMochila(p, item, quantidade) {
  const pesoLivre = p.stats.capacity - bagWeight(p.inventory);
  const limite = Math.min(quantidade, LIMITE_ESTOQUE_LOJA - (p.inventory[item] ?? 0),
   Math.floor((pesoLivre + 0.0001) / ITENS_PREMIUM[item].peso));
  return limite > 0 && mochilaComporta(p, { [item]: limite }) ? limite : 0;
 }
 impedimento(a,p,produto,quantidade=1){
  if(!produto)return 'Oferta expirada ou indisponível nesta temporada.';
  vincularPasseConta(a,p,this.agora());const TEMPORADA=temporadaEm(this.agora());
  const w=this.carteira(a);if(!p.connected||p.hp<=0)return 'Personagem indisponível.';
  if(produto.moedas&&!this.pagamentos.habilitado)return 'Recargas simuladas disponíveis somente em desenvolvimento.';
  if(produto.requerVip&&w.vipAte<=this.agora())return 'Este item é exclusivo para contas com VIP ativo.';
  if(produto.colecao&&w.colecao.includes(produto.colecao))return 'A conta já possui este colecionável.';
  if(produto.preySlot&&p.prey?.segundoSlot)return 'Este personagem já liberou o 2º slot de Prey.';
  if(produto.mochilaExpansao&&p.mochilaExpandida)return 'Este personagem já tem a mochila de '+CONFIG.mochilaSlotsExpandida+' espaços.';
  if(produto.cardsPrey&&!Number.isSafeInteger(cardsPrey(p)+produto.cardsPrey*quantidade))return 'Limite de Prey Cards do personagem atingido.';
  // Pacote vai inteiro para a mochila: sem espaço ou peso, não vende (não fica entrega pendente).
  if(produto.pacote&&!mochilaComporta(p,{[produto.pacote.item]:produto.pacote.quantidade*quantidade}))return 'Libere peso ou espaço na mochila para receber os itens.';
  if(produto.temporada&&(!temporadaAtiva(this.agora())||produto.temporada!==TEMPORADA.id))return 'O passe não está disponível nesta temporada.';
  if(produto.temporada&&passeDoPersonagem(p,this.agora()).premium)return 'Esta conta já possui o passe premium.';
  if(produto.item && (p.entregasPremium[produto.item] ?? 0) + quantidade - this.quantidadeNaMochila(p,produto.item,quantidade) > LIMITE_ESTOQUE_LOJA)
   return 'Recolha os itens pendentes antes de comprar mais.';
  if((produto.preco||0)*quantidade>w.saldo)return 'Saldo premium insuficiente.';
  if(produto.moedas&&w.saldo+produto.moedas>w.limiteBazaar)return 'Limite do saldo premium atingido.';
  return null;
 }
 estado(a,p){
  vincularPasseConta(a,p,this.agora());this.vincularVip(a,p);const w=this.carteira(a);return {ok:true,simulacao:this.pagamentos.habilitado,saldo:w.saldo,vipAte:w.vipAte,vipAtivo:w.vipAte>this.agora(),
   entregasPremium:{...p.entregasPremium},colecao:w.colecao.map(id=>({id,...COLECIONAVEIS[id]})),historico:w.transacoes.slice(-100).reverse(),totalTransacoes:w.transacoes.length,
   produtos:this.catalogo().map(produto=>({...produto,maxQuantidade:produtoComQuantidade(produto)?Math.min(99,Math.floor(w.saldo/produto.preco)):1,impedimento:this.impedimento(a,p,produto)})),battlePass:resumoBattlePass(p,this.agora())};
 }
 preparar(a,p,id,quantidade=1){
  const produto=this.catalogo().find(x=>x.id===id);
  if(!produto)return falha('Produto inválido.');
  if(!Number.isSafeInteger(quantidade)||quantidade<1||quantidade>(produtoComQuantidade(produto)?99:1))return falha('Quantidade inválida para esta oferta.');
  const motivo=this.impedimento(a,p,produto,quantidade);if(motivo)return falha(motivo);
  const agora=this.agora();for(const [id,c]of this.cotacoes)if(c.expira<=agora)this.cotacoes.delete(id);
  if([...this.cotacoes.values()].filter(c=>c.conta===a.id).length>=8)return falha('Confirme ou aguarde expirar as compras pendentes.');
  const c={id:randomBytes(18).toString('hex'),produto:produto.id,quantidade,preco:(produto.preco||0)*quantidade,conta:a.id,personagem:p.personagemId||p.id,expira:agora+120000};this.cotacoes.set(c.id,c);
  return {ok:true,cotacao:{id:c.id,nome:produto.nome,expira:c.expira,quantidade,preco:c.preco,precoCentavos:produto.precoCentavos||0,simulada:Boolean(produto.moedas)}};
 }
 confirmar(a,p,id){
  const w=this.carteira(a),anterior=w.transacoes.find(t=>t.id===id);if(anterior)return {ok:true,transacao:anterior,repetida:true};
  const c=this.cotacoes.get(id);if(!c||c.conta!==a.id||c.personagem!==(p.personagemId||p.id)||c.expira<=this.agora())return falha('Confirmação inválida ou expirada.');
  const produto=this.catalogo().find(x=>x.id===c.produto),motivo=this.impedimento(a,p,produto,c.quantidade);if(motivo)return falha(motivo);
  if((produto.preco||0)*c.quantidade!==c.preco)return falha('O preço mudou. Revise uma nova confirmação.');
  let referencia=null;if(produto.moedas){const r=this.pagamentos.confirmar(c);if(!r.ok)return r;referencia=r.referencia;}
  // Valida tudo antes de mutar. Não há await entre débito e entrega.
  w.saldo-=c.preco;if(produto.moedas)w.saldo+=produto.moedas;
  if(produto.dias){
   w.vipAte=Math.max(this.agora(),w.vipAte)+produto.dias*86400000;
   this.vincularVip(a,p);
  }
  let entrega = null;
  if (produto.item) {
   const {item} = produto;
   const mochila = this.quantidadeNaMochila(p, item, c.quantidade);
   const pendentes = c.quantidade - mochila;
   if (mochila) {
    p.inventory[item] = (p.inventory[item] ?? 0) + mochila;
    reconciliarSlots(p);
   }
   if (pendentes) p.entregasPremium[item] = (p.entregasPremium[item] ?? 0) + pendentes;
   entrega = { entrega: pendentes ? (mochila ? 'parcial' : 'pendente') : 'mochila', mochila, pendentes };
  }
  if(produto.pacote){
   const {item,quantidade}=produto.pacote,total=quantidade*c.quantidade;
   p.inventory[item]=(p.inventory[item]??0)+total;reconciliarSlots(p);
   entrega={entrega:'mochila',mochila:total,pendentes:0};
  }
  if(produto.cardsPrey){
   const quantidade=produto.cardsPrey*c.quantidade;
   p.prey.cards+=quantidade;
   entrega={entrega:'saldoPrey',cardsPrey:quantidade};
  }
  if(produto.colecao)w.colecao.push(produto.colecao);
  if(produto.preySlot)liberarSegundoSlotPrey(p,Math.random);
  if(produto.mochilaExpansao){p.mochilaExpandida=true;reconciliarSlots(p);}
  if(produto.temporada)passeDoPersonagem(p,this.agora()).premium=true;
  const t={id:c.id,produto:produto.id,nome:produto.nome,quando:this.agora(),personagem:p.name,personagemId:p.personagemId||p.id,quantidade:c.quantidade,moedasDelta:(produto.moedas||0)-c.preco,simulada:Boolean(produto.moedas),precoCentavos:produto.precoCentavos||0,referencia,...entrega};
  w.transacoes.push(t);this.cotacoes.delete(id);return {ok:true,transacao:t};
 }
 recolherEntrega(p, id) {
  if (!p.connected || p.hp <= 0) return falha('Personagem indisponível.');
  if (!Object.hasOwn(ITENS_PREMIUM, id) || !p.entregasPremium[id]) return falha('Nenhuma entrega pendente deste item.');
  const estoque = p.inventory[id] ?? 0;
  const quantidade = this.quantidadeNaMochila(p, id, p.entregasPremium[id]);
  if (!quantidade) return falha('Libere peso ou espaço na mochila.');
  p.inventory[id] = estoque + quantidade;
  p.entregasPremium[id] -= quantidade;
  if (!p.entregasPremium[id]) delete p.entregasPremium[id];
  reconciliarSlots(p);
  return { ok: true, quantidade };
 }
 limparEfeitos(a, p) {
  if ((this.ambiente !== 'development' && this.ambiente !== 'staging') || !p.godmode || !p.connected || p.hp <= 0)
   return falha('Ative o God Mode no ambiente de testes para limpar efeitos.');
  p.bonusPremium.xp = null;
  p.bonusPremium.restoXp = 0;
  p.bonusPremium.venda = null;
  p.foodUntil = 0;
  p.foodId = 'food';
  if (p.bonusPremium.extensor) encerrarExtensor(p);
  this.carteira(a).vipAte = 0;
  this.vincularVip(a, p);
  return { ok: true };
 }
 resgatar(a,p,nivel,trilha){
  vincularPasseConta(a,p,this.agora());const TEMPORADA=temporadaEm(this.agora());
  if(!p.connected||p.hp<=0||p.godmode||!temporadaAtiva(this.agora()))return falha('Resgate indisponível fora da temporada, desconectado ou em God Mode.');
  if(!Number.isInteger(nivel)||nivel<1||nivel>TEMPORADA.niveis||!['gratis','premium'].includes(trilha))return falha('Recompensa inválida.');
  const s=passeDoPersonagem(p,this.agora()),chave=trilha+':'+nivel;
  if(s.resgatadas.includes(chave))return falha('Recompensa já recebida.');
  if(s.xp<nivel*TEMPORADA.xpPorNivel||trilha==='premium'&&!s.premium)return falha('Nível ou trilha ainda bloqueado.');
  const r=recompensaPasse(nivel,trilha),w=this.carteira(a),itens=r.itens||{},peso=Object.entries(itens).reduce((n,[id,q])=>n+CONFIG.itemWeights[id]*q,0);
  if(w.saldo+(r.moedas||0)>w.limiteBazaar||saldoReal(p)+(r.zeni||0)>MAX_ZENI_NORMAL||bagWeight(p.inventory)+peso>p.stats.capacity+.0001||Object.entries(itens).some(([id,q])=>(p.inventory[id]||0)+q>99999))return falha('Libere espaço na mochila ou na carteira antes do resgate.');
  s.resgatadas.push(chave);if(r.zeni)creditarZeni(p,r.zeni);for(const [id,q]of Object.entries(itens))p.inventory[id]=(p.inventory[id]||0)+q;
  w.saldo+=r.moedas||0;for(const id of r.colecao||[])if(!w.colecao.includes(id))w.colecao.push(id);
  w.transacoes.push({id:'bp-'+a.id+'-'+TEMPORADA.id+'-'+chave,produto:'recompensa-bp',nome:'Battle Pass · '+trilha+' · nível '+nivel,quando:this.agora(),personagem:p.name,personagemId:p.personagemId||p.id,moedasDelta:r.moedas||0,simulada:false});
  return {ok:true,recompensa:r};
 }
 processar(a,p,d){
  vincularPasseConta(a,p,this.agora());
  if(d.operacao==='cancelarCompra'){const c=this.cotacoes.get(d.cotacao);if(c?.conta===a.id)this.cotacoes.delete(d.cotacao);return {ok:true};}
  if(d.operacao==='prepararCompra')return this.preparar(a,p,d.produto,d.quantidade);
  if(d.operacao==='confirmarCompra')return this.confirmar(a,p,d.cotacao);
  if(d.operacao==='recolherEntrega')return this.recolherEntrega(p,d.item);
  if(d.operacao==='resgatarRecompensa')return this.resgatar(a,p,d.nivel,d.trilha);
  if(d.operacao==='resgatarMissao')return resgatarMissaoPasse(p,d.id,this.agora());
  return falha('Operação inválida.');
 }
}
