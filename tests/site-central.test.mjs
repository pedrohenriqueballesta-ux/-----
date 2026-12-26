import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';
import { checkoutMercadoPago, criarCheckoutPortal, simuladorCheckout } from '../server/checkout-portal.mjs';

test('Store, fórum, suporte, publicações e gestão usam as mesmas contas e persistem no SQLite',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'dbz-fase5-'));
  const senha='IntegracaoPortal!3100';
  let jogo,site;
  async function abrir(){
    jogo=await createGameServer({port:0,dataDir:dir,ambiente:'development',checkoutDemonstracao:true});
    site=criarServidorSite({jogo:'http://127.0.0.1:'+jogo.port});
    site.listen(0,'127.0.0.1');await once(site,'listening');
  }
  async function fechar(){
    if(site){await new Promise(resolve=>site.close(resolve));site=null;}
    if(jogo){await jogo.close();jogo=null;}
  }
  async function req(path,a,d,backend=false,origin){
    const base='http://127.0.0.1:'+(backend?jogo.port:site.address().port);
    const r=await fetch(base+path,{method:d?'POST':'GET',
      headers:{...(a&&{Cookie:(backend?'dbi_session=':'dbi_portal_session=')+a.token}),
        ...(d&&{'Content-Type':'application/json',Origin:origin??base})},body:d?JSON.stringify(d):undefined});
    return {status:r.status,d:r.headers.get('content-type')?.includes('json')?await r.json():await r.arrayBuffer()};
  }
  const get=(area,path='',a)=>req('/api/central/'+area+path,a);
  const agir=(area,a,acao,d={})=>req('/api/central/'+area+'/acao',a,{acao,...d});
  const admin=(a,acao,d={})=>agir('admin',a,acao,{senha,...d});
  const esperado=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.d));return r.d;};
  const dono=a=>jogo.autenticacao.contas.get(a.id);
  async function conta(usuario,nome){
    const r=await jogo.autenticacao.registrar({usuario,senha},'teste-'+usuario);
    const p=jogo.autenticacao.criarPersonagem(r.conta,{nome,vocacao:'goku'});
    Object.assign(p.save,{level:50,inventory:{food:2},setInicialProcessado:true});
    return {token:r.token,id:r.conta.id,p:p.id};
  }
  try{
    await abrir();
    const [a,b,m]=await Promise.all([conta('fase5_jogadora','Luana Teste'),conta('fase5_atendente','Rui Teste'),conta('fase5_admin','Eva Teste')]);
    dono(m).administrador=true;
    const prod=esperado(await get('store')).produtos.find(x=>x.id==='moedas-250');
    esperado(await admin(m,'papel',{conta:b.id,papeis:['atendente','moderador']}));
    assert.equal((await admin(b,'cupom',{})).status,403);
    const cupom={codigo:'PORTAL10',tipo:'percentual',valor:10,total:2,porConta:1,produtos:[prod.id],
      inicio:new Date(Date.now()-60000).toISOString(),fim:new Date(Date.now()+60000).toISOString()};
    esperado(await admin(m,'cupom',cupom));
    esperado(await admin(m,'cupom',{...cupom,codigo:'VENCIDO',inicio:new Date(Date.now()-120000).toISOString(),
      fim:new Date(Date.now()-60000).toISOString()}));
    const pedido={chave:randomUUID(),produto:prod.id,metodo:'pix',valor:prod.precoCentavos,cupom:'PORTAL10'};
    assert.equal((await agir('pedidos',a,'criar',{...pedido,valor:1})).d.error,'precoAlterado');
    assert.equal((await agir('pedidos',a,'criar',{...pedido,cupom:'VENCIDO'})).d.error,'cupomInvalido');
    const p=esperado(await agir('pedidos',a,'criar',pedido));
    assert.equal(p.valor,891);
    assert.equal(esperado(await agir('pedidos',a,'criar',pedido)).id,p.id);
    assert.equal((await agir('pedidos',a,'criar',{...pedido,chave:randomUUID()})).d.error,'cupomEsgotado');
    assert.equal((await agir('pedidos',b,'simular',{pedido:p.id,status:'aprovado'})).status,404);
    assert.equal(esperado(await agir('pedidos',a,'simular',{pedido:p.id,status:'aprovado'})).status,'entregue');
    esperado(await agir('pedidos',a,'simular',{pedido:p.id,status:'aprovado'}));
    esperado(await agir('pedidos',a,'simular',{pedido:p.id,status:'recusado'}));
    assert.equal(jogo.economiaPremium.carteira(dono(a)).saldo,250);
    const recusado=esperado(await agir('pedidos',b,'criar',{...pedido,cupom:'',metodo:'cartao',chave:randomUUID()}));
    assert.equal(esperado(await agir('pedidos',b,'simular',{pedido:recusado.id,status:'recusado'})).status,'recusado');
    assert.equal(jogo.economiaPremium.carteira(dono(b)).saldo,0);
    const compra={personagem:a.p,produto:'vip-15',preco:150,quantidade:1,chave:randomUUID()};
    esperado(await agir('store',a,'comprar',compra));
    esperado(await agir('store',a,'comprar',compra));
    assert.equal(jogo.economiaPremium.carteira(dono(a)).saldo,100);
    const vipAte=jogo.economiaPremium.carteira(dono(a)).vipAte;
    assert.ok(vipAte>Date.now());
    esperado(await req('/api/auth/selecionar',a,{id:a.p},true));
    esperado(await req('/api/auth/entrar',a,{},true));
    assert.equal(esperado(await req('/api/premium',a,null,true)).vipAte,vipAte);
    esperado(await req('/api/auth/voltar',a,{},true));
    assert.equal(esperado(await agir('pedidos',a,'simular',{pedido:p.id,status:'estornado'})).estornoPendente,150);
    esperado(await agir('pedidos',a,'simular',{pedido:p.id,status:'estornado'}));
    assert.equal(jogo.economiaPremium.carteira(dono(a)).saldo,0);
    assert.equal((await req('/api/central/forum/acao',a,{acao:'perfil'},false,'https://origem.invalid')).status,403);
    esperado(await agir('forum',a,'perfil',{apelido:'luanaqa',personagem:a.p}));
    esperado(await agir('forum',b,'perfil',{apelido:'ruiqa'}));
    const t=esperado(await agir('forum',a,'criar',{titulo:'Caça na Terra',texto:'Vamos comparar as hunts de Terra.',categoria:'Discussões gerais'}));
    const f=esperado(await get('forum','?id='+t.id));
    esperado(await agir('forum',b,'responder',{topico:t.id,post:f.primeiro.id,texto:'@luanaqa vou participar!'}));
    assert.equal(esperado(await get('forum','?id='+t.id)).linhas[0].citacao.apelido,'luanaqa');
    esperado(await admin(b,'moderarTopico',{topico:t.id,medida:'fixado',ativo:true}));
    esperado(await admin(b,'moderarTopico',{topico:t.id,medida:'bloqueado',ativo:true}));
    assert.equal((await agir('forum',a,'responder',{topico:t.id,texto:'Depois do bloqueio'})).status,400);
    assert.ok(esperado(await get('notificacoes','/privado',a)).linhas.some(n=>n.tipo==='forum'));
    esperado(await agir('notificacoes',a,'ler',{todas:true}));
    assert.ok(esperado(await get('notificacoes','/privado',a)).linhas.every(n=>n.lida));
    const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5xQAAAAASUVORK5CYII=';
    const ticket=esperado(await agir('suporte',a,'abrir',{titulo:'Dúvida sobre pedido',texto:'Quero revisar este pedido de teste.',categoria:'Pagamento',pedido:p.id,personagem:a.p,anexo:png}));
    assert.equal((await get('suporte','/privado?id='+ticket.id,{...m,token:''})).status,401);
    const ti=esperado(await get('suporte','/privado?id='+ticket.id,a));
    assert.equal(ti.mensagens[0].anexo,true);
    assert.ok((await get('suporte','/anexo?ticket='+ticket.id+'&mensagem='+ti.mensagens[0].id,b)).d.byteLength>0);
    await assert.doesNotReject(()=>agir('suporte',b,'responder',{ticket:ticket.id,texto:'O estorno foi registrado.'}).then(esperado));
    assert.equal((await agir('suporte',a,'abrir',{titulo:'Anexo ilegal',texto:'Conteúdo de teste rejeitado.',categoria:'Bug',anexo:'data:text/html;base64,eA=='})).d.error,'anexoInvalido');
    const evento={titulo:'Manutenção de teste',texto:'Janela de manutenção configurada para validação.',tipo:'manutencao',
      data:new Date(Date.now()+60_000).toISOString(),inicio:new Date(Date.now()+120_000).toISOString(),fim:new Date(Date.now()+240_000).toISOString(),publicado:true};
    const e=esperado(await admin(m,'evento',evento));
    assert.equal((await get('eventos','?id='+e.id)).status,404);
    esperado(await admin(m,'evento',{...evento,id:e.id,data:new Date(Date.now()-1000).toISOString()}));
    assert.equal(esperado(await get('eventos','?id='+e.id)).titulo,evento.titulo);
    const n=esperado(await admin(m,'noticia',{...evento,titulo:'Atualização de homologação',data:new Date(Date.now()-1500).toISOString(),
      tipo:'patch',destaque:true,mural:true}));
    assert.equal(esperado(await get('noticias')).destaque.id,n.id);
    assert.ok(esperado(await req('/api/entrada',null,null,true)).noticias.some(p=>p.id==='portal-'+n.id));
    await fechar();await abrir();
    assert.equal(esperado(await get('pedidos','/privado',a)).pedidos[0].status,'estornado');
    esperado(await agir('pedidos',a,'simular',{pedido:p.id,status:'aprovado'}));
    assert.equal(jogo.economiaPremium.carteira(dono(a)).saldo,0);
    assert.equal(jogo.economiaPremium.carteira(dono(a)).vipAte,vipAte);
    assert.equal(esperado(await get('suporte','/privado?id='+ticket.id,a)).status,'respondido');
    assert.equal(esperado(await get('forum','?id='+t.id)).bloqueado,true);
    assert.ok(esperado(await get('admin','/privado',b)).funcoes.includes('atendente'));
  }finally{await fechar();await rm(dir,{recursive:true,force:true});}
});

test('webhook consulta o sandbox pelo ID assinado e valida valores, destinatário, repetição e ordem',async()=>{
  const agora=()=>1700000000000, segredo='segredo-ficticio-usado-apenas-neste-teste', token='TEST-ficticio',
    id='123', recebedor='321', reqId='request-teste', referencia=randomUUID(), ts=String(agora()/1000);
  const assinatura=createHmac('sha256',segredo).update('id:'+id+';request-id:'+reqId+';ts:'+ts+';').digest('hex');
  const headers={'x-request-id':reqId,'x-signature':'ts='+ts+',v1='+assinatura};
  let chamadas=0;
  const g=checkoutMercadoPago({token,segredo,recebedor,origem:'https://sandbox.example.test',agora,
    requisitar:async (url,opt)=>{
      chamadas++;
      if(url.endsWith('/checkout/preferences')){
        const p=JSON.parse(opt.body);
        assert.equal(p.external_reference,referencia);
        assert.ok(Date.parse(p.expiration_date_to)>Date.parse(p.expiration_date_from));
        assert.equal(new URL(p.notification_url).pathname,'/api/pagamentos/mercadopago');
        assert.equal(p.items[0].unit_price,2.49);
        return Response.json({init_point:'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=ficticio',collector_id:recebedor});
      }
      assert.equal(url,'https://api.mercadopago.com/v1/payments/'+id);
      return Response.json({id,external_reference:referencia,status:'approved',live_mode:false,collector_id:recebedor,
        transaction_amount:2.49,currency_id:'BRL',date_last_updated:new Date(agora()).toISOString(),payment_method_id:'pix'});
    }});
  const url=new URL('https://sandbox.example.test?data.id='+id), corpo={live_mode:false,type:'payment',data:{id}};
  await assert.rejects(()=>g.verificar(url,{...headers,'x-signature':'invalida'},corpo),{code:'webhookInvalido'});
  assert.equal(chamadas,0);
  assert.equal((await g.verificar(url,headers,corpo)).valor,249);
  assert.match(await g.criar({id:referencia,produto:'moedas-50',nome:'Moedas',valor:249,metodo:'pix',criado:agora(),expira:agora()+60000}),/pref_id=ficticio/);
  const carteira={saldo:0,limiteBazaar:10000,transacoes:[]}, a={id:'conta-testes'}, estado={};
  let falhar=false;
  const service=criarCheckoutPortal({estado,auth:{contas:new Map([[a.id,a]])},economia:{carteira:()=>carteira,catalogo:()=>
    [{id:'moedas-50',nome:'Moedas',precoCentavos:249,moedas:50}]},gateway:simuladorCheckout(),agora,
    gravar:()=>{if(falhar)throw Error('falha de persistência');},avisar:()=>()=>{},eventoAtivo:()=>false});
  const p=await service.criar(a,{chave:randomUUID(),produto:'moedas-50',metodo:'pix',valor:249});
  const n={id:'gateway-teste',referencia:p.id,metodo:'pix',moeda:'BRL',status:'aprovado',valor:249,atualizado:100};
  assert.throws(()=>service.aplicar({...n,valor:1}),{code:'pagamentoInvalido'});
  falhar=true;assert.throws(()=>service.aplicar(n),/persistência/);
  assert.equal(carteira.saldo,0);
  falhar=false;service.aplicar(n);service.aplicar(n);service.aplicar({...n,status:'aguardando',atualizado:99});
  assert.equal(carteira.saldo,50);
  service.aplicar({...n,status:'estornado',atualizado:102});service.aplicar(n);
  assert.equal(carteira.saldo,0);
  assert.equal(carteira.transacoes.length,2);
});

test('BFF encaminha o webhook assinado e salva uma única entrega mesmo após reiniciar',async()=>{
  const pasta=await mkdtemp(join(tmpdir(),'dbz-webhook-'));
  const segredo='segredo-da-fixture-do-webhook', token='TEST-fixture', recebedor='456';
  let jogo,site,pagamento,pedido;
  async function abrir(){
    jogo=await createGameServer({port:0,dataDir:pasta,ambiente:'development',configuracaoCheckout:{
      token,segredo,recebedor,origem:'https://sandbox.example.test',
      requisitar:async url=>url.endsWith('/checkout/preferences')?
        Response.json({init_point:'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=fixture',collector_id:recebedor}):
        Response.json(pagamento)
    }});
    site=criarServidorSite({jogo:'http://127.0.0.1:'+jogo.port});
    site.listen(0,'127.0.0.1');await once(site,'listening');
  }
  async function fechar(){
    if(site){await new Promise(resolve=>site.close(resolve));site=null;}
    if(jogo){await jogo.close();jogo=null;}
  }
  const base=()=> 'http://127.0.0.1:'+site.address().port;
  async function avisar(assinada=true){
    const id=String(pagamento.id), reqId='fixture-'+randomUUID(), ts=Math.floor(Date.now()/1000);
    const assinatura=createHmac('sha256',segredo).update('id:'+id+';request-id:'+reqId+';ts:'+ts+';').digest('hex');
    return fetch(base()+'/api/pagamentos/mercadopago?type=payment&data.id='+id,{method:'POST',
      headers:{'Content-Type':'application/json','x-request-id':reqId,'x-signature':'ts='+ts+',v1='+(assinada?assinatura:'invalid')},
      body:JSON.stringify({live_mode:false,type:'payment',data:{id}})});
  }
  try{
    await abrir();
    const a=await jogo.autenticacao.registrar({usuario:'checkout_webhook_qa',senha:'CheckoutWebhook!3100'},'teste');
    const r=await fetch(base()+'/api/central/pedidos/acao',{method:'POST',headers:{
      Cookie:'dbi_portal_session='+a.token,'Content-Type':'application/json',Origin:base()},
      body:JSON.stringify({acao:'criar',chave:randomUUID(),produto:'moedas-50',valor:249,metodo:'pix'})});
    pedido=await r.json();
    assert.equal(r.status,200,JSON.stringify(pedido));
    const atual=Date.now();
    pagamento={id:111,live_mode:false,currency_id:'BRL',collector_id:recebedor,external_reference:pedido.id,
      status:'approved',payment_method_id:'pix',transaction_amount:2.49,date_last_updated:new Date(atual).toISOString()};
    assert.equal((await avisar(false)).status,401);
    assert.deepEqual((await Promise.all([avisar(),avisar()])).map(x=>x.status),[200,200]);
    const w=()=>jogo.economiaPremium.carteira(jogo.autenticacao.contas.get(a.conta.id));
    assert.equal(w().saldo,50);
    await fechar();await abrir();
    assert.equal((await avisar()).status,200);
    assert.equal(w().saldo,50);
    pagamento={...pagamento,status:'pending',date_last_updated:new Date(atual-2000).toISOString()};
    assert.equal((await avisar()).status,200);
    assert.equal(w().saldo,50);
    pagamento={...pagamento,status:'refunded',date_last_updated:new Date(atual+2000).toISOString()};
    assert.equal((await avisar()).status,200);
    assert.equal(w().saldo,0);
  }finally{await fechar();await rm(pasta,{recursive:true,force:true});}
});
