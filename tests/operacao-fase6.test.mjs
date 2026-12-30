import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';
import { criarTransporte, estadoDaManutencao } from '../server/operacao.mjs';
import { carregarMfa } from '../server/mfa-admin.mjs';
import { Armazenamento } from '../server/armazenamento.mjs';
import { criarBackup, inventarioSQLite, restaurarBackup } from '../ferramentas/backup-jogo.mjs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';

const raizTemporaria=()=>mkdtemp(join(tmpdir(),'dbz-opa6-'));
const segredoTeste='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
const senha='Fase6ApenasTeste!3100';
function otpTeste(agora){
  const c=Buffer.alloc(8);c.writeBigUInt64BE(BigInt(Math.floor(agora/30000)));
  const h=createHmac('sha1','12345678901234567890').update(c).digest();
  return String((h.readUInt32BE(h.at(-1)&15)&0x7fffffff)%1000000).padStart(6,'0');
}
const base=app=>'http://127.0.0.1:'+app.port;
async function req(app,rota,d=null,token=null){
  const r=await fetch(base(app)+rota,{method:d?'POST':'GET',
    headers:{...(d&&{'Content-Type':'application/json'}),...(token&&{Authorization:'Bearer '+token})},body:d?JSON.stringify(d):undefined});
  return {status:r.status,d:await r.json(),token:r.headers.get('set-cookie')?.match(/=([a-f0-9]{64});/)?.[1]};
}

test('TOTP usa vetor de referência, bloqueia senha sozinha e não aceita o mesmo passo após reiniciar',async()=>{
  const dir=await raizTemporaria(), conf=join(dir,'totp-teste.json');
  let app;
  try{
    app=await createGameServer({port:0,dataDir:dir,ambiente:'production'});
    const r=await app.autenticacao.registrar({usuario:'admin_operacao_qa',senha},'fixture');
    r.conta.administrador=true;
    assert.equal((await req(app,'/api/central/admin/privado',null,r.token)).status,401);
    assert.equal((await req(app,'/api/auth/login',{usuario:r.conta.usuario,senha})).d.error,'mfaNaoConfigurado');
    await app.close();
    const verificar=carregarMfa({[r.conta.id]:segredoTeste});
    assert.deepEqual(verificar(r.conta,'287082',59000),{configurado:true,passo:1});
    await writeFile(conf,JSON.stringify({[r.conta.id]:segredoTeste}));
    const config={port:0,dataDir:dir,ambiente:'production',arquivoMfa:conf};
    app=await createGameServer(config);
    let agora=Date.now();
    app.autenticacao.agora=()=>agora;
    assert.equal((await req(app,'/api/auth/login',{usuario:r.conta.usuario,senha})).d.error,'mfaCodigoInvalido');
    const d={usuario:r.conta.usuario,senha,otp:otpTeste(agora)};
    const acesso=await req(app,'/api/auth/login',d);
    assert.equal(acesso.status,200,JSON.stringify(acesso.d));
    const privado=await req(app,'/api/central/admin/privado',null,acesso.token);
    assert.ok(privado.d.funcoes.includes('administrador'));
    assert.equal(typeof privado.d.metricas['Operação do servidor'].eventLoopP95Ms,'number');
    assert.equal((await req(app,'/api/auth/login',d)).d.error,'mfaCodigoInvalido');
    await app.close();
    app=await createGameServer(config);
    app.autenticacao.agora=()=>agora;
    assert.equal((await req(app,'/api/central/admin/privado',null,acesso.token)).status,401);
    assert.equal((await req(app,'/api/auth/login',d)).d.error,'mfaCodigoInvalido');
    agora+=30000;
    assert.equal((await req(app,'/api/auth/login',{...d,otp:otpTeste(agora)})).status,200);
  }finally{if(app?.server.listening)await app.close();await rm(dir,{recursive:true,force:true});}
});

test('manutenção mantém o portal disponível, salva o personagem e bloqueia novos acessos ao jogo',async()=>{
  const dir=await raizTemporaria();
  let app,site;
  try{
    app=await createGameServer({port:0,dataDir:dir,ambiente:'development'});
    const a=await app.autenticacao.registrar({usuario:'jogador_operacao_qa',senha},'fixture');
    const c=app.autenticacao.criarPersonagem(a.conta,{nome:'Jogador Operacao'});
    assert.equal((await req(app,'/api/auth/selecionar',{id:c.id},a.token)).status,200);
    const entrou=await req(app,'/api/auth/entrar',{},a.token);
    assert.equal(entrou.status,200);
    app.game.players.get(entrou.d.playerId).zeni=321;
    site=criarServidorSite({jogo:base(app)});site.listen(0,'127.0.0.1');await once(site,'listening');
    const portal='http://127.0.0.1:'+site.address().port;
    const t=Date.now(), m={titulo:'Janela QA',inicio:new Date(t-100).toISOString(),fim:new Date(t+60000).toISOString(),bloquear:true};
    assert.equal(estadoDaManutencao([m],t-500).ativa,false);
    await writeFile(join(dir,'manutencoes-site.json'),JSON.stringify([m]));
    for(let i=0;i<80&&app.sessions.size;i++)await new Promise(ok=>setTimeout(ok,100));
    assert.equal(app.sessions.size,0);
    assert.equal((await req(app,'/api/ready')).status,503);
    assert.equal((await req(app,'/api/auth/login',{usuario:a.conta.usuario,senha})).d.error,'manutencao');
    assert.equal((await (await fetch(portal+'/api/status')).json()).manutencao.bloqueiaSessoes,true);
    assert.equal((await fetch(portal)).status,200);
    assert.equal(c.save.zeni,321);
  }finally{
    if(site)await new Promise(ok=>site.close(ok));
    if(app?.server.listening)await app.close();
    await rm(dir,{recursive:true,force:true});
  }
});

test('backup consistente restaura contas, inventário, dinheiro e registros num jogo isolado',async()=>{
  const raiz=await raizTemporaria(), dir=join(raiz,'origem'), copia=join(raiz,'backup'), volta=join(raiz,'restaurado');
  await mkdir(dir);
  let app;
  try{
    app=await createGameServer({port:0,dataDir:dir,ambiente:'development',checkoutDemonstracao:true});
    const a=await app.autenticacao.registrar({usuario:'backup_integracao',senha},'fixture');
    const c=app.autenticacao.criarPersonagem(a.conta,{nome:'Sobrevivente QA'});
    Object.assign(c.save,{level:40,inventory:{food:10},deposito:[{item:'food',qty:10}],zeni:625,setInicialProcessado:true});
    const ordem=await req(app,'/api/central/pedidos/acao',{acao:'criar',produto:'moedas-250',valor:990,metodo:'pix',
      chave:'00000000-0000-4000-8000-000000000001'},a.token);
    assert.equal(ordem.status,200);
    assert.equal((await req(app,'/api/central/pedidos/acao',{acao:'simular',pedido:ordem.d.id,status:'aprovado'},a.token)).status,200);
    const oferta=await req(app,'/api/operacoes/mercado/acao',{operacao:'anunciar',personagem:c.id,item:'food',quantidade:3,preco:10,
      chave:'00000000-0000-4000-8000-000000000002'},a.token);
    assert.equal(oferta.status,200);
    await writeFile(join(dir,'entrada-conteudo.json'),'{"links":{}}\n');
    const b=await criarBackup(dir,copia);
    const r=await restaurarBackup(copia,volta);
    assert.deepEqual(r.inventario,b.inventario);
    assert.equal(r.inventario.pedidos,1);
    assert.equal(r.inventario.ofertas,1);
    assert.equal(r.inventario.personagens,1);
    assert.equal(inventarioSQLite(join(volta,'jogo.db')).hash,b.inventario.hash);
    await assert.rejects(()=>restaurarBackup(copia,dir),/EEXIST/);
    await app.close();
    app=await createGameServer({port:0,dataDir:volta,ambiente:'development',checkoutDemonstracao:true});
    const loja=await req(app,'/api/central/store/privado',null,a.token);
    assert.equal(loja.d.saldo,250);
    assert.equal((await req(app,'/api/central/pedidos/privado',null,a.token)).d.pedidos[0].status,'entregue');
    assert.equal(app.game.mercado.ofertas.get(oferta.d.id).quantidade,3);
    const char=app.autenticacao.contas.get(a.conta.id).personagens[0].save;
    assert.deepEqual([char.zeni,char.inventory.food,char.deposito[0].qty],[625,10,7]);
  }finally{if(app?.server.listening)await app.close();await rm(raiz,{recursive:true,force:true});}
});

test('volume gerenciado recusa outro ambiente e impede dois escritores',async()=>{
  const dir=await raizTemporaria();
  try{
    const db=new Armazenamento(dir,{ambienteGerenciado:'production'});
    try{
      assert.throws(()=>new Armazenamento(dir,{ambienteGerenciado:'production'}),/escritor/);
      assert.throws(()=>new Armazenamento(dir,{ambienteGerenciado:'staging'}),/outro ambiente/);
    }finally{db.fechar();}
    new Armazenamento(dir,{ambienteGerenciado:'production'}).fechar();
    const proxy=criarTransporte({segredo:'configuracao-de-teste-com-mais-de-32-caracteres'});
    const req={headers:{'x-dbz-client-ip':'203.0.113.7','x-forwarded-proto':'https'},socket:{remoteAddress:'127.0.0.1'}};
    assert.equal(proxy.ip(req),'127.0.0.1');
    assert.equal(proxy.https(req),false);
    req.headers['x-dbz-proxy']='configuracao-de-teste-com-mais-de-32-caracteres';
    assert.equal(proxy.ip(req),'203.0.113.7');
    assert.equal(proxy.https(req),true);
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('registro abre novo canal com a lotação configurada, e índice não muda visibilidade da hunt',()=>{
  const g=new Game({capacidadeCidade:2});
  const a=g.addPlayer('a','A'),b=g.addPlayer('b','B'),c=g.addPlayer('c','C');
  for(const p of [a,b,c])Object.assign(p,{planet:'terra',area:null,connected:true});
  g.sincronizarCidades();
  assert.equal(a.instanciaCidade,b.instanciaCidade);
  assert.notEqual(c.instanciaCidade,b.instanciaCidade);
  assert.equal(g.metricasInstancias().canais,2);
  for(const p of [a,b]){
    g.levar(p,lugar('terra-montanhas'));
    g.garantirInstancia(p,p.area);
  }
  const normal=g.snapshot(a.id).mobs, indexado=g.snapshot(a.id,0,g.indiceDeVisibilidade()).mobs;
  assert.ok(normal.length>0);
  assert.deepEqual(indexado,normal);
  assert.ok(g.snapshot(b.id).mobs.every(m=>!indexado.some(x=>x.id===m.id)));
});
