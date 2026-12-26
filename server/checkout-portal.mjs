import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { FalhaAuth } from './auth.mjs';

const MINUTO = 60_000;
const CENTAVOS = 100;
const mpApi = 'https://api.mercadopago.com';
const statusMP = {
  pending:'aguardando', authorized:'processando', in_process:'processando', in_mediation:'contestacao',
  approved:'aprovado', rejected:'recusado', cancelled:'cancelado', refunded:'estornado', charged_back:'estornado',
  expired:'expirado'
};
const simulaveis = new Set(Object.values(statusMP));
const falhar = (code, status=400) => { throw new FalhaAuth(code,status); };

export function simuladorCheckout() {
  return {
    id:'simulador',
    async criar(p) { return '/checkout-teste?pedido='+p.id; },
    simular(p,status) {
      if(!simulaveis.has(status))falhar('estadoInvalido');
      return { referencia:p.id,id:'teste-'+p.id,status,valor:p.valor,moeda:'BRL',
        metodo:p.metodo,atualizado:Math.max(Date.now(),(p.provedorEm??0)+1) };
    }
  };
}

export function checkoutMercadoPago({ token, segredo, origem, recebedor, requisitar=fetch, agora=Date.now }) {
  if(!/^TEST-[\w-]+$/.test(token??'')||!segredo||!/^\d+$/.test(recebedor??'')) return null;
  const base=new URL(origem);
  if(base.protocol!=='https:'||base.username||base.password)throw Error('O Checkout sandbox exige uma origem HTTPS.');
  async function api(rota, options={}) {
    const r=await requisitar(mpApi+rota,{...options,redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{...options.headers,Authorization:'Bearer '+token}});
    if(!r.ok)falhar('gatewayIndisponivel',502);
    return r.json();
  }
  return {
    id:'mercadopago-sandbox',
    async criar(p) {
      const retorno=new URL('/minha-conta/pedidos?pedido='+p.id,base).href;
      const inicio=await api('/checkout/preferences',{method:'POST',
        headers:{'Content-Type':'application/json','X-Idempotency-Key':p.id},
        body:JSON.stringify({external_reference:p.id,items:[{id:p.produto,title:p.nome,quantity:1,
          unit_price:p.valor/CENTAVOS,currency_id:'BRL'}],notification_url:new URL('/api/pagamentos/mercadopago',base).href,
          back_urls:{success:retorno,failure:retorno,pending:retorno},expires:true,
          expiration_date_from:new Date(p.criado).toISOString(),expiration_date_to:new Date(p.expira).toISOString(),
          payment_methods:{...(p.metodo==='pix'&&{default_payment_method_id:'pix'}),
            excluded_payment_types:(p.metodo==='pix'?['credit_card','debit_card','ticket','prepaid_card','account_money']:
            ['debit_card','ticket','bank_transfer','prepaid_card','account_money']).map(id=>({id}))}})});
      const dest=new URL(inicio.init_point);
      if(dest.protocol!=='https:'||!['www.mercadopago.com.br','www.mercadopago.com'].includes(dest.hostname)||
        dest.username||dest.password||dest.port||String(inicio.collector_id)!==recebedor)falhar('checkoutInvalido',502);
      return dest.href;
    },
    async verificar(url, headers, corpo) {
      const id=url.searchParams.get('data.id'), reqId=headers['x-request-id'];
      const signature=headers['x-signature'];
      if(!/^\d{1,28}$/.test(id??'')||String(corpo?.data?.id)!==id||corpo?.type!=='payment'||
        corpo.live_mode!==false||typeof reqId!=='string'||!/^[\w-]{1,128}$/.test(reqId)||typeof signature!=='string')
        falhar('webhookInvalido',401);
      const campos=Object.fromEntries(signature.split(',').map(s=>s.trim().split('=')));
      const ts=campos.ts, instante=Number(ts)*(ts?.length===10?1000:1);
      if(!/^\d{10,13}$/.test(ts??'')||Math.abs(agora()-instante)>10*MINUTO||!/^[a-f0-9]{64}$/i.test(campos.v1??''))
        falhar('webhookInvalido',401);
      const esperada=createHmac('sha256',segredo).update('id:'+id+';request-id:'+reqId+';ts:'+ts+';').digest();
      if(!timingSafeEqual(esperada,Buffer.from(campos.v1,'hex')))falhar('webhookInvalido',401);
      const p=await api('/v1/payments/'+id);
      const centavos=Math.round(p.transaction_amount*CENTAVOS);
      if(p.live_mode!==false||String(p.collector_id)!==recebedor||String(p.id)!==id||p.currency_id!=='BRL'||
        !Number.isSafeInteger(centavos)||centavos<1||!statusMP[p.status]||!Number.isFinite(Date.parse(p.date_last_updated)))
        falhar('pagamentoInvalido');
      const status=p.transaction_amount_refunded>0&&p.transaction_amount_refunded<p.transaction_amount?'contestacao':statusMP[p.status];
      return {id,referencia:p.external_reference,status,valor:centavos,moeda:p.currency_id,
        metodo:p.payment_method_id==='pix'?'pix':p.payment_type_id==='credit_card'?'cartao':null,
        atualizado:Date.parse(p.date_last_updated)};
    }
  };
}

const chaveValida = id => typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
const codigo = val => typeof val==='string'?val.trim().toUpperCase():'';
const doce = (n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const bloqueios = new Set(['estornado','entregue','aprovado','contestacao']);
const apresentar = ({conta,chave,proveedorEm,...p})=>p;

export function criarCheckoutPortal({ estado, auth, economia, gateway, gravar, avisar, agora=Date.now, eventoAtivo }) {
  estado.pedidos??={};
  estado.cupons??={};
  const pedidos=estado.pedidos, cupons=estado.cupons;
  const preferenciasEmCurso=new Map();
  const catalogo=()=>economia.catalogo();
  const de=a=>Object.values(pedidos).filter(p=>p.conta===a.id);
  const publico=()=>({sandbox:gateway?.id??null,produtos:catalogo().map(p=>({...p,precoCentavos:gateway?p.precoCentavos:null})),
    promocoes:Object.values(cupons).filter(c=>c.publico&&c.inicio<=agora()&&c.fim>agora()).map(c=>({codigo:c.codigo,tipo:c.tipo,valor:c.valor,produtos:c.produtos,fim:c.fim,campanha:c.campanha}))});
  const meus=a=>de(a).sort((a,b)=>b.criado-a.criado).slice(0,150).map(apresentar);
  const obter=(a,id)=>{const p=chaveValida(id)&&pedidos[id];if(!p||p.conta!==a.id)falhar('pedidoInvalido',404);return p;};
  const historico=(p,status)=>{p.status=status;p.historico.push({status,quando:agora()});};
  const ocupada=p=>Boolean(p.entregueEm)||!['cancelado','recusado','expirado','estornado'].includes(p.status)&&
    (p.expira>agora()||bloqueios.has(p.status)||Boolean(p.pagamento));
  function configurarCupon(d) {
    const id=codigo(d.codigo), inicio=Date.parse(d.inicio), fim=Date.parse(d.fim);
    if(!/^[A-Z0-9_-]{3,32}$/.test(id)||!['percentual','fixo','bonus'].includes(d.tipo)||
      !doce(d.valor,1,d.tipo==='percentual'?95:100000)||!doce(d.total,1,100000)||!doce(d.porConta,1,d.total)||!(fim>inicio)||
      !Array.isArray(d.produtos)||d.produtos.some(id=>!catalogo().some(p=>p.id===id&&p.moedas)))falhar('cupomInvalido');
    const salvo=cupons[id];
    if(salvo&&Object.values(pedidos).some(p=>p.cupom===id))falhar('cupomJaUtilizado',409);
    cupons[id]={codigo:id,tipo:d.tipo,valor:d.valor,inicio,fim,total:d.total,porConta:d.porConta,
      produtos:[...new Set(d.produtos)],evento:typeof d.evento==='string'?d.evento.slice(0,80):'',
      campanha:typeof d.campanha==='string'?d.campanha.slice(0,80):'',publico:d.publico===true};
    return id;
  }
  async function criar(a,d) {
    if(!gateway)falhar('sandboxIndisponivel',503);
    if(!chaveValida(d.chave)||!['pix','cartao'].includes(d.metodo))falhar('pedidoInvalido');
    const cupom=codigo(d.cupom);
    let p=de(a).find(p=>p.chave===d.chave);
    if(p&&(p.produto!==d.produto||p.metodo!==d.metodo||(p.cupom??'')!==cupom))falhar('chaveRepetida',409);
    if(!p){
      const t=catalogo().find(p=>p.id===d.produto&&p.moedas);
      if(!t||typeof d.valor!=='number'||t.precoCentavos!==d.valor)falhar('precoAlterado',409);
      if(de(a).filter(p=>ocupada(p)&&!p.entregueEm&&!bloqueios.has(p.status)).length>=5)falhar('limitePedidos',409);
      const c=cupom&&cupons[cupom];
      if(cupom){
        if(!c||c.inicio>agora()||c.fim<=agora()||c.evento&&!eventoAtivo(c.evento)||
          c.produtos.length&&!c.produtos.includes(t.id))falhar('cupomInvalido');
        const usados=Object.values(pedidos).filter(p=>p.cupom===cupom&&ocupada(p));
        if(usados.length>=c.total||usados.filter(x=>x.conta===a.id).length>=c.porConta)falhar('cupomEsgotado',409);
      }
      const desconto=c?.tipo==='percentual'?Math.floor(t.precoCentavos*c.valor/100):c?.tipo==='fixo'?c.valor:0;
      const valor=t.precoCentavos-desconto;
      if(valor<1)falhar('cupomInvalido');
      p={id:randomUUID(),conta:a.id,chave:d.chave,produto:t.id,nome:t.nome,valor,bruto:t.precoCentavos,moedas:t.moedas+(c?.tipo==='bonus'?c.valor:0),
        cupom:cupom||null,metodo:d.metodo,ambiente:gateway.id,criado:agora(),expira:agora()+30*MINUTO,historico:[]};
      historico(p,'aguardando');
      pedidos[p.id]=p;
      try{gravar();}catch(e){delete pedidos[p.id];throw e;}
    }
    if(p.ambiente!==gateway.id||p.expira<=agora()||p.status!=='aguardando')return apresentar(p);
    if(!p.checkout){
      if(!preferenciasEmCurso.has(p.id)){
        preferenciasEmCurso.set(p.id,gateway.criar(p).then(url=>{
          p.checkout=url;
          try{gravar();}catch(e){delete p.checkout;throw e;}
        }).finally(()=>preferenciasEmCurso.delete(p.id)));
      }
      await preferenciasEmCurso.get(p.id);
    }
    return apresentar(p);
  }
  function aplicar(n) {
    const p=chaveValida(n.referencia)&&pedidos[n.referencia];
    if(!p||p.ambiente!==gateway?.id||p.valor!==n.valor||p.metodo!==n.metodo||n.moeda!=='BRL')falhar('pagamentoInvalido');
    if(p.pagamento&&p.pagamento!==n.id){
      // Uma tentativa recusada pode ser substituída; um pagamento aprovado fica vinculado ao pedido.
      if(p.entregueEm||bloqueios.has(p.status)||n.status!=='aprovado'){
        if(n.status==='aprovado'&&!p.conciliar?.includes(n.id)){
          const anterior=p.conciliar;
          p.conciliar=[...(anterior??[]),n.id].slice(-20);
          try{gravar();}catch(e){p.conciliar=anterior;throw e;}
        }
        return apresentar(p);
      }
    }
    if((p.provedorEm??0)>n.atualizado||p.status==='estornado'||
      p.status==='contestacao'&&!['aprovado','estornado'].includes(n.status)||
      p.entregueEm&&!['aprovado','contestacao','estornado'].includes(n.status))return apresentar(p);
    if(p.provedorEm===n.atualizado&&p.provedorStatus===n.status&&p.status!=='aprovado')return apresentar(p);
    const a=auth.contas.get(p.conta);
    if(!a)falhar('pedidoInvalido',404);
    const w=economia.carteira(a), anterior=structuredClone(p), saldo=w.saldo, qtd=w.transacoes.length;
    const avisos=[];
    p.pagamento=n.id;p.provedorEm=n.atualizado;p.provedorStatus=n.status;
    if(n.status==='aprovado'){
      if(!p.entregueEm){
        if(p.status!=='aprovado'){historico(p,'aprovado');avisos.push('Pagamento aprovado');}
        const cupom=p.cupom&&cupons[p.cupom];
        const usos=cupom?Object.values(pedidos).filter(o=>o.cupom===p.cupom&&o.entregueEm):[];
        const cota=!cupom||usos.length<cupom.total&&usos.filter(o=>o.conta===a.id).length<cupom.porConta;
        if(cota&&w.saldo+p.moedas<=w.limiteBazaar){
          w.saldo+=p.moedas;p.entregueEm=agora();historico(p,'entregue');avisos.push('Moedas premium entregues');
          w.transacoes.push({id:p.id,produto:p.produto,nome:p.nome,quando:agora(),moedasDelta:p.moedas,precoCentavos:p.valor,simulada:true});
        }
      }else if(p.status==='contestacao')historico(p,'entregue');
    }else{
      if(p.status!==n.status)historico(p,n.status);
      if(n.status==='estornado'&&p.entregueEm&&!p.estornoEm){
        const removidas=Math.min(w.saldo,p.moedas);
        w.saldo-=removidas;p.estornoEm=agora();p.estornoPendente=p.moedas-removidas;
        w.transacoes.push({id:'estorno-'+p.id,produto:p.produto,nome:'Estorno · '+p.nome,quando:agora(),moedasDelta:-removidas,simulada:true});
        avisos.push('Pagamento estornado');
      }
    }
    const desfazer=avisos.map(t=>avisar(a.id,'pagamentos',t,'/minha-conta/pedidos?pedido='+p.id));
    try{gravar();}catch(e){for(const f of desfazer.reverse())f();pedidos[p.id]=anterior;w.saldo=saldo;w.transacoes.length=qtd;throw e;}
    return apresentar(p);
  }
  let proximaRevisao=0;
  function revisar() {
    if(agora()<proximaRevisao)return;
    proximaRevisao=agora()+MINUTO;
    // Pedidos sem pagamento conhecido expiram localmente. Um pagamento recebido depois ainda é conciliado.
    const expirados=Object.values(pedidos).filter(p=>p.status==='aguardando'&&!p.pagamento&&p.expira<=agora()).slice(0,50);
    for(const p of expirados)historico(p,'expirado');
    if(expirados.length){
      try{gravar();}catch(e){for(const p of expirados){p.status='aguardando';p.historico.pop();}throw e;}
    }
    const pendentes=Object.values(pedidos).filter(p=>p.status==='aprovado'&&p.provedorStatus==='aprovado'&&p.ambiente===gateway?.id).slice(0,20);
    for(const p of pendentes){
      const a=auth.contas.get(p.conta);
      if(!a)continue;
      const w=economia.carteira(a);
      if(w.saldo+p.moedas<=w.limiteBazaar)aplicar({referencia:p.id,id:p.pagamento,status:'aprovado',valor:p.valor,
        moeda:'BRL',metodo:p.metodo,atualizado:p.provedorEm});
    }
  }
  return {publico,meus,obter,criar,revisar,configurarCupon,aplicar,gateway,
    simular(a,d){if(!gateway?.simular)falhar('permissaoNegada',403);return aplicar(gateway.simular(obter(a,d.pedido),d.status));}};
}
