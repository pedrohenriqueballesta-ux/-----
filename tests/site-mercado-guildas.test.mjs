import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';
import { Armazenamento } from '../server/armazenamento.mjs';
import { MERCHANT } from '../public/shared/nucleo/config.mjs';

test('Portal e jogo compartilham reservas, compras, preços, guildas e permissões no SQLite', async () => {
  const dir=await mkdtemp(join(tmpdir(),'dbz-mercado-guildas-'));
  const senha='MercadoGuildas!3100';
  let app, site;
  async function abrir(){
    app=await createGameServer({port:0,dataDir:dir,ambiente:'development',bazaarDemonstracao:true});
    site=criarServidorSite({jogo:'http://127.0.0.1:'+app.port});
    site.listen(0,'127.0.0.1');
    await once(site,'listening');
  }
  async function fechar(){
    if(site){await new Promise(resolve=>site.close(resolve));site=null;}
    if(app){await app.close();app=null;}
  }
  async function req(path,a,d,jogo=false){
    const base='http://127.0.0.1:'+(jogo?app.port:site.address().port);
    const r=await fetch(base+path,{method:d?'POST':'GET',headers:{
      ...(a&&{Cookie:(jogo?'dbi_session=':'dbi_portal_session=')+a.token}),
      ...(d&&{Origin:base,'Content-Type':'application/json'})
    },body:d?JSON.stringify(d):undefined});
    return {status:r.status,d:await r.json()};
  }
  const op=(area,a,operacao,d={})=>req('/api/operacoes/'+area+'/acao',a,{operacao,personagem:a.id,chave:randomUUID(),...d});
  const mercado=(a,operacao,d)=>op('mercado',a,operacao,d);
  const guilda=(a,operacao,d)=>op('guildas',a,operacao,d);
  const privado=(a,area='mercado')=>req('/api/operacoes/'+area+'/privado?personagem='+a.id,a);
  const publicas=(area,q='')=>req('/api/operacoes/'+area+q);
  const game=(a,d,rota='/api/action')=>req(rota,a,d,true);
  const personagem=a=>app.autenticacao.contas.get(a.conta).personagens.find(c=>c.id===a.id);
  const ok=r=>{assert.equal(r.d.ok,true,JSON.stringify(r));return r.d;};
  async function criar(usuario,nome,zeni=1000){
    const r=await app.autenticacao.registrar({usuario,senha},'qa-'+usuario);
    const c=app.autenticacao.criarPersonagem(r.conta,{nome,vocacao:'goku'});
    Object.assign(c.save,{level:80,zeni,inventory:{food:10},deposito:[{item:'food',qty:10}],equipamentos:{},setInicialProcessado:true});
    app.economiaPremium.carteira(r.conta).saldo=1000;
    return {id:c.id,token:r.token,conta:r.conta.id,mercadoId:c.save.mercadoId};
  }
  async function entrar(a){
    assert.equal((await game(a,{id:a.id},'/api/auth/selecionar')).status,200);
    assert.equal((await game(a,{},'/api/auth/entrar')).status,200);
    const p=[...app.game.players.values()].find(p=>p.personagemId===a.id);
    Object.assign(p,MERCHANT);
    return p;
  }
  try {
    await abrir();
    const [v,b,c,admin]=await Promise.all([criar('merc_vend_qa','Vendedor QA'),criar('merc_comp_qa','Comprador QA'),
      criar('merc_sem_qa','Candidato QA',1),criar('merc_admin_qa','Moderador QA')]);
    app.autenticacao.contas.get(admin.conta).administrador=true;
    const oferta=ok(await mercado(v,'anunciar',{item:'food',quantidade:2,preco:50})).id;
    assert.equal(personagem(v).save.inventory.food,10);
    assert.equal(personagem(v).save.deposito[0].qty,8);
    assert.deepEqual((await privado(v)).d.estoque.map(e=>[e.item.id,e.origem,e.quantidade]),[['food','deposito',8]]);
    assert.equal((await publicas('mercado','?q=presunto')).d.linhas[0].id,oferta);
    const r=(await req('/api/bazaar/privado?personagem='+v.id,v)).d;
    const anuncio=await req('/api/bazaar/publicar',v,{personagem:v.id,chave:randomUUID(),senha,modalidade:'direta',valor:250,
      horas:1,fotoVersao:r.fotoVersao,taxaEsperada:r.config.taxa,comissaoEsperada:r.config.comissaoBps});
    assert.equal(anuncio.d.error,'vinculoMercado');
    const p=await entrar(b);
    assert.ok((await req('/api/mercado',b,null,true)).d.ofertas.some(o=>o.id===oferta));
    ok(await game(b,{type:'mercadoComprar',id:oferta,quantidade:2}));
    assert.equal(p.inventory.food,10);
    assert.equal(p.deposito[0].qty,12,'a compra no jogo cai no Depot');
    assert.equal((await mercado(b,'anunciar',{item:'food',quantidade:1,preco:32})).d.error,'personagemEmJogo');
    const jogoOferta=ok(await game(b,{type:'mercadoAnunciar',item:'food',quantidade:1,preco:32})).id;
    assert.equal((await publicas('mercado','?oferta='+jogoOferta)).d.unitario,32);
    assert.match((await mercado(c,'comprar',{id:jogoOferta,quantidade:1,precoEsperado:32})).d.reason,/insuficiente/);
    assert.equal((await game(b,{},'/api/auth/voltar')).status,200);
    const compra={id:jogoOferta,quantidade:1,precoEsperado:32,chave:randomUUID()};
    const original=Armazenamento.prototype.salvar;
    let falhou=false;
    Armazenamento.prototype.salvar=function(estado,...args){
      if(!falhou&&estado.__mercado.historico.some(h=>h.id===jogoOferta&&h.tipo==='compra')){
        falhou=true;
        throw Error('falha antes do commit');
      }
      return original.call(this,estado,...args);
    };
    try{
      assert.equal((await mercado(v,'comprar',compra)).d.error,'persistenciaOperacao');
      assert.equal(personagem(v).save.inventory.food,10);
      assert.ok(app.game.mercado.ofertas.has(jogoOferta));
    }finally{Armazenamento.prototype.salvar=original;}
    const cliques=await Promise.all([mercado(v,'comprar',compra),mercado(v,'comprar',compra),mercado(v,'comprar',{...compra,chave:randomUUID()})]);
    assert.equal(cliques.filter(x=>x.status===200).length,2);
    assert.equal(personagem(v).save.inventory.food,10);
    assert.equal(personagem(v).save.deposito[0].qty,9,'a compra no site cai no Depot');
    assert.equal(personagem(v).save.zeni,968);
    assert.equal((await privado(b)).d.credito,32);
    const f=(await req('/api/bazaar/privado?personagem='+c.id,c)).d;
    const bloqueado=ok(await req('/api/bazaar/publicar',c,{personagem:c.id,chave:randomUUID(),senha,modalidade:'direta',valor:250,
      horas:1,fotoVersao:f.fotoVersao,taxaEsperada:f.config.taxa,comissaoEsperada:f.config.comissaoBps}));
    assert.equal((await mercado(c,'anunciar',{item:'food',quantidade:1,preco:5})).d.error,'bloqueioBazaar');
    ok(await req('/api/bazaar/cancelar',c,{id:bloqueado.id,revisao:1,chave:randomUUID(),senha}));
    const historico=(await publicas('mercado','?item=food&dias=30')).d;
    assert.equal(historico.quantidade,3);
    assert.equal(historico.media,44);
    assert.doesNotMatch(JSON.stringify(historico.ultimas),/vendedor|conta|personagem/i);
    const reserva=ok(await mercado(v,'anunciar',{item:'food',quantidade:2,preco:80,dias:7})).id;
    ok(await mercado(v,'cancelar',{id:reserva}));
    const vencida=ok(await mercado(c,'anunciar',{item:'food',quantidade:2,preco:80,dias:1})).id;
    app.game.mercado.ofertas.get(vencida).expiraEm=Date.now()-1000;
    assert.equal((await publicas('mercado','?oferta='+vencida)).status,404);
    assert.equal((await privado(c)).d.ofertas[0].expirada,true);
    ok(await mercado(c,'cancelar',{id:vencida}));
    assert.equal(personagem(c).save.deposito[0].qty,10,'o anúncio vencido volta para o Depot');
    assert.equal(personagem(v).save.deposito[0].qty,9);
    ok(await mercado(v,'receber'));

    ok(await guilda(v,'criar',{nome:'Guarda do Portal',sigla:'GQA',descricao:'Grupo QA',emblema:'★',requisito:70}));
    const id=(await publicas('guildas','?q=guarda')).d.linhas[0].id;
    ok(await guilda(c,'solicitar',{guilda:id}));
    assert.equal((await privado(c,'guildas')).d.solicitacoes[0].id,id);
    await entrar(v);
    assert.equal((await game(v,{aba:'guilda'},'/api/hud')).d.atual.solicitacoes[0].id,c.mercadoId);
    ok(await game(v,{aba:'guilda',operacao:'responderSolicitacao',alvo:c.mercadoId,aceitar:true},'/api/hud'));
    assert.equal((await privado(c,'guildas')).d.atual.cargo,'membro');
    assert.equal((await privado(c,'guildas')).d.respostas[0].aceitou,true);
    assert.equal((await guilda(c,'cargo',{guilda:id,alvo:v.mercadoId,cargo:'vice',senha})).status,409);
    assert.equal((await guilda(v,'cargo',{guilda:id,alvo:c.mercadoId,cargo:'oficial'})).d.error,'senhaAtualInvalida');
    ok(await guilda(v,'cargo',{guilda:id,alvo:c.mercadoId,cargo:'oficial',senha}));
    ok(await guilda(v,'transferir',{guilda:id,alvo:c.mercadoId,senha}));
    assert.equal((await game(v,{aba:'guilda'},'/api/hud')).d.atual.cargo,'vice');
    personagem(c).privacidadePortal={perfil:false,online:false,equipamentos:false,medalhas:false};
    const ficha=(await publicas('guildas','?id='+id)).d;
    assert.equal(ficha.lider,null);
    assert.equal(ficha.membros.find(m=>m.cargo==='lider').nivel,null);
    assert.equal((await privado(v,'gestao')).status,403);
    ok(await op('gestao',v,'denunciar',{tipo:'guilda',alvo:id,texto:'Denúncia de demonstração'}));
    const relatorio=(await privado(admin,'gestao')).d;
    assert.equal(relatorio.denuncias.length,1);
    assert.ok(relatorio.auditoria.some(e=>e.operacao==='transferir'));
    ok(await op('gestao',admin,'pausar',{alvo:'mercado',ativo:true,senha}));
    assert.equal((await mercado(c,'anunciar',{item:'food',quantidade:1,preco:5})).d.error,'funcaoPausada');
    ok(await op('gestao',admin,'pausar',{alvo:'mercado',ativo:false,senha}));

    await fechar();
    await abrir();
    assert.equal(personagem(v).save.zeni,1068);
    assert.equal(personagem(v).save.inventory.food,10);
    assert.equal(personagem(c).save.inventory.food,10);
    assert.equal((await privado(b)).d.credito,32);
    assert.equal((await privado(c,'guildas')).d.atual.cargo,'lider');
    assert.equal((await publicas('mercado','?item=food&dias=1')).d.quantidade,3);
    ok(await mercado(v,'comprar',compra));
    assert.equal(personagem(v).save.inventory.food,10);
    assert.equal((await privado(admin,'gestao')).d.denuncias.length,1);
  }finally {
    await fechar();
    await rm(dir,{recursive:true,force:true});
  }
});
