import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { readFile, statfs, stat } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { resolve } from 'node:path';

export async function carregarAgenda(dir) {
  if(!dir)return [];
  const caminho=resolve(dir,'manutencoes-site.json');
  try {
    const dados=JSON.parse(await readFile(caminho,'utf8'));
    if(!Array.isArray(dados))throw Error('Agenda de manutenção inválida.');
    return dados.filter(m=>m&&typeof m.titulo==='string'&&Number.isFinite(Date.parse(m.inicio))&&Date.parse(m.fim)>Date.parse(m.inicio))
      .map(m=>({titulo:m.titulo.slice(0,120),descricao:typeof m.descricao==='string'?m.descricao.slice(0,500):undefined,
        inicio:m.inicio,fim:m.fim,bloquear:m.bloquear===true})).sort((a,b)=>Date.parse(a.inicio)-Date.parse(b.inicio));
  } catch(e){if(e.code==='ENOENT')return [];throw e;}
}

export function estadoDaManutencao(agenda,agora=Date.now()) {
  const m=agenda.find(t=>Date.parse(t.inicio)<=agora&&agora<Date.parse(t.fim))??agenda.find(t=>Date.parse(t.inicio)>agora);
  if(!m)return null;
  const {bloquear,...aviso}=m;
  return {...aviso,ativa:Date.parse(m.inicio)<=agora,bloqueiaSessoes:agenda.some(t=>t.bloquear&&Date.parse(t.inicio)<=agora&&agora<Date.parse(t.fim))};
}

const resumo=(lista)=> {
  if(!lista.length)return {amostras:0,p95:0,max:0};
  const v=[...lista].sort((a,b)=>a-b);
  return {amostras:v.length,p95:Math.round(v[Math.ceil(v.length*.95)-1]*100)/100,max:Math.round(v.at(-1)*100)/100};
};
function registrar(lista,n){
  if(lista.length>=1024)lista.shift();
  lista.push(n);
}
const hash=s=>createHash('sha256').update(s).digest();

// O back-end aceita identidade do cliente apenas do intermediário com segredo dedicado.
export function criarTransporte({segredo='',seguro=false}={}) {
  if(segredo&&Buffer.byteLength(segredo)<32)throw Error('O segredo do proxy deve ter pelo menos 32 bytes.');
  const esperado=segredo?hash(segredo):null;
  const proxyValido=req=>esperado&&typeof req.headers['x-dbz-proxy']==='string'&&timingSafeEqual(esperado,hash(req.headers['x-dbz-proxy']));
  return {
    https:req=>Boolean(req.socket.encrypted||seguro||proxyValido(req)&&req.headers['x-forwarded-proto']==='https'),
    ip:req=>{
      const enviada=req.headers['x-dbz-client-ip'];
      return proxyValido(req)&&typeof enviada==='string'&&isIP(enviada)?enviada:req.socket.remoteAddress||'local';
    }
  };
}

export function criarMonitorOperacional(dir) {
  const loop=monitorEventLoopDelay({resolution:20});loop.enable();
  const api=[],banco=[],simulacao=[],quadros=[];
  const inicio=performance.now();
  let disco=null,ultimoErroBanco=null,ultimaGravacao=null,errosApi=0,errosSimulacao=0,fechamentos=0,bytes=0;
  let cpu=process.cpuUsage(),cpuEm=performance.now(),cpuPorcento=0;
  async function medirDisco(){
    if(!dir)return;
    try{
      const [s,db,wal]=await Promise.all([statfs(dir),stat(resolve(dir,'jogo.db')),stat(resolve(dir,'jogo.db-wal')).catch(e=>{
        if(e.code==='ENOENT')return {size:0};throw e;
      })]);
      disco={livres:s.bavail*s.bsize,total:s.blocks*s.bsize,banco:db.size,wal:wal.size};
    }catch{disco=null;}
  }
  function medirCpu(){
    const agora=performance.now(), uso=process.cpuUsage(cpu);
    cpuPorcento=Math.round((uso.user+uso.system)*10/Math.max(1,agora-cpuEm))/100;
    cpu=process.cpuUsage();cpuEm=agora;
  }
  return {
    api(ms,status){registrar(api,ms);if(status>=500)errosApi++;},
    gravacao(ms,ok){registrar(banco,ms);if(ok){ultimaGravacao=Date.now();ultimoErroBanco=null;}else ultimoErroBanco=Date.now();},
    simulacao(ms){registrar(simulacao,ms);},
    broadcast(ms,n){registrar(quadros,ms);bytes+=n;},
    erroSimulacao(){errosSimulacao++;}, desconexao(){fechamentos++;},
    medirDisco, medirCpu, fechar(){loop.disable();},
    bancoPronto:()=>!dir||!ultimoErroBanco,
    medir(){
      const memoria=process.memoryUsage();
      return {uptimeS:Math.floor((performance.now()-inicio)/1000),cpuPorcentoUmNucleo:cpuPorcento,
        memoria:{rss:memoria.rss,heap:memoria.heapUsed},eventLoopP95Ms:Math.round(loop.percentile(95)/10000)/100,
        apiMs:resumo(api),errosApi,simulacaoMs:resumo(simulacao),broadcastMs:resumo(quadros),
        bancoMs:resumo(banco),ultimaGravacao,ultimoErroBanco,disco,errosSimulacao,fechamentos,bytes};
    }
  };
}
