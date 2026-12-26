import { cpus, totalmem, availableParallelism, platform, release, tmpdir } from 'node:os';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { setTimeout as espera } from 'node:timers/promises';
import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';
import { MERCHANT, areaPorId } from '../public/shared/nucleo/config.mjs';

const alvo=(x)=>/^\d+$/.test(x)?Number(x):NaN;
const numeros=(process.argv[2]??'10,50,100,250,500,1000').split(',').map(alvo);
const segundos=alvo(process.argv[3]??'8');
if(numeros.some((n,i)=>!Number.isSafeInteger(n)||n<2||n>1000||(i>0&&n<=numeros[i-1]))||segundos<5||segundos>120)
  throw Error('Use patamares crescentes de 2 a 1000 e duração de 5 a 120 segundos.');
const arquivo=process.argv[4]?resolve(process.argv[4]):null;
const senha=randomUUID();
const host='127.0.0.1';
const fmt=n=>Math.round(n*100)/100;
const perc=(valores,p)=>valores.length?fmt([...valores].sort((a,b)=>a-b)[Math.ceil(p*valores.length)-1]):null;

async function patamar(n,pasta) {
  await mkdir(pasta);
  const jogo=await createGameServer({port:0,host,dataDir:pasta,ambiente:'development',permitirAtalhoDev:false});
  const base='http://'+host+':'+jogo.port;
  const site=criarServidorSite({jogo:base});
  site.listen(0,host);await once(site,'listening');
  const portal='http://'+host+':'+site.address().port;
  const clientes=[],latencias={},codigos={},acoes={},erros=[],esperados=[];
  let recebidos=0,frames=0,desconexoes=0,wsErros=0,medindo=false;
  const inventario=()=>process.memoryUsage().rss;
  const ciclo=[];
  const cpu=process.cpuUsage();
  const inicio=performance.now();
  let janela=null;
  async function req(nome,path,ator,dados,origem=base){
    const t=performance.now();
    try{
      const r=await fetch(origem+path,{signal:AbortSignal.timeout(12000),method:dados?'POST':'GET',
        headers:{...(ator&&{Authorization:'Bearer '+ator.token}),
          ...(dados&&{'Content-Type':'application/json'})},body:dados?JSON.stringify(dados):undefined});
      const d=await r.json();
      (latencias[nome]??=[]).push(performance.now()-t);
      codigos[nome+':'+r.status]=(codigos[nome+':'+r.status]??0)+1;
      if(!r.ok)erros.push(nome+' '+r.status);
      else if(d.ok===false)esperados.push(nome);
      else acoes[nome]=(acoes[nome]??0)+1;
      return d;
    }catch(e){erros.push(nome+' '+e.name);return null;}
  }
  async function emLotes(itens,fn){
    for(let i=0;i<itens.length;i+=16)await Promise.all(itens.slice(i,i+16).map(fn));
  }
  try {
    // A carga é executada apenas contra os dois servidores loopback que acabamos de subir.
    // Uma pequena amostra usa scrypt e login real; o restante recebe sessões sintéticas independentes.
    const amostra=await jogo.autenticacao.registrar({usuario:'carga_modelo',senha},'fixture');
    const modelo=app=>app.autenticacao.contas.get(amostra.conta.id);
    const hunt='terra-montanhas', zona=areaPorId(hunt);
    if(!zona)throw Error('A hunt de carga não está configurada.');
    for(let i=0;i<n;i++){
      const a={...structuredClone(modelo(jogo)),id:randomUUID(),usuario:'carga_'+i,personagens:[],teste:true};
      jogo.autenticacao.contas.set(a.id,a);
      const c=jogo.autenticacao.criarPersonagem(a,{nome:'Carga '+i,vocacao:'goku'});
      Object.assign(c.save,{level:12,zeni:1200,inventory:{food:30,ki:35,seed15:8},setInicialProcessado:true});
      const token=i<Math.min(n,4)?null:jogo.autenticacao.novaSessao(a,'jogo',false);
      clientes.push({a,c,token,i});
    }
    // Mede login HTTP real inclusive o Set-Cookie, em vez de derivar senhas de centenas de fixtures.
    for(const c of clientes.filter(c=>!c.token)){
      const t=performance.now();
      const r=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({usuario:c.a.usuario,senha})});
      (latencias.login??=[]).push(performance.now()-t);
      codigos['login:'+r.status]=(codigos['login:'+r.status]??0)+1;
      c.token=r.headers.get('set-cookie')?.match(/^dbi_session=([a-f0-9]{64});/)?.[1];
      if(!r.ok||!c.token)throw Error('Falha no login da amostra: '+r.status);
      await r.arrayBuffer();
      acoes.login=(acoes.login??0)+1;
    }
    await emLotes(clientes,async c=>{
      await req('selecionar','/api/auth/selecionar',c,{id:c.c.id});
      const r=await req('entrar','/api/auth/entrar',c,{});
      c.p=jogo.game.players.get(r?.playerId);
      if(!c.p)throw Error('Não foi possível carregar um personagem de teste.');
    });
    await emLotes(clientes,async c=>{
      const ws=new WebSocket('ws://'+host+':'+jogo.port+'/ws',{headers:{Authorization:'Bearer '+c.token}});
      c.ws=ws;
      ws.addEventListener('message',e=>{
        if(!medindo)return;
        frames++;recebidos+=Buffer.byteLength(e.data);
      });
      ws.addEventListener('error',()=>{if(medindo)wsErros++;});
      ws.addEventListener('close',()=>{if(medindo)desconexoes++;});
      await new Promise((ok,erro)=>{
        const t=setTimeout(()=>erro(Error('Timeout ao conectar WebSocket local.')),12000);
        ws.addEventListener('open',()=>{clearTimeout(t);ok();},{once:true});
        ws.addEventListener('error',()=>{clearTimeout(t);erro(Error('Falha no WebSocket local.'));},{once:true});
      });
    });
    const mercado=clientes.slice(0,2), [,comprador]=mercado;
    Object.assign(comprador.p,MERCHANT);
    const oferta=await req('anunciar','/api/action',mercado[0],{type:'mercadoAnunciar',item:'food',quantidade:1,preco:30});
    if(oferta?.id)await req('comprar','/api/action',comprador,{type:'mercadoComprar',id:oferta.id,quantidade:1});
    // A geometria é estática; posicionar os personagens é preparação controlada do teste.
    // O tick normal cria cada cópia ao detectar a entrada e mantém seu respawn e Auto Hunt.
    const cidade=jogo.game.players.get(clientes[0].p.id);
    Object.assign(comprador.p,{planet:cidade.planet,area:cidade.area,x:cidade.x+8,y:cidade.y});
    const cacadores=clientes.filter(c=>c.i>=2&&c.i%3===0);
    for(const c of cacadores){
      const primeiro=jogo.game.moldesHunt.get(hunt)?.[0];
      if(!primeiro)throw Error('Molde da hunt indisponível.');
      Object.assign(c.p,{planet:zona.planet,area:hunt,x:primeiro.x+20,y:primeiro.y,autoHunt:true});
    }
    await espera(300);
    jogo.monitor.medirCpu();const cpuJanela=process.cpuUsage(),tJanela=performance.now();
    let movimento=0;
    medindo=true;
    janela=setInterval(()=>{
      movimento++;
      for(const c of clientes){
        if(c.ws.readyState!==WebSocket.OPEN||c.p.autoHunt)continue;
        c.ws.send(JSON.stringify({t:'input',x:(movimento+c.i)%16<8?.8:-.8,y:0}));
      }
      ciclo.push(inventario());
    },150);
    const trabalho=(async()=>{
      const chater=clientes.find(c=>!c.p.autoHunt);
      await req('chat','/api/action',chater,{type:'chat',canal:'local',texto:'Teste de carga local'});
      await Promise.all(cacadores.slice(0,16).map(c=>{
        c.p.hp=Math.min(c.p.hp,Math.floor(c.p.stats.hp*.65));
        return req('habilidade','/api/action',c,{type:'skill',skill:'heal'});
      }));
      for(let i=0;i<segundos;i+=2){
        await Promise.all([
          req('rankings','/api/comunidade/ranking?categoria=nivel',null,null,portal),
          req('mercado','/api/operacoes/mercado',null,null,portal),
          req('portal','/api/status',null,null,portal)
        ]);
        await espera(1800);
      }
    })();
    await espera(segundos*1000);
    clearInterval(janela);janela=null;medindo=false;
    const wall=performance.now()-tJanela,uso=process.cpuUsage(cpuJanela);
    jogo.monitor.medirCpu();
    await trabalho;
    const m=jogo.monitor.medir(),instancias=jogo.game.metricasInstancias();
    return {
      n,cacadores:cacadores.length,online:jogo.sessions.size,instancias,acoes,codigos,
      abates:cacadores.reduce((total,c)=>total+c.p.kills,0),
      segundos:fmt(wall/1000),totalS:fmt((performance.now()-inicio)/1000),cpuUmNucleoPct:fmt((uso.user+uso.system)/(wall*10)),
      rssInicioMiB:fmt((ciclo[0]??inventario())/1048576),rssMaxMiB:fmt(Math.max(inventario(),...ciclo)/1048576),
      rssFimMiB:fmt((ciclo.at(-1)??inventario())/1048576),redeWebSocketMiB:fmt(recebidos/1048576),frames,desconexoes,wsErros,
      erros,recusasDeRegra:esperados,latenciaP95Ms:Object.fromEntries(Object.entries(latencias).map(([k,v])=>[k,perc(v,.95)])),
      monitor:m,tempoCpuTotalMs:fmt((process.cpuUsage(cpu).system+process.cpuUsage(cpu).user)/1000)
    };
  }finally{
    if(janela)clearInterval(janela);
    medindo=false;
    for(const c of clientes)c.ws?.close();
    await new Promise(ok=>site.close(ok));
    await jogo.close();
  }
}

const raiz=await mkdtemp(join(tmpdir(),'dbz-fase6-carga-'));
const resultado={quando:new Date().toISOString(),ambiente:{node:process.version,sistema:platform()+' '+release(),
  cpu:cpus()[0]?.model,cpus:availableParallelism(),ramGiB:fmt(totalmem()/2**30),transporte:'WebSocket e HTTP em loopback',
  observacao:'Cliente, portal e jogo no mesmo processo de benchmark. O consumo inclui o gerador.'},
  pastaDados:raiz,segundos,patamares:[]};
for(const n of numeros){
  try{
    const r=await patamar(n,join(raiz,String(n)));
    resultado.patamares.push(r);
    console.log(JSON.stringify({n,frames:r.frames,rssMaxMiB:r.rssMaxMiB,simulacaoP95:r.monitor.simulacaoMs.p95,
      eventLoopP95:r.monitor.eventLoopP95Ms,erros:r.erros.length,desconexoes:r.desconexoes}));
    if(r.monitor.simulacaoMs.p95>120||r.monitor.eventLoopP95Ms>250||r.erros.length>Math.max(4,n*.05)){
      resultado.parada='O teste encerrou novos aumentos ao ultrapassar o critério de proteção local.';break;
    }
  }catch(e){resultado.parada='Patamar '+n+': '+e.message;console.error(resultado.parada);break;}
  if(arquivo)await writeFile(arquivo,JSON.stringify(resultado,null,2)+'\n');
}
if(arquivo)await writeFile(arquivo,JSON.stringify(resultado,null,2)+'\n');
if(!resultado.patamares.length)process.exitCode=1;
