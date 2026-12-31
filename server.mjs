import { atingiuMarcoCacador, atingiuMarcoChefeRaro, cruzouMarcoNivel } from './server/eventos/condecoracoes.mjs';
import { perfilPublicoServidor } from './server/perfil-publico.mjs';
import { LUA_DE_SANGUE, alternarLuaDeSangueTeste } from './public/shared/sistemas/lua-de-sangue.mjs';
import { COMANDOS_OBSERVACAO, comandoObservacao, observacaoPublica, operarObservacao } from './server/observacao-criadores.mjs';
import { Eventos } from './server/eventos/gerenciador.mjs';
import { EVENTO_TESTE, pessoaDosEventos, processarEventos } from './server/eventos/integracao.mjs';
import { mensagemEvento } from './public/render/hud/textos-atividades.mjs';
import {NovidadesMain} from './server/novidades-main.mjs';
import {vincularPasseConta} from './public/shared/sistemas/battle-pass.mjs';
import {previaDaily,resgatarDaily,vincularDailyReward} from './public/shared/sistemas/daily-reward.mjs';
import { acaoPrey, catalogoPrey } from './public/shared/sistemas/prey.mjs';
import { fundirItens } from './public/shared/sistemas/forja.mjs';
import { selarJarra } from './public/shared/sistemas/jarra-selada.mjs';
import { forjarPassagem } from './public/shared/sistemas/passagem-infernal.mjs';
import { forjarLuaCheia } from './public/shared/sistemas/lua-cheia.mjs';
import { restaurarItem } from './public/shared/sistemas/restauracao.mjs';
import {EconomiaPremium} from './server/premium.mjs';
import {Autenticacao,FalhaAuth,AUTH_CONFIG,digest} from './server/auth.mjs';
import { criarContaPortal, entregaLocalDeEmail } from './server/conta-portal.mjs';
import { criarComunidadePortal, recuperarGodModeLegado } from './server/comunidade-portal.mjs';
import { criarBazaar } from './server/bazaar.mjs';
import { fotografiaBazaar, separarRecursosDaConta } from './server/bazaar-recursos.mjs';
import { criarOperacoesPortal } from './server/mercado-guildas-portal.mjs';
import { checkoutMercadoPago, criarCheckoutPortal, simuladorCheckout } from './server/checkout-portal.mjs';
import { criarCentralPortal } from './server/central-portal.mjs';
import { horariosDoEvento } from './server/eventos/agenda.mjs';
import { createPlayer } from './public/shared/nucleo/characters.mjs';
import { ITENS_NEGOCIAVEIS } from './public/shared/sistemas/itens-negociaveis.mjs';
import {conteudoEntrada} from './server/entrada-conteudo.mjs';
import {preferenciasValidas} from './public/shared/sistemas/preferencias.mjs';
import {contasDoServidor,rankingServidor} from './public/shared/nucleo/hud-servidor.mjs';
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import { resolve, dirname, basename, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { acompanhamentoBestiario, bestiarioDoPersonagem, criarBestiario, fichaBestiario, fichaDaJarra } from './public/shared/sistemas/bestiario.mjs';
import { CHEFES_PESSOAIS_BESTIARIO } from './public/shared/sistemas/progresso-bestiario.mjs';
import { abatesBoss, comprarMelhoriaBoss, estadoBosstiario, idBossColetivo, progressoBoss, restaurarBosstiario } from './public/shared/sistemas/bosstiario.mjs';
import { alterarTreinamento, estadoTreinamento, progressoPorEspecie } from './public/shared/tecnicas/treinamento.mjs';
import { Game } from './public/shared/index.mjs';
import { ehUpgradeWebSocket, aceitarUpgrade } from './server/ws.mjs';
import { Telemetria } from './server/telemetria.mjs';
import { Armazenamento, migrarSaveJson } from './server/armazenamento.mjs';
import { carregarMfa } from './server/mfa-admin.mjs';
import { carregarAgenda, criarMonitorOperacional, criarTransporte, estadoDaManutencao } from './server/operacao.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const publicRoot = resolve(root, 'public');
const types = { '.gif':'image/gif', '.mp3':'audio/mpeg', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png', '.webp': 'image/webp' };

const loopback = new Set(['127.0.0.1', '::1']);
const nomesLocais = new Set(['localhost', '127.0.0.1', '[::1]']);
const idContaValido = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
// Tolerância de reconexão: quando a última conexão de uma sessão cai (piscada de rede, aba
// congelada pelo navegador), o personagem continua no mundo e a hunt segue rodando por este
// tempo antes de congelar. Antes congelava na hora e a reconexão automática era recusada.
// Pedido de 20/12/2026; os 3 minutos são VALOR PROVISÓRIO.
export const TOLERANCIA_RECONEXAO_MS = 3 * 60_000;
const pastaAlpha = () => resolve(process.env.DBI_DATA_DIR || resolve(root, 'data'));
const pastaStaging = () => resolve(process.env.DBI_STAGING_DATA_DIR || resolve(root, 'data-staging'));

function caminhoReal(pasta) {
  if (existsSync(pasta)) return realpathSync(pasta);
  const pai = dirname(pasta);
  return pai === pasta ? pasta : resolve(caminhoReal(pai), basename(pasta));
}

export async function createGameServer({
  port = 3000, host = '127.0.0.1', ambiente = process.env.NODE_ENV || 'production',
  dataDir = ambiente === 'staging' ? pastaStaging() : pastaAlpha(),
  idsCriadores = process.env.DBI_CREATOR_ACCOUNT_IDS || '',
  permitirAtalhoDev = process.env.DBI_SKIP_LOGIN === '1',
  definicoesEventos = [], definicoesCondecoracoes = [], assetsCondecoracoes = {}, instanciasEventos, salaDoTempo,
  administradoresEventos = (process.env.DBI_EVENT_ADMIN_IDS ?? '').split(',').map(v => v.trim()).filter(Boolean),
  noticiasMain = new NovidadesMain({cacheFile:dataDir?resolve(dataDir,'novidades-main-cache.json'):null}),
  toleranciaReconexaoMs = TOLERANCIA_RECONEXAO_MS,
  luaDeSangueAutomatica = true,   // Lua de Sangue de todos a cada 7 dias e 9 horas (shared/sistemas/lua-de-sangue.mjs)
  enviarEmailPortal,
  portalDemonstracao = process.env.DBI_PORTAL_DEMO === '1',
  bazaarDemonstracao = false, bazaarAgora = Date.now,
  checkoutDemonstracao = false,
  operacaoGerenciada = process.env.DBI_OPERACAO_GERENCIADA === '1',
  arquivoMfa = process.env.DBI_ADMIN_TOTP_FILE,
  mfaObrigatorio = ambiente === 'production' || operacaoGerenciada,
  segredoProxy = process.env.DBI_PROXY_SECRET || '',
  capacidadeCidade = process.env.DBI_CAPACIDADE_CIDADE ? Number(process.env.DBI_CAPACIDADE_CIDADE) : undefined,
  configuracaoCheckout = process.env.DBI_MP_SANDBOX === '1' ? {
    token:process.env.DBI_MP_TEST_TOKEN, segredo:process.env.DBI_MP_WEBHOOK_SECRET,
    origem:process.env.DBI_PORTAL_ORIGIN, recebedor:process.env.DBI_MP_TEST_COLLECTOR
  } : null
} = {}) {
  const staging = ambiente === 'staging';
  if(operacaoGerenciada&&(!dataDir||!['staging','production'].includes(ambiente)||!mfaObrigatorio||!segredoProxy))
    throw Error('Operação gerenciada exige staging ou produção, volume persistente, MFA e segredo do proxy.');
  const transporte=criarTransporte({segredo:segredoProxy});
  const ipDoCliente=transporte.ip;
  const verificarMfa=carregarMfa(arquivoMfa?JSON.parse(await readFile(arquivoMfa,'utf8')):{});
  const cookieSessao = staging ? 'dbi_staging_session=' : 'dbi_session=';
  const devLocal = ambiente === 'development' && loopback.has(host);
  const criadores = new Set(idsCriadores.split(',').map(id => id.trim().toLowerCase()).filter(Boolean));
  if (criadores.size > 4 || [...criadores].some(id => !idContaValido.test(id)))
    throw new Error('DBI_CREATOR_ACCOUNT_IDS deve conter até quatro UUIDs de contas.');
  if (dataDir && (staging || ambiente === 'production')) {
    const atual = caminhoReal(resolve(dataDir));
    const outro = caminhoReal(staging ? pastaAlpha() : pastaStaging());
    if (atual === outro || atual.startsWith(outro + sep) || outro.startsWith(atual + sep))
      throw new Error('Alpha e staging precisam de diretórios de dados separados.');
  }
  const pularLogin = req => devLocal && permitirAtalhoDev && loopback.has(req.socket.remoteAddress)
    && !Object.keys(req.headers).some(nome => nome === 'forwarded' || nome.startsWith('x-forwarded-'))
    && nomesLocais.has(req.headers.host?.replace(/:\d+$/, '').toLowerCase());
  const criador = id => criadores.has(id);
  const ferramentasDev = id => devLocal || (staging && criador(id));
  const economiaPremium = new EconomiaPremium({ ambiente: devLocal ? 'development' : staging ? 'staging' : 'production' });
  const telemetria = new Telemetria({ dir: dataDir ? resolve(dataDir, 'telemetria') : null });
  const TELE_UI = new Set(['loja_aberta']); // eventos de UI que o cliente pode enviar (whitelist)
  const simulador = devLocal && process.env.DBI_EVENT_TEST === '1'
    && Boolean(dataDir && caminhoReal(resolve(dataDir)) !== caminhoReal(pastaAlpha()));
  const adminEventos = conta => conta && conta.usuario !== 'dev' && administradoresEventos.includes(conta.id);
  let eventos;
  const pendentesAbates=new Map();
  const game = new Game({ luaDeSangueAutomatica, capacidadeCidade,
    chefeJa: (devLocal || staging) && process.env.DBI_CHEFE_JA === '1',
    randomCombat: Math.random, beneficiosDeTeste: devLocal || staging,
    telemetria: (tipo, dados) => {
      telemetria.registrar(tipo, dados);
      if (tipo !== 'morte') return;
      const p = game.players.get('p' + dados.personagem);
      const c = !p?.godmode && autenticacao.contas.get(p?.contaId)?.personagens.find(c => c.id === dados.personagem);
      if (c) c.mortesPortal = [{ quando: Date.now(), nivel: dados.nivel }, ...(c.mortesPortal ?? [])].slice(0, 10);
    },
    nivelConfirmado:(p,anterior)=>{
      if (p.personagemId && cruzouMarcoNivel(anterior,p.level)) sincronizarMedalhas(p);
    },
    abateCondecoracaoConfirmado:(p,categoria)=>{
      const marco=categoria==='chefes'?atingiuMarcoChefeRaro(p.abatesChefesRarosHunt):atingiuMarcoCacador(p.abatesCacador);
      if (!p.personagemId || !marco) return;
      const conta=autenticacao.contas.get(p.contaId);
      if (!conta) return;
      pendentesAbates.set(p.personagemId,pessoaDosEventos(conta,p));
      try { gravarAgora(); } catch (e) { telemetria.erro('condecoracoes-abates',e); }
    },
    eventoCombate: dados => {
      try { eventos.registrarCombate(dados); } catch (e) { telemetria.erro('eventos-combate', e); }
    },
  });
  const snapshotJogador = (p, conta, indice) => {
    sincronizarBosstiario(p);
    const estado = game.snapshot(p.id, economiaPremium.carteira(conta).saldo,indice);
    // contato: camada e editor de contato dos mapas, só no jogo rodando local (o editor grava em mapas/contato).
    estado.permissoes = { criador: criador(conta.id), ferramentasDev: ferramentasDev(conta.id), contato: devLocal };
    estado.bestiarioAcompanhado = fichaAcompanhada(p);
    if (p.observacaoCriador) estado.observacao = observacaoPublica(p, game);
    estado.eventos = {
      revisao: eventos.revisao,
      revisaoCondecoracoes: eventos.revisoesCondecoracoes.get(p.personagemId) ?? 0,
      indicador: eventos.indicador({personagem:p.personagemId, conta:p.contaId, teste:simulador && adminEventos(conta)}),
    };
    return estado;
  };
  const catalogoBestiario = criarBestiario([...game.mobsDoMundo(), ...CHEFES_PESSOAIS_BESTIARIO]);
  const fichasComuns = catalogoBestiario.filter(ficha => !ficha.chefe);
  const fichasChefes = catalogoBestiario.filter(ficha => ficha.chefe);
  const fichasBestiario = new Map(fichasComuns.map(ficha => [ficha.id, ficha]));
  let revisaoBosstiario = -1, vitoriasBoss = new Map();
  function sincronizarBosstiario(p) {
    if (eventos.revisao !== revisaoBosstiario) {
      vitoriasBoss = eventos.vitoriasBosstiario();
      revisaoBosstiario = eventos.revisao;
    }
    for (const [id, total] of Object.entries(vitoriasBoss.get(p.personagemId) ?? {})) {
      if (total <= (p.bosstiario.coletivos[id] ?? 0)) continue;
      p.bosstiario.coletivos[id] = total;
      p.bestiarioRevisao++;
    }
  }
  function catalogoBosstiario(p) {
    // O Rei Piccolo da Jarra Selada entra com a força do nível do personagem, na ordem da faixa (sort estável).
    const fichas = [...fichasChefes, fichaDaJarra(p.level)].sort((a, b) => a.recomendado[0] - b.recomendado[0]);
    const chefes = fichas.map(ficha => {
      const abates = abatesBoss(p, ficha.id);
      return fichaBestiario(ficha, abates, progressoBoss(ficha.id, abates));
    });
    for (const definicao of eventos.registro.values()) {
      if (!definicao.especieColecaoWorldBoss) continue;
      const id = idBossColetivo(definicao.especieColecaoWorldBoss);
      if (chefes.some(ficha => ficha.id === id)) continue;
      const abates = abatesBoss(p, id);
      chefes.push({ id, coletivo:true, nome: typeof definicao.nome === 'string' ? definicao.nome : definicao.nome?.['pt-BR'] ?? definicao.especieColecaoWorldBoss,
        local:'Evento coletivo', abates, progresso:progressoBoss(id, abates) });
    }
    return chefes;
  }
  const cacheAcompanhamento = new WeakMap();
  function fichaAcompanhada(p, especies) {
    const ficha = fichasBestiario.get(p.bestiarioAcompanhado);
    if (!ficha) return null;
    const cache = cacheAcompanhamento.get(p);
    if (!especies && cache?.ficha.id === ficha.id && cache.revisao === p.bestiarioRevisao) return cache.ficha;
    const resumo = acompanhamentoBestiario(ficha, p, especies);
    cacheAcompanhamento.set(p, { ficha:resumo, revisao:p.bestiarioRevisao });
    return resumo;
  }
  // streams = conexões SSE (reserva); sockets = conexões WebSocket (canal preferido do jogo).
  const sessions = new Map(), streams = new Map(), sockets = new Map(), rates = new Map();
  let stored = {}, closing = false, filaSave = Promise.resolve(), armazenamento = null;
  if (dataDir) {
    await mkdir(dataDir, { recursive: true });
    armazenamento = new Armazenamento(dataDir,{ambienteGerenciado:operacaoGerenciada?ambiente:null});
    try {
      if(!operacaoGerenciada)await migrarSaveJson(armazenamento,dataDir);
      stored=armazenamento.carregar({chavesRigorosas:['__auth','__eventos','__bazaar','__mercado','__guildas','__operacoesPortal','__centralPortal']});
    }
    catch (e) { armazenamento.fechar(); throw e; }
  }
  const autenticacao=new Autenticacao();autenticacao.restaurar(stored.__auth);
  try { await recuperarGodModeLegado(autenticacao.contas, dataDir && resolve(dataDir, 'telemetria')); }
  catch (e) { telemetria.erro('ranking-telemetria', e); }
  const estadoPortal = stored.__portalPublico ?? {};
  const estadoOperacoes = stored.__operacoesPortal ?? {};
  const estadoCentral = stored.__centralPortal ?? {};
  autenticacao.exigirMfa=a=>mfaObrigatorio&&Boolean(criador(a.id)||adminEventos(a)||a.administrador===true||estadoCentral.papeis?.[a.id]?.length);
  autenticacao.verificarMfa=verificarMfa;
  economiaPremium.edicaoCatalogo = id => estadoCentral.catalogo?.[id];
  const idsForaDoRanking = new Set((process.env.DBI_RANKING_EXCLUDED_IDS ?? '').split(',').map(x => x.trim().toLowerCase()).filter(x => idContaValido.test(x)));
  let agendaManutencao = [];
  try { agendaManutencao=await carregarAgenda(dataDir); }
  catch (e) { if(operacaoGerenciada){armazenamento?.fechar();throw e;}telemetria.erro('manutencoes-site',e); }
  const manutencao=()=>estadoDaManutencao(agendaManutencao);
  const monitor=criarMonitorOperacional(dataDir);
  if(dataDir&&!stored.__auth&&Object.keys(stored).some(k=>!k.startsWith('__')))await writeFile(resolve(dataDir,'save-antes-auth-'+Date.now()+'.json'),JSON.stringify(stored),'utf8');
  let chatSilenciado = new Set((Array.isArray(stored.__chatSilenciado) ? stored.__chatSilenciado : [])
    .filter(id => autenticacao.contas.has(id)));
  game.mercado.restaurar(stored.__mercado);game.guildas.restaurar(stored.__guildas);
  const json = (res, code, data) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
  const body=async(req,limite=8192)=>{
    if(Number(req.headers['content-length'])>limite){req.resume();throw new FalhaAuth('requisicaoGrande',413);}
    const partes=[];let bytes=0;
    for await(const parte of req.iterator({destroyOnReturn:false})){
      bytes+=parte.length;
      if(bytes>limite){req.resume();throw new FalhaAuth('requisicaoGrande',413);}
      partes.push(parte);
    }
    try{return bytes?JSON.parse(Buffer.concat(partes).toString('utf8')):{};}
    catch{throw new FalhaAuth('requisicaoInvalida',400);}
  };
  const auth = req => {
    const cookie=String(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieSessao));
    return cookie?cookie.slice(cookieSessao.length):String(req.headers.authorization||'').replace(/^Bearer /,'');
  };
  const cookie=(req,token,limpar=false)=>cookieSessao+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(limpar?0:Math.floor(AUTH_CONFIG.sessaoMs/1000))+((transporte.https(req)||process.env.COOKIE_SECURE==='true')?'; Secure':'');
  const guardar=p=>{const a=autenticacao.contas.get(p.contaId),c=a?.personagens.find(c=>c.id===p.personagemId);if(c)c.save=game.exportPlayer(p);};
  // Contagens de tolerância em andamento (token da sessão → timer); ver TOLERANCIA_RECONEXAO_MS.
  const quedas=new Map();
  const cancelarQueda=id=>{const p=sessions.get(id);if(p)p.caiuEm=null;clearTimeout(quedas.get(id));quedas.delete(id);};
  const congelar=id=>{cancelarQueda(id);const p=sessions.get(id);if(p){eventos.desconectar(p.personagemId);encerrarObservacao(p,'observador_saiu');if(p.sessaoInicio)telemetria.registrar('sessao_fim',{conta:p.contaId,personagem:p.personagemId,nivel:p.level,duracaoS:Math.round((Date.now()-p.sessaoInicio)/1000)});game.sairDaSalaTreino(p);guardar(p);p.forma='base';p.connected=false;p.autoHunt=false;p.input={x:0,y:0};p.moveTo=null;p.targetId=null;sessions.delete(id);}const respostas=streams.get(id);streams.delete(id);for(const r of respostas||[])r.end();const conexoes=sockets.get(id);sockets.delete(id);for(const c of conexoes||[])c.fechar();const sessao=autenticacao.sessoes.get(id);if(sessao){sessao.ativo=null;sessao.selecionado=null;}};
  const congelarConta=id=>{for(const[h,p]of sessions)if(p.contaId===id)congelar(h);};
  const exigir=req=>{const a=autenticacao.sessao(auth(req));if(!a)throw new FalhaAuth('sessaoExpirada',401);return a;};
  const mundo=req=>{const a=exigir(req),p=sessions.get(a.id);if(!p||!a.ativo||a.ativo!==a.selecionado||p.personagemId!==a.ativo||p.contaId!==a.conta.id)throw new FalhaAuth('selecionePersonagem',403);if(bazaar.personagemBloqueado(p.personagemId)||!a.conta.personagens.some(c=>c.id===p.personagemId))throw new FalhaAuth('bloqueioBazaar',403);return{...a,p};};
  const temConexao=id=>(streams.get(id)?.size||0)+(sockets.get(id)?.size||0)>0;
  // Caiu a última conexão: em vez de congelar na hora, espera a tolerância. A hunt automática
  // continua; só o input de movimento é zerado, para ninguém seguir andando com uma tecla presa.
  const caiuConexao=(id,p)=>{
    if(closing||temConexao(id)||sessions.get(id)!==p)return;
    cancelarQueda(id);p.input={x:0,y:0};p.caiuEm=game.time;   // o duelo espera poucos segundos
    const t=setTimeout(()=>{quedas.delete(id);if(!temConexao(id)&&sessions.get(id)===p)congelar(id);},toleranciaReconexaoMs);
    t.unref?.();quedas.set(id,t);
  };
  const conectados = () => [...new Map([...new Set([...streams.keys(), ...sockets.keys()])].flatMap(id => {
    const p = sessions.get(id), sessao = autenticacao.sessoes.get(id);
    return p?.connected && sessao?.expira > Date.now() && temConexao(id) ? [[p.id, p]] : [];
  })).values()];
  const online = () => conectados().length;
  const contasPublicas=()=>{const personagens={};for(const a of autenticacao.contas.values())for(const c of a.personagens)personagens[c.id]=c.save;return contasDoServidor({...stored,...personagens},sessions);};
  const importarLegado=(a,token)=>{if(typeof token!=='string'||!/^[a-f0-9]{40}$/.test(token)||!stored[token]?.name||a.personagens.length+bazaar.vagasReservadas(a.id)>=autenticacao.maxPersonagens)return false;const salvo=stored[token];if(salvo.mercadoId&&[...autenticacao.contas.values()].some(a=>a.personagens.some(c=>c.save.mercadoId===salvo.mercadoId)))return false;a.personagens.push({id:randomBytes(16).toString('hex'),criadoEm:null,save:{...structuredClone(salvo),mercadoId:salvo.mercadoId||'c'+randomBytes(12).toString('hex')}});delete stored[token];return true;};
  // A entrega e seu comprovante entram na mesma transação que a conta e a mochila.
  const gravarAgora=(silenciados=chatSilenciado, duravel=false)=>{
    eventos.gravarComCondecoracoes([...pendentesAbates.values()],()=>{
      if (!armazenamento) return;
      for (const p of sessions.values()) guardar(p);
      stored.__auth=autenticacao.exportar();
      stored.__mercado=game.mercado.exportar();
      stored.__guildas=game.guildas.exportar();
      stored.__eventos=eventos.exportar();
      stored.__portalPublico = estadoPortal;
      stored.__bazaar = bazaar.estado;
      stored.__operacoesPortal = estadoOperacoes;
      stored.__centralPortal = estadoCentral;
      stored.__chatSilenciado=[...silenciados];
      const iniciou=performance.now();
      try{armazenamento.salvar(stored,{duravel});monitor.gravacao(performance.now()-iniciou,true);}
      catch(e){monitor.gravacao(performance.now()-iniciou,false);throw e;}
    });
    pendentesAbates.clear();
  };
  const save = atualizarChat => {
    const tarefa = filaSave.catch(()=>{}).then(()=>{
      const proximoChat = atualizarChat ? atualizarChat(new Set(chatSilenciado)) : chatSilenciado;
      gravarAgora(proximoChat);
      chatSilenciado = proximoChat;
    });
    filaSave = tarefa;
    return tarefa;
  };
  const portal = criarContaPortal({
    auth: autenticacao, economia: economiaPremium, exigir, salvar: save, congelar,
    personagemSalvo: (acesso, c) => {
      const ativo = [...sessions.values()].find(p => p.contaId === acesso.conta.id && p.personagemId === c.id);
      return ativo ? game.exportPlayer(ativo) : c.save;
    },
    nomesLegados: () => Object.entries(stored).filter(([k]) => !k.startsWith('__')).map(([, p]) => p?.name),
    definirCookie: (req, res, token, limpar) => res.setHeader('Set-Cookie', cookie(req, token, limpar)),
    enviarEmail: enviarEmailPortal ?? (devLocal && dataDir && process.env.DBI_EMAIL_OUTBOX === '1' ? entregaLocalDeEmail(dataDir) : null),
    registrarCadastro: id => telemetria.registrar('conta_criada', { conta: id }),
    invalidarComunidade: () => comunidade.invalidar(),
    personagemBloqueado: id => bazaar.personagemBloqueado(id),
    podeAdministrar: a => criador(a.id) || adminEventos(a) || a.administrador === true,
    papeisPortal: a => central.papeis(a)
  });
  const comunidade = criarComunidadePortal({
    contas: autenticacao.contas, jogo: game, conectados,
    eventos: { perfil: (p, ...args) => eventos.estado.condecoracoes[p.personagem]?.obtidas
      ? eventos.perfil(p, ...args) : { colecao: [], destaques: [] } },
    metadados: estadoPortal, demonstracao: devLocal && portalDemonstracao,
    excluir: a => criador(a.id) || adminEventos(a) || a.administrador === true || idsForaDoRanking.has(a.id),
    manutencoes: () => agendaManutencao.filter(m => Date.parse(m.fim) > Date.now()).sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
  });
  const bazaar = criarBazaar({
    salvo: stored.__bazaar, contas: autenticacao.contas, maxPersonagens: autenticacao.maxPersonagens,
    carteira: a => economiaPremium.carteira(a), agora: bazaarAgora, demonstracao: devLocal && bazaarDemonstracao,
    gravar: () => {
      if (!armazenamento) throw new FalhaAuth('persistenciaBazaar', 503);
      try { gravarAgora(chatSilenciado, true); }
      catch (e) { telemetria.erro('persistencia-bazaar', e); throw new FalhaAuth('persistenciaBazaar', 503); }
    },
    bloqueios: (a, c) => {
      if ([...sessions.values()].some(p => p.personagemId === c.id)) return 'personagemEmJogo';
      const id = c.save.mercadoId;
      if (game.guildas.doJogador(id) || [...game.guildas.lista.values()].some(g => g.convites?.includes(id) || g.solicitacoes?.includes(id))) return 'vinculoGuilda';
      if (game.mercado.creditos.get(id) > 0 || [...game.mercado.ofertas.values()].some(o => o.vendedorId === id)) return 'vinculoMercado';
      if (Object.values(eventos.estado.recompensas).some(r => r.personagem === c.id && r.entregueEm === null) ||
          Object.values(eventos.estado.ocorrencias).some(o => !['CLOSED', 'CANCELLED'].includes(o.estado) && o.participantes?.[c.id])) return 'vinculoEvento';
      return null;
    },
    fotografia: c => fotografiaBazaar(c, eventos),
    transferirRecursos: (alterar, a, c) => separarRecursosDaConta(alterar, a, c, eventos),
    invalidar: comunidade.invalidar,
    revogarSelecao: (a, c) => {
      for (const [, s] of autenticacao.sessoesDaConta(a)) if (s.selecionado === c.id) s.selecionado = null;
      const id = 'p' + c.id;
      for (const [chave, instancia] of game.instanciasHunt) if (instancia.dono === id) game.encerrarInstancia(chave, instancia);
      game.players.delete(id);
    },
    admin: a => criador(a.id) || adminEventos(a) || a.administrador === true,
    reautenticar: (a, senha, ip) => autenticacao.reautenticar(a, senha, ip),
    validarSessao: a => autenticacao.validarSessao(a)
  });
  autenticacao.vagasReservadas = a => bazaar.vagasReservadas(a.id);
  economiaPremium.limiteSaldo = a => bazaar.limiteSaldo(a.id);
  const operacoes = criarOperacoesPortal({
    jogo: game, auth: autenticacao, economia: economiaPremium, estado: estadoOperacoes, conectados, bazaar, comunidade,
    sessoes: id => [...sessions.values()].find(p=>p.personagemId===id),
    admin: a => criador(a.id) || adminEventos(a) || a.administrador === true,
    demonstracao: devLocal && portalDemonstracao,
    gravar: exigirPersistencia => {
      if (exigirPersistencia && !armazenamento) throw new FalhaAuth('persistenciaOperacao', 503);
      gravarAgora(chatSilenciado,true);
    }
  });
  const gateway = !armazenamento||ambiente==='production'?null:
    devLocal&&checkoutDemonstracao?simuladorCheckout():
      configuracaoCheckout?checkoutMercadoPago(configuracaoCheckout):null;
  const gravarCentral = () => {
    if(!armazenamento)throw new FalhaAuth('persistenciaCentral',503);
    try{gravarAgora(chatSilenciado,true);}catch(e){telemetria.erro('central-portal',e);throw new FalhaAuth('persistenciaCentral',503);}
  };
  const checkout = criarCheckoutPortal({
    estado:estadoCentral,auth:autenticacao,economia:economiaPremium,gateway,gravar:gravarCentral,
    avisar:(...args)=>central.avisar(...args),eventoAtivo:id=>central.eventoAtivo(id)
  });
  const ultimasVendasMercado=(a)=>{
    const ids=new Set(a.personagens.map(c=>c.save.mercadoId));
    return game.mercado.historico.slice(-500).flatMap((h,i)=>{
      if(h.tipo!=='compra'||!ids.has(h.vendedor)&&!ids.has(h.personagem))return [];
      const tipo=ids.has(h.vendedor)?'Venda':'Compra',nome=ITENS_NEGOCIAVEIS[h.item]?.nome??h.item;
      return [{id:'mercado-'+h.id+'-'+h.quando+'-'+h.personagem+'-'+h.quantidade,quando:h.quando,tipo:'mercado',
        titulo:tipo+' concluída · '+nome,link:'/mercado/minhas'}];
    });
  };
  function comprarNaStore(a,d) {
    const c=autenticacao.dono(a,d.personagem);
    if(bazaar.personagemBloqueado(c.id))throw new FalhaAuth('bloqueioBazaar',403);
    if([...sessions.values()].some(p=>p.personagemId===c.id)||c.save.godmode)throw new FalhaAuth('personagemEmJogo',409);
    const produto=economiaPremium.catalogo().find(p=>p.id===d.produto&&!p.moedas);
    if(!produto||produto.preco!==d.preco||!Number.isSafeInteger(d.quantidade)||!/^[a-f0-9-]{36}$/.test(d.chave??''))
      throw new FalhaAuth('precoAlterado',409);
    const w=economiaPremium.carteira(a), anterior=w.transacoes.find(t=>t.portalChave===d.chave);
    if(anterior){
      if(anterior.produto!==d.produto||anterior.personagemId!==c.id||anterior.quantidade!==d.quantidade)throw new FalhaAuth('chaveRepetida',409);
      return {ok:true,transacao:anterior};
    }
    const p=createPlayer('p'+c.id,c.save.name,c.save), salvo=c.save, passe=structuredClone(a.battlePass);
    const bolsa={saldo:w.saldo,vipAte:w.vipAte,colecao:[...w.colecao],transacoes:[...w.transacoes]};
    Object.assign(p,{connected:true,personagemId:c.id});
    try{
      const cot=economiaPremium.preparar(a,p,d.produto,d.quantidade);
      if(!cot.ok)throw new FalhaAuth(cot.reason,409);
      const r=economiaPremium.confirmar(a,p,cot.cotacao.id);
      if(!r.ok)throw new FalhaAuth(r.reason,409);
      r.transacao.portalChave=d.chave;
      const exportado=game.exportPlayer(p);
      c.save={...salvo,inventory:exportado.inventory,equipamentos:exportado.equipamentos,setInicialProcessado:true,
        slots:exportado.slots,entregasPremium:exportado.entregasPremium,prey:exportado.prey};
      gravarCentral();
      for(const ativo of sessions.values())if(ativo.contaId===a.id)economiaPremium.vincularVip(a,ativo);
      return r;
    }catch(e){
      c.save=salvo;Object.assign(w,bolsa);
      if(passe===undefined)delete a.battlePass;else a.battlePass=passe;
      for(const ativo of sessions.values())if(ativo.contaId===a.id)vincularPasseConta(a,ativo);
      throw e;
    }
  }
  const local = t => typeof t==='string'?t:t?.['pt-BR']??'';
  const central = criarCentralPortal({
    estado:estadoCentral,auth:autenticacao,economia:economiaPremium,checkout,gravar:gravarCentral,recomprar:comprarNaStore,
    admin:a=>criador(a.id)||adminEventos(a)||a.administrador===true,
    noticiasBase:()=>conteudoEntrada({noticias:noticiasMain.obter()}).noticias.map(n=>({
      id:n.id,titulo:n.titulo,resumo:n.descricao,texto:n.conteudo,tipo:n.categoria,quando:Date.parse(n.data)
    })),
    eventosBase:()=>[
      ...agendaManutencao.map(m=>({id:'manutencao-'+Date.parse(m.inicio),tipo:'manutencao',titulo:m.titulo,
        texto:m.descricao??'Manutenção programada.',inicio:Date.parse(m.inicio),fim:Date.parse(m.fim)})),
      ...[...eventos.registro.values()].filter(d=>!d.teste).flatMap(d=>horariosDoEvento(d,Date.now()).map(inicio=>({
        id:d.id+'-'+inicio,tipo:d.categoria.includes('boss')?'boss':d.modalidade==='competitivo'?'competicao':'sazonal',
        titulo:local(d.nome),texto:local(d.descricao),inicio,fim:inicio+d.duracaoMs,
        requisitos:d.requisitos.map(local).join(' · '),recompensas:d.recompensas.flatMap(r=>r.premios)
          .map(p=>p.quantidade+' × '+(ITENS_NEGOCIAVEIS[p.item]?.nome??p.item??p.tipo)).join(' · ')
      })))
    ],
    externos:a=>[
      ...bazaar.privado({conta:a},new URLSearchParams()).notificacoes.map((n,i)=>({
        id:'bazaar-'+n.anuncio+'-'+n.quando+'-'+n.tipo,quando:n.quando,tipo:'bazaar',
        titulo:'Bazaar · '+n.personagem+' · '+(n.tipo??'Atualização'),link:'/bazaar/anuncio?id='+n.anuncio
      })),
      ...ultimasVendasMercado(a),
      ...[...game.guildas.lista.values()].filter(g=>a.personagens.some(c=>g.convites.includes(c.save.mercadoId))).map(g=>({
        id:'convite-'+g.id,quando:g.criadoEm??0,tipo:'guildas',titulo:'Convite de '+g.nome,link:'/guildas/gerenciar'
      }))
    ],
    metricas:funcoes=>{
      const admin=funcoes.includes('administrador'),comercial=funcoes.includes('comercial');
      const contas=[...autenticacao.contas.values()];
      const pedidos=Object.values(estadoCentral.pedidos??{}), tx=comercial?contas.flatMap(a=>economiaPremium.carteira(a).transacoes):[];
      const adquiridos={};
      for(const p of pedidos.filter(p=>p.entregueEm&&!p.estornoEm))adquiridos[p.nome]=(adquiridos[p.nome]??0)+1;
      return {
        ...(admin&&{'Contas cadastradas':contas.length,'Jogadores simultâneos':online(),
          'Operação do servidor':monitor.medir(),'Instâncias':game.metricasInstancias(),
          'Contas com sessão nos últimos 7 dias':new Set([...autenticacao.sessoes.values()]
            .filter(s=>s.criadaEm>Date.now()-7*86400000).map(s=>s.contaId)).size,
          'Personagens criados nos últimos 7 dias':contas.flatMap(a=>a.personagens).filter(c=>c.criadoEm>Date.now()-7*86400000).length,
          'Volume de mercado em Zeni':game.mercado.historico.filter(h=>h.tipo==='compra').reduce((n,h)=>n+h.total,0)}),
        ...(comercial&&{'Pedidos sandbox':pedidos.length,'Pagamentos sandbox aprovados':pedidos.filter(p=>p.historico.some(h=>h.status==='aprovado')).length,
          'Produtos sandbox entregues':Object.entries(adquiridos).sort((a,b)=>b[1]-a[1]).map(([p,n])=>p+' × '+n).join(' · '),
          'Moedas emitidas em recargas simuladas':tx.filter(t=>t.simulada&&t.moedasDelta>0).reduce((n,t)=>n+t.moedasDelta,0),
          'Moedas removidas em estornos simulados':tx.filter(t=>t.simulada&&t.moedasDelta<0).reduce((n,t)=>n-t.moedasDelta,0)}),
        ...(funcoes.includes('atendente')&&{'Tickets pendentes':Object.values(estadoCentral.tickets).filter(t=>t.status!=='encerrado').length}),
        ...(funcoes.includes('moderador')&&{'Denúncias pendentes':Object.values(estadoCentral.denuncias).filter(t=>!t.resolvida).length})
      };
    }
  });
  const comandosBazaar = new Set(['publicar', 'comprar', 'lance', 'cancelar', 'configurar', 'moderar']);
  const operacoesPortal = new Set(['login', 'cadastro', 'recuperar', 'criar-personagem', 'sair', 'trocar-senha', 'solicitar-email', 'verificar-email', 'encerrar-sessao', 'privacidade']);
  try {
    eventos=new Eventos({definicoes:[...definicoesEventos.filter(d=>!d.teste||simulador),...(simulador?[EVENTO_TESTE]:[])],
      estado:stored.__eventos, persistir:gravarAgora, instancias:instanciasEventos, salaDoTempo, condecoracoes:definicoesCondecoracoes, assetsCondecoracoes, erroAdaptador:e=>telemetria.erro('eventos-adaptador',e),
      notificar:aviso=>{
        for (const p of sessions.values()) {
          const conta=autenticacao.contas.get(p.contaId);
          if (!p.connected || p.preferencias?.notificacoes===false || aviso.personagem && aviso.personagem!==p.personagemId
            || aviso.teste && !adminEventos(conta)) continue;
          game.notify(p,mensagemEvento(aviso,conta.idioma));
        }
      },
    });
  } catch (e) { armazenamento?.fechar(); throw e; }
  const sincronizarMedalhas=p=>{
    const conta=autenticacao.contas.get(p.contaId);
    if(!conta)return;
    try { eventos.sincronizarCondecoracoes(pessoaDosEventos(conta,p)); }
    catch (e) { telemetria.erro('condecoracoes-nivel',e); }
  };
  const registrarObservacao = (p, acao, alvo, estado) => telemetria.registrar('acao_criador', {
    conta:p.contaId, personagem:p.personagemId, acao,
    alvo:alvo?.personagemId ?? p.personagemId,
    ...(alvo ? { contaAlvo:alvo.contaId, planeta:alvo.planet, area:alvo.area } : {}),
    ...(estado ? { invisivel:estado.invisivel } : {}),
  });
  const encerrarObservacao = (p, motivo) => {
    if (!p.observacaoCriador) return;
    registrarObservacao(p, motivo, p.observacaoCriador.alvo);
    p.observacaoCriador = null;
  };
  const executarObservacao = (acesso, dados) => {
    if (!criador(acesso.conta.id)) throw new FalhaAuth('permissaoNegada', 403);
    const { alvo, ...resultado } = operarObservacao(game, acesso.p, dados);
    if (resultado.ok) registrarObservacao(acesso.p, dados.operacao, alvo, resultado.estado);
    return resultado;
  };
  const registrarAcaoDev = (conta, p, data) => telemetria.registrar('acao_criador', {
    conta: conta.id, alvo: p.personagemId, acao: data.type,
    ...(typeof data.item === 'string' ? {item:data.item} : {}),
    ...(typeof data.boss === 'string' ? {chefe:data.boss} : {}),
  });
  const server = http.createServer(async (req, res) => {
    const inicioApi=performance.now();
    if(req.url.startsWith('/api/')&&!req.url.startsWith('/api/events'))res.once('finish',()=>monitor.api(performance.now()-inicioApi,res.statusCode));
    try {
      const url = new URL(req.url, 'http://localhost');
      if(req.method==='POST'){
        const origin=req.headers.origin,protocolo=transporte.https(req)?'https:':'http:';
        if(origin&&origin!==protocolo+'//'+req.headers.host)throw new FalhaAuth('origemInvalida',403);
        if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json')&&url.pathname!=='/api/save')throw new FalhaAuth('requisicaoInvalida',415);
      }
      if(req.method==='GET'&&url.pathname==='/api/entrada'){
        let config={};if(dataDir)try{config=JSON.parse(await readFile(resolve(dataDir,'entrada-conteudo.json'),'utf8'));}catch{}
        const atualizacoes=noticiasMain.obter();return json(res,200,{...conteudoEntrada({...config,noticias:[...central.mural(),...(atualizacoes.length?atualizacoes:config.noticias??[])]}),online:online(),devSkip:pularLogin(req),manutencao:manutencao()});
      }
      if(url.pathname==='/api/pagamentos/mercadopago'&&req.method==='POST'){
        if(!gateway?.verificar)throw new FalhaAuth('rotaInvalida',404);
        autenticacao.limitar(ipDoCliente(req),'mp-webhook','',{janelaMs:60_000,maxTentativas:120});
        const aviso=await gateway.verificar(url,req.headers,await body(req));
        checkout.aplicar(aviso);
        return json(res,200,{ok:true});
      }
      const rotaCentral=/^\/api\/central\/(store|pedidos|forum|noticias|eventos|criadores|suporte|notificacoes|admin)(?:\/(privado|acao|anexo))?$/.exec(url.pathname);
      if(rotaCentral){
        const [,area,acao]=rotaCentral;
        if(req.method==='GET'&&!acao)return json(res,200,central.publico(area,url.searchParams));
        const acesso=exigir(req);
        if(req.method==='GET'&&acao==='privado')return json(res,200,central.privado(acesso.conta,area,url.searchParams));
        if(req.method==='GET'&&area==='suporte'&&acao==='anexo'){
          const f=central.anexo(acesso.conta,url.searchParams.get('ticket'),url.searchParams.get('mensagem'));
          const bytes=Buffer.from(f.dados,'base64');
          res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="captura.'+f.tipo+'"',
            'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':bytes.length});
          return res.end(bytes);
        }
        if(req.method!=='POST'||acao!=='acao')throw new FalhaAuth('rotaInvalida',404);
        const d=await body(req,area==='suporte'?740000:16000);
        if(!d||typeof d!=='object'||Array.isArray(d))throw new FalhaAuth('requisicaoInvalida');
        autenticacao.limitar(acesso.conta.id,'central-'+area,'',{janelaMs:60_000,maxTentativas:area==='suporte'?8:30});
        if(manutencao()?.bloqueiaSessoes&&['store','pedidos'].includes(area))throw new FalhaAuth('manutencao',503);
        return json(res,200,await central.agir(acesso,area,d,ipDoCliente(req)));
      }
      if (url.pathname.startsWith('/api/portal/publico/')) {
        if (req.method !== 'GET') throw new FalhaAuth('metodoInvalido', 405);
        return json(res, 200, comunidade.consulta(url.pathname.slice('/api/portal/publico/'.length), url.searchParams));
      }
      if (url.pathname === '/api/bazaar' || url.pathname.startsWith('/api/bazaar/')) {
        const rota = url.pathname.slice('/api/bazaar'.length);
        if (!rota && req.method === 'GET') return json(res, 200, bazaar.consulta(url.searchParams));
        const acesso = exigir(req);
        if (rota === '/privado' && req.method === 'GET') return json(res, 200, bazaar.privado(acesso, url.searchParams));
        if (req.method !== 'POST' || !comandosBazaar.has(rota.slice(1))) throw new FalhaAuth('rotaInvalida', 404);
        const dados = await body(req);
        if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new FalhaAuth('requisicaoInvalida');
        if(manutencao()?.bloqueiaSessoes&&!['moderar','configurar'].includes(rota.slice(1)))throw new FalhaAuth('manutencao',503);
        const ip=ipDoCliente(req);
        autenticacao.limitar(ip, 'bazaar-' + rota, acesso.conta.usuario);
        return json(res, 200, await bazaar.operar(acesso, rota.slice(1), dados, ip));
      }
      const rotaOperacoes = /^\/api\/operacoes\/(mercado|guildas|gestao)(?:\/(privado|acao))?$/.exec(url.pathname);
      if (rotaOperacoes) {
        const [, area, acao] = rotaOperacoes;
        if (req.method === 'GET' && !acao && area !== 'gestao') return json(res,200,{
          ...(area==='mercado'?operacoes.mercadoPublico(url.searchParams):operacoes.guildaPublica(url.searchParams)),
          demonstracao:devLocal&&portalDemonstracao
        });
        const acesso=exigir(req);
        if(req.method==='GET'&&acao==='privado')return json(res,200,operacoes.privado(acesso,area,url.searchParams));
        if(req.method!=='POST'||acao!=='acao')throw new FalhaAuth('rotaInvalida',404);
        const d=await body(req);
        if(!d||typeof d!=='object'||Array.isArray(d))throw new FalhaAuth('requisicaoInvalida');
        const ip=ipDoCliente(req);
        if(manutencao()?.bloqueiaSessoes&&area==='mercado')throw new FalhaAuth('manutencao',503);
        autenticacao.limitar(acesso.conta.id,'operacoes-'+area,'',{janelaMs:60_000,maxTentativas:60});
        const r=await operacoes.operar(acesso,area,d,ip);
        return json(res,r.ok?200:409,r);
      }
      if (url.pathname.startsWith('/api/portal/')) {
        const rota = url.pathname.slice('/api/portal/'.length);
        const consulta = rota === 'conta' || rota === 'sessao';
        if (!consulta && !operacoesPortal.has(rota)) throw new FalhaAuth('rotaInvalida', 404);
        if (req.method !== (consulta ? 'GET' : 'POST')) throw new FalhaAuth('metodoInvalido', 405);
        if (rota === 'sessao') {
          exigir(req);
          return json(res, 200, { autenticado: true });
        }
        const dados = consulta ? {} : await body(req);
        if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new FalhaAuth('requisicaoInvalida');
        return json(res, 200, await portal(rota, req, dados, res, ipDoCliente(req)));
      }
      if(url.pathname.startsWith('/api/auth/')){
        const rota=url.pathname.slice('/api/auth/'.length),ip=ipDoCliente(req);
        if(manutencao()?.bloqueiaSessoes&&['login','cadastro','dev','selecionar','entrar'].includes(rota))throw new FalhaAuth('manutencao',503);
        if(req.method==='GET'&&rota==='sessao'){const a=exigir(req);congelar(a.id);await save();return json(res,200,{ok:true,conta:autenticacao.publico(a.conta)});}
        // Atalho para a conta de desenvolvimento local.
        if(req.method==='GET'&&rota==='dev'){if(!pularLogin(req))return json(res,404,{error:'rotaInvalida'});const conta=autenticacao.contaDev();const token=autenticacao.novaSessao(conta);autenticacao.sessao(token).registro.selecionado=conta.personagens[0].id;congelarConta(conta.id);await save();res.setHeader('Set-Cookie',cookie(req,token));return json(res,200,{ok:true,conta:autenticacao.publico(conta)});}
        if(req.method!=='POST')return json(res,405,{error:'metodoInvalido'});
        const d=await body(req);
        if(rota==='cadastro'||rota==='login'){
          const r=await autenticacao[rota==='cadastro'?'registrar':'login'](d,ip);congelarConta(r.conta.id);const importado=importarLegado(r.conta,d.legacyToken);await save();res.setHeader('Set-Cookie',cookie(req,r.token));if(rota==='cadastro')telemetria.registrar('conta_criada',{conta:r.conta.id});return json(res,200,{ok:true,conta:autenticacao.publico(r.conta),legacyImportado:importado,...(r.chaveRecuperacao?{chaveRecuperacao:r.chaveRecuperacao}:{})});
        }
        if(rota==='recuperar'){const r=await autenticacao.recuperar(d,ip);congelarConta(r.conta.id);await save();res.setHeader('Set-Cookie',cookie(req,'',true));return json(res,200,{ok:true,chaveRecuperacao:r.chaveRecuperacao});}
        const a=exigir(req);
        if(rota==='sair'){congelar(a.id);autenticacao.sessoes.delete(a.id);await save();res.setHeader('Set-Cookie',cookie(req,'',true));return json(res,200,{ok:true});}
        if(rota==='voltar'){congelar(a.id);await save();return json(res,200,{ok:true,conta:autenticacao.publico(a.conta)});}
        if(rota==='criar-personagem'){const c=autenticacao.criarPersonagem(a.conta,d,Object.entries(stored).filter(([k])=>!k.startsWith('__')).map(([,p])=>p?.name));comunidade.invalidar();await save();telemetria.registrar('personagem_criado',{conta:a.conta.id,personagem:c.id,vocacao:c.save.vocacao});return json(res,200,{ok:true,id:c.id,conta:autenticacao.publico(a.conta)});}
        if(rota==='selecionar'){autenticacao.dono(a.conta,d.id);if(bazaar.personagemBloqueado(d.id))throw new FalhaAuth('bloqueioBazaar',403);congelar(a.id);a.registro.selecionado=d.id;return json(res,200,{ok:true});}
        if(rota==='entrar'){
          const c=autenticacao.dono(a.conta,a.registro.selecionado);if(bazaar.personagemBloqueado(c.id))throw new FalhaAuth('bloqueioBazaar',403);congelarConta(a.conta.id);a.registro.selecionado=c.id;a.registro.ativo=c.id;
          const salvo=ferramentasDev(a.conta.id)?c.save:{...c.save,godmode:false};
          const p=game.addPlayer('p'+c.id,c.save.name,salvo);p.contaId=a.conta.id;p.personagemId=c.id;vincularPasseConta(a.conta,p);vincularDailyReward(a.conta,p);economiaPremium.vincularVip(a.conta,p);if(a.conta.audio)p.preferencias=preferenciasValidas({...p.preferencias,...a.conta.audio});sessions.set(a.id,p);p.sessaoInicio=Date.now();eventos.sincronizarCondecoracoes(pessoaDosEventos(a.conta,p));await save();telemetria.registrar('sessao_inicio',{conta:a.conta.id,personagem:c.id,nivel:p.level});return json(res,200,{ok:true,playerId:p.id,conta:autenticacao.publico(a.conta)});
        }
        if(rota==='preferencias'){
          if(d.idioma!==undefined){if(!['pt-BR','en','es'].includes(d.idioma))throw new FalhaAuth('idiomaInvalido');a.conta.idioma=d.idioma;}
          if(d.audio!==undefined){const p=preferenciasValidas(d.audio);a.conta.audio={musicaAtiva:p.musicaAtiva,volumeMusica:p.volumeMusica};const player=sessions.get(a.id);if(player)player.preferencias=preferenciasValidas({...player.preferencias,...a.conta.audio});}
          await save();return json(res,200,{ok:true,conta:autenticacao.publico(a.conta)});
        }
        if(rota==='tutorial'){const r=autenticacao.tutorial(a.conta,d);await save();if(r.ok&&d.operacao&&d.operacao!=='rever')telemetria.registrar(d.operacao==='etapa'?'tutorial_etapa':d.operacao==='concluir'?'tutorial_concluido':'tutorial_pulado',{conta:a.conta.id,...(d.operacao==='etapa'?{etapa:d.etapa}:{})});return json(res,200,{...r,conta:autenticacao.publico(a.conta)});}
        return json(res,404,{error:'rotaInvalida'});
      }
      if (req.method === 'GET' && url.pathname === '/api/health') {
        const m=manutencao(), pronto=!closing&&monitor.bancoPronto()&&!m?.bloqueiaSessoes;
        return json(res,200,{ok:true,pronto,version:'0.6.0',players:online(),manutencao:m});
      }
      if (req.method === 'GET' && url.pathname === '/api/ready') {
        const ok=!closing&&monitor.bancoPronto()&&!manutencao()?.bloqueiaSessoes;
        return json(res,ok?200:503,{ok});
      }
      if (req.method === 'GET' && url.pathname === '/api/bestiario') {
        const { p } = mundo(req);
        sincronizarBosstiario(p);
        const especies = progressoPorEspecie(p.bestiarioAbates);
        const inimigos = bestiarioDoPersonagem(fichasComuns, p, especies);
        return json(res, 200, { revisao:p.bestiarioRevisao, inimigos, treinamento:estadoTreinamento(p, especies),
          chefes:catalogoBosstiario(p), bosstiario:estadoBosstiario(p),
          acompanhado:fichaAcompanhada(p, especies), prey:catalogoPrey() });
      }
      if (req.method === 'GET' && url.pathname === '/api/mercado') {const {p}=mundo(req);return json(res,200,game.mercado.publico(Date.now(),p.mercadoId));}
      if(url.pathname==='/api/join')return json(res,401,{error:'autenticacaoObrigatoria'});
      if (req.method === 'GET' && url.pathname === '/api/events') {
        const acesso=mundo(req),token=acesso.id,p=acesso.p;
        if (!p) return json(res, 401, { error: 'Sessão inválida.' });
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
        res.write('retry: 1500\n\n');
        if (!streams.has(token)) streams.set(token, new Set());
        streams.get(token).add(res); cancelarQueda(token); p.connected = true; eventos.reconectar(p.personagemId); sincronizarMedalhas(p); comunidade.medir();
        res.write('data: ' + JSON.stringify(snapshotJogador(p,acesso.conta)) + '\n\n');
        req.on('close', () => {
          streams.get(token)?.delete(res);
          caiuConexao(token,p);
        });
        return;
      }
      if(req.method==='GET'&&url.pathname==='/api/premium'){const a=mundo(req);return json(res,200,economiaPremium.estado(a.conta,a.p));}
      if (req.method === 'POST' && ['/api/premium','/api/input', '/api/action', '/api/save','/api/hud'].includes(url.pathname)) {
        const acesso=mundo(req),token=acesso.id,p=acesso.p;
        if (!p) return json(res, 401, { error: 'Sessão inválida.' });
        const now = Date.now(), last = rates.get(token) || { since: now, count: 0 };
        if (now - last.since > 1000) { last.since = now; last.count = 0; }
        last.count++; rates.set(token, last);
        if (last.count > 65) return json(res, 429, { error: 'Aguarde um instante.' });
        if (url.pathname === '/api/save') { await save(); return json(res, 200, { ok: true }); }
        const data = await body(req);
        if (mundo(req).p !== p) throw new FalhaAuth('selecionePersonagem', 403);
        if (p.observacaoCriador && (url.pathname === '/api/premium'
          || (url.pathname === '/api/hud' && data.aba !== 'criadores' && data.operacao && !(data.aba==='ranking' && data.operacao==='perfilPublico'))))
          return json(res, 200, {ok:false, reason:'Encerre a observação para jogar.'});
        if(url.pathname==='/api/premium'){const r=economiaPremium.processar(acesso.conta,p,data);if(r.ok)await save();return json(res,200,r);}
        if(url.pathname==='/api/hud'){
          if (data.aba === 'bestiario' && data.operacao === 'acompanhar') {
            if (data.id !== null && !fichasBestiario.has(data.id)) return json(res, 200, { ok:false });
            if (p.bestiarioAcompanhado !== data.id) {
              p.bestiarioAcompanhado = data.id;
              p.bestiarioRevisao++;
              await save();
            }
            return json(res, 200, { ok:true, acompanhado:fichaAcompanhada(p), revisao:p.bestiarioRevisao });
          }
          if (data.aba === 'bosstiario' && data.operacao === 'comprar') {
            sincronizarBosstiario(p);
            const antes = restaurarBosstiario(p.bosstiario);
            const resultado = comprarMelhoriaBoss(p, data);
            if (resultado.ok) {
              try { gravarAgora(); }
              catch { p.bosstiario=antes; guardar(p); return json(res,503,{ok:false,reason:'Falha ao salvar a melhoria.'}); }
            }
            return json(res, 200, resultado);
          }
          // Prey (16/12/2026): o servidor valida e sorteia; cards e Zeni saem da mochila e do saldo deste personagem.
          if (data.aba === 'prey') {
            const resultado = acaoPrey(p, data, { random: game.random, agora: game.agora() });
            if (resultado.ok) await save();
            return json(res, 200, resultado);
          }
          // Forja (16/12/2026): fusão no Dr. Brief; o servidor confere peças, zeni e Núcleos e sorteia.
          if (data.aba === 'forja') {
            const resultado = fundirItens(p, data, game.random);
            if (resultado.ok) await save();
            return json(res, 200, resultado);
          }
          // Jarra Selada (19/12/2026): no Dr. Brief, Fragmentos de Selo + zeni viram a Jarra Selada.
          if (data.aba === 'selos') {
            const resultado = selarJarra(p, data);
            if (resultado.ok) await save();
            return json(res, 200, resultado);
          }
          // Passagem Infernal (20/12/2026): no Dr. Brief, Fragmentos do Inferno + zeni viram a Passagem Infernal.
          // Lua Cheia (Lua de Sangue, etapa 5): no Dr. Brief, 100 de cada cristal + zeni viram a Lua Cheia.
          if (data.aba === 'luaCheia') {
            const resultado = forjarLuaCheia(p, data);
            if (resultado.ok) await save();
            return json(res, 200, resultado);
          }
          if (data.aba === 'passagem') {
            const resultado = forjarPassagem(p, data);
            if (resultado.ok) await save();
            return json(res, 200, resultado);
          }
          // Restauração (17/12/2026): na Bulma, materiais + Aglomerados de Minério + zeni viram a peça restaurada.
          if (data.aba === 'restauracao') {
            const resultado = restaurarItem(p, data);
            if (resultado.ok) await save();
            return json(res, 200, resultado);
          }
          if (data.aba === 'treinamento') {
            const resultado = alterarTreinamento(p, data);
            if (resultado.ok) await save();
            return json(res, 200, resultado);
          }
          if (data.aba === 'criadores') {
            if (!criador(acesso.conta.id)) throw new FalhaAuth('permissaoNegada', 403);
            if (COMANDOS_OBSERVACAO.has(data.operacao)) {
              const resultado = executarObservacao(acesso, data);
              if (!resultado.ok) return json(res, 200, resultado);
            } else if (data.operacao !== undefined) {
              if (!['silenciar', 'liberar'].includes(data.operacao)) return json(res, 400, {ok:false, reason:'Operação inválida.'});
              const nome = typeof data.personagem === 'string' ? data.personagem.normalize('NFKC').trim().toLocaleLowerCase('pt-BR') : '';
              const alvos = [...autenticacao.contas.values()].filter(conta =>
                conta.personagens.some(c => c.save.name.normalize('NFKC').toLocaleLowerCase('pt-BR') === nome));
              const [alvo] = alvos;
              if (alvos.length !== 1 || criador(alvo.id)) return json(res, 200, {ok:false, reason:'Personagem indisponível para moderação.'});
              await save(chat => {
                if (data.operacao === 'silenciar') chat.add(alvo.id);
                else chat.delete(alvo.id);
                return chat;
              });
              telemetria.registrar('acao_criador', {conta:acesso.conta.id, acao:data.operacao, alvo:alvo.id, personagem:data.personagem.trim()});
            }
            return json(res, 200, {ok:true, ambiente, ...metricas(), observacao:observacaoPublica(p, game),
              silenciados:[...chatSilenciado].map(id => autenticacao.contas.get(id)?.personagens[0]?.save.name).filter(Boolean)});
          }
          if(data.aba==='eventos')return json(res,200,processarEventos(eventos,game,acesso.conta,p,data,{admin:adminEventos(acesso.conta),simulador}));
          if(data.aba==='condecoracoes'){
            const pessoa=pessoaDosEventos(acesso.conta,p);
            if(!data.operacao || data.operacao==='listar') eventos.sincronizarCondecoracoes(pessoa);
            return json(res,200,eventos.perfil(pessoa,data.operacao,data.ids));
          }
          if(data.aba==='ranking' && data.operacao==='perfilPublico') {
            return json(res,200,perfilPublicoServidor(data.id,{
              contas:autenticacao.contas,sessions,stored,eventos,solicitante:p.personagemId,
            }));
          }
          const contas=contasPublicas();
          if(data.aba==='ranking')return json(res,200,rankingServidor(contas,p.mercadoId,data,game.guildas));
          if(data.aba==='guilda'){
            if(data.operacao){
              if(!p.connected)return json(res,400,{ok:false,reason:'Personagem desconectado.'});
              if (['transferir','dissolver','expulsar','cargo'].includes(data.operacao)) {
                await autenticacao.reautenticar(acesso,data.senha,req.socket.remoteAddress||'local');
                if(mundo(req).p!==p)throw new FalhaAuth('selecionePersonagem',403);
              }
              return json(res,200,operacoes.guildaAcao(p,data.operacao,data,acesso,contas));
            }
            return json(res,200,game.guildas.resumo(p,contas));
          }
          return json(res,400,{ok:false,reason:'Aba inválida.'});
        }
        if (url.pathname === '/api/input') { game.setInput(p.id, data); return json(res, 200, { ok: true }); }
        const comando = data.type === 'chat' && data.canal !== 'privado' && comandoObservacao(data.texto);
        if (comando) return json(res, 200, executarObservacao(acesso, comando));
        if (p.observacaoCriador)
          return json(res, 200, {ok:false, reason:'Encerre a observação para jogar.'});
        // Teste da Lua de Sangue: /lua liga a sua por 2 h ou desliga; /lua todos faz o mesmo com a de todos (com os avisos).
        // Só no dev local.
        if (devLocal && data.type === 'chat' && typeof data.texto === 'string' && /^\/lua\s+todos\s*$/i.test(data.texto.trim())) {
          const agora = game.agora(); game.luaGlobalForcadaAte = game.luaGlobalForcadaAte > agora ? 0 : agora + LUA_DE_SANGUE.duracaoMs;
          game.notify(p, game.luaGlobalForcadaAte ? 'Lua de Sangue de todos ligada por 2 horas (teste).' : 'Lua de Sangue de todos desligada (teste).');
          return json(res, 200, { ok: true });
        }
        if (devLocal && data.type === 'chat' && typeof data.texto === 'string' && /^\/lua\s*$/i.test(data.texto.trim())) {
          const ativa = alternarLuaDeSangueTeste(p, game.agora());
          game.notify(p, ativa ? 'Lua de Sangue ativada por 2 horas (teste).' : 'Lua de Sangue desligada (teste).');
          return json(res, 200, { ok: true });
        }
        const acaoDev = typeof data.type === 'string' && data.type.startsWith('godmode');
        if (acaoDev && !ferramentasDev(acesso.conta.id)) throw new FalhaAuth('permissaoNegada', 403);
        if (data.type === 'chat' && chatSilenciado.has(acesso.conta.id))
          return json(res, 200, {ok:false, reason:'O chat está silenciado para esta conta.'});
        if(data.type==='dailyRewardDiagnostico'){
          if(!devLocal||!ferramentasDev(acesso.conta.id))throw new FalhaAuth('permissaoNegada',403);
          return json(res,200,{ok:true,atual:snapshotJogador(p,acesso.conta).self.recompensaDiaria,
            previa:previaDaily(p,game.agora(),data)});
        }
        if (data.type === 'godmodeLimparEfeitos') {
          const resultado = economiaPremium.limparEfeitos(acesso.conta, p);
          if (resultado.ok) {
            await save();
            registrarAcaoDev(acesso.conta, p, data);
          }
          return json(res, 200, resultado);
        }
        if(data.type==='resgatarRecompensaDiaria'){
          const resultado=resgatarDaily(p,game.agora(),gravarAgora,data.escolha);
          if(resultado.ok){
            game.notify(p,'Recompensa diária recebida.');
            try { eventos.sincronizarCondecoracoes(pessoaDosEventos(acesso.conta,p)); }
            catch (e) { telemetria.erro('condecoracoes-daily',e); }
          }
          return json(res,200,resultado);
        }
        const acaoMercado = { mercadoAnunciar:'anunciar', mercadoComprar:'comprar', mercadoCancelar:'cancelar', mercadoReceber:'receber' };
        if (Object.hasOwn(acaoMercado,data.type)) {
          const resultado=operacoes.mercadoAcao(p,economiaPremium.carteira(acesso.conta),acaoMercado[data.type],data);
          game.notify(p,resultado.ok?'Operação no mercado concluída.':resultado.reason);
          return json(res,200,resultado);
        }
        const resultado=game.action(p.id,data);
        if (resultado.ok && (data.type === 'godmodeGrantItem' || acaoDev && p.godmode)) {
          autenticacao.dono(acesso.conta, p.personagemId).rankingGodMode = true;
          comunidade.invalidar();
        }
        if(resultado.ok && p.godmode && ['godmode','godmodeConfig'].includes(data.type)) eventos.invalidarParticipacao(p.personagemId);
        if(resultado.ok&&data.type==='preferencias')acesso.conta.audio={musicaAtiva:p.preferencias.musicaAtiva,volumeMusica:p.preferencias.volumeMusica};
        if(resultado.ok && (resultado.itemPremium || ['buy','buyAll','sell','venderItem','mercadoAnunciar','mercadoComprar','mercadoCancelar','mercadoReceber','montaria','preferencias','configurarBarra','restaurarBarraPadrao','configurarComboAutoHunt','aceitarTask','aceitarMissao','resgatarMissao','acompanharMissao','correio','lerNovidades','godmode','godmodeConfig','godmodeGrantItem','autoloot','depositoGuardar','depositoRetirar','proficiencia','trocaAceitar','abrirJarra','usarPassagem','usarLuaCheia'].includes(data.type)))await save();
        if(resultado.ok){
          const base={conta:acesso.conta.id,personagem:p.personagemId,nivel:p.level};
          if(acaoDev)registrarAcaoDev(acesso.conta,p,data);
          if(['buy','buyAll'].includes(data.type))telemetria.registrar('compra',{...base,item:data.item??data.id??null});
          else if(['sell','venderItem'].includes(data.type))telemetria.registrar('venda',{...base,item:data.item??data.id??null});
          else if(data.type==='resgatarMissao')telemetria.registrar('missao_resgatada',base);
        }
        return json(res,200,resultado);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Método não permitido.' });
      const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
      const path = resolve(publicRoot, '.' + pathname);
      if (!path.startsWith(publicRoot + sep) || !existsSync(path)) return json(res, 404, { error: 'Arquivo não encontrado.' });
      const data = await readFile(path);
      res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff','Content-Length':data.length });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch (e) { if (!(e instanceof FalhaAuth)) telemetria.erro('http', e, { rota: req.url.split('?')[0] }); if (!res.headersSent) json(res,e instanceof FalhaAuth?e.status:400,{error:e instanceof FalhaAuth?e.code:'requisicaoInvalida'}); else res.end(); }
  });
  server.requestTimeout = 15000;
  // Canal do jogo por WebSocket: o estado desce e o input sobe pelo mesmo socket persistente.
  // O SSE (/api/events) e o POST /api/input seguem funcionando como reserva. A autenticação
  // reaproveita o cookie de sessão (SameSite=Strict já barra uso cross-site).
  server.on('upgrade', (req, socket, head) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname !== '/ws' || !ehUpgradeWebSocket(req)) return socket.destroy();
      const origin = req.headers.origin, protocolo = transporte.https(req) ? 'https:' : 'http:';
      if (origin && origin !== protocolo + '//' + req.headers.host) return socket.destroy();
      const token = auth(req), a = autenticacao.sessao(token), p = a && sessions.get(a.id);
      if (closing||manutencao()?.bloqueiaSessoes||!a||!p||!a.ativo||a.ativo!==a.selecionado||p.personagemId!==a.ativo||p.contaId!==a.conta.id)
        return socket.destroy();
      if ((sockets.get(a.id)?.size??0)>=2)return socket.destroy();
      const janela = { desde: Date.now(), conta: 0 };
      const conexao = aceitarUpgrade(req, socket, {
        maxBytes:8192,head,
        aoMensagem: texto => {
          const agora = Date.now(); if (agora - janela.desde > 1000) { janela.desde = agora; janela.conta = 0; }
          if (++janela.conta > 120) return; // o cliente manda input a ~15 Hz; 120/s é folga contra flood
          let msg; try { msg = JSON.parse(texto); } catch { return; }
          if (msg && msg.t === 'input') game.setInput(p.id, msg);
          // Eventos de UI do cliente (só os da lista; o resto é ignorado para não virar lixo/abuso).
          else if (msg && msg.t === 'tele' && TELE_UI.has(msg.tipo)) telemetria.registrar(msg.tipo, { conta: a.conta.id, personagem: p.personagemId, nivel: p.level });
        },
        aoFechar: () => {
          monitor.desconexao();
          sockets.get(a.id)?.delete(conexao);
          caiuConexao(a.id, p);
        },
      });
      if (!sockets.has(a.id)) sockets.set(a.id, new Set());
      sockets.get(a.id).add(conexao); cancelarQueda(a.id); p.connected = true; eventos.reconectar(p.personagemId); sincronizarMedalhas(p); comunidade.medir();
      conexao.enviar(JSON.stringify(snapshotJogador(p,a.conta)));
    } catch (e) { telemetria.erro('ws-upgrade', e); try { socket.destroy(); } catch {} }
  });
  // Loop auto-corrigido: avança o jogo com o tempo real decorrido (evita a câmera lenta
  // causada pela granularidade do timer do Windows) e transmite o estado a ~20 Hz.
  let proximoEvento=0, proximasCondecoracoes=0, avisoManutencao=null;
  let lastTick = Date.now(), lastBroadcast = 0, tickSomaMs = 0, tickMaxMs = 0, tickN = 0;
  const tickLoop = () => {
    if (closing) return;
    const now = Date.now();
    if (now>=proximoEvento) {
      proximoEvento=now+1000;
      comunidade.medir();
      const janela=manutencao(), msAte=janela?Date.parse(janela.inicio)-now:Infinity;
      const marco=msAte<=60_000?1:msAte<=300_000?5:msAte<=900_000?15:null;
      const aviso=janela&&!janela.ativa&&marco!==null?janela.inicio+'|'+marco:null;
      if(aviso&&aviso!==avisoManutencao){
        for(const p of sessions.values())game.notify(p,janela.titulo+' começa em '+Math.ceil(msAte/60_000)+' min.');
      }
      avisoManutencao=aviso;
      if(janela?.bloqueiaSessoes&&sessions.size){
        for(const id of sessions.keys())congelar(id);
        void save().catch(e=>telemetria.erro('manutencao-save',e));
      }
      try { bazaar.tick(); } catch (e) { telemetria.erro('bazaar', e); }
      try { operacoes.expirar(now); checkout.revisar(); } catch (e) { telemetria.erro('expirar-ofertas-pedidos', e); }
      try { eventos.tick(); } catch (e) { telemetria.erro('eventos',e); }
    }
    if (now>=proximasCondecoracoes) {
      proximasCondecoracoes=now+60_000;
      try {
        for (const p of sessions.values()) if (p.connected) {
          const conta=autenticacao.contas.get(p.contaId);
          eventos.sincronizarCondecoracoes(pessoaDosEventos(conta,p));
        }
      } catch (e) { telemetria.erro('condecoracoes',e); }
    }
    try {
      const t0 = performance.now();
      for (const p of sessions.values()) {
        if (p.observacaoCriador?.alvo && !game.alvoDaObservacao(p)) {
          encerrarObservacao(p, 'alvo_saiu_da_observacao');
          game.notify(p, 'Observação encerrada. O jogador não está mais disponível.');
        }
      }
      game.tick((now - lastTick) / 1000); lastTick = now;
      monitor.simulacao(performance.now()-t0);
      if (now - lastBroadcast >= 50) {
        lastBroadcast = now;
        const broadcastInicio=performance.now(),receptores=new Set([...streams.keys(),...sockets.keys()]);
        const indice=receptores.size?game.indiceDeVisibilidade():null;
        let bytes=0;
        for (const token of receptores) {
          const sse = streams.get(token), ws = sockets.get(token);
          if (!sse?.size && !ws?.size) continue;
          const p=sessions.get(token),sessao=autenticacao.sessoes.get(token),conta=p&&autenticacao.contas.get(p.contaId);
          if(!p||!conta||!sessao||sessao.expira<=Date.now()||!autenticacao.segundoFatorValido(conta,sessao)){congelar(token);continue;}
          const estado=JSON.stringify(snapshotJogador(p,conta,indice)),tamanho=Buffer.byteLength(estado);
          if(sse?.size){
            const payload='data: '+estado+'\n\n';
            for(const response of sse)if(!response.destroyed&&!response.writableNeedDrain){response.write(payload);bytes+=tamanho+8;}
          }
          if(ws?.size)for(const conexao of ws)if(conexao.enviar(estado))bytes+=tamanho;
        }
        if(receptores.size)monitor.broadcast(performance.now()-broadcastInicio,bytes);
      }
      const ms = performance.now() - t0; tickSomaMs += ms; tickN++; if (ms > tickMaxMs) tickMaxMs = ms;
    } catch (e) { lastTick = now; monitor.erroSimulacao();telemetria.erro('tick', e); }
    timer = setTimeout(tickLoop, 16);
  };
  let timer = setTimeout(tickLoop, 16);
  const saveTimer = setInterval(()=>save().catch(e=>console.error('Não foi possível salvar o progresso:',e.message)),5000);
  // Saúde do servidor a cada 30 s: online, tempo de tick (médio/máx), memória, carga de mundo.
  const metricas = () => ({
      online: online(), jogadores: sessions.size, mobs: game.mobs.size,
      tickMedioMs: tickN ? Number((tickSomaMs / tickN).toFixed(2)) : 0,
      tickMaxMs: Number(tickMaxMs.toFixed(2)),
      memoriaMB: Math.round(process.memoryUsage().rss / 1048576),
  });
  const metricasTimer = setInterval(() => {
    monitor.medirCpu();void monitor.medirDisco();
    const dados=monitor.medir();
    telemetria.registrar('metricas_servidor',{...metricas(),...dados,instancias:game.metricasInstancias()});
    if(dados.ultimoErroBanco||dados.eventLoopP95Ms>100||dados.disco&&dados.disco.livres/dados.disco.total<.15)
      telemetria.registrar('alerta_operacional',{persistencia:!!dados.ultimoErroBanco,eventLoopP95Ms:dados.eventLoopP95Ms,livres:dados.disco?.livres});
    tickSomaMs = 0; tickMaxMs = 0; tickN = 0;
  }, 30000);
  metricasTimer.unref?.();
  const agendaTimer=setInterval(()=>carregarAgenda(dataDir).then(a=>{agendaManutencao=a;}).catch(e=>telemetria.erro('manutencoes-site',e)),5000);
  agendaTimer.unref?.();
  void monitor.medirDisco();
  try { await new Promise((ok, fail) => { server.once('error', fail); server.listen(port, host, ok); }); }
  catch(e){clearInterval(agendaTimer);clearInterval(metricasTimer);clearInterval(saveTimer);clearTimeout(timer);monitor.fechar();armazenamento?.fechar();throw e;}
  let fechamento;
  const close=()=>fechamento??=(async()=>{
    closing=true;
    for(const t of quedas.values())clearTimeout(t);
    quedas.clear();clearTimeout(timer);clearInterval(agendaTimer);clearInterval(saveTimer);clearInterval(metricasTimer);monitor.fechar();
    try {await save();await telemetria.fechar();}
    finally{
      for(const conexoes of streams.values())for(const resposta of conexoes)resposta.end();
      for(const conexoes of sockets.values())for(const conexao of conexoes)conexao.fechar();
      await new Promise(ok=>server.close(ok));
      armazenamento?.fechar();
    }
  })();
  return { server, game, sessions, autenticacao, economiaPremium, eventos, close, monitor, port: server.address().port };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const option = (name, fallback) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : fallback; };
  const port = Number(option('--port', process.env.PORT || (process.env.NODE_ENV === 'staging' ? 3001 : 3000)));
  // Em hospedagem (Render/Railway/etc.) a plataforma define PORT e espera o servico ouvindo em 0.0.0.0.
  // Local sem PORT continua em 127.0.0.1 (privado). --host ou HOST sobrescrevem.
  const host = option('--host', process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1'));
  createGameServer({ port, host }).then(app => {
    console.log('\nDragon Ball Idle — protótipo 0.6');
    console.log('Abra no navegador: http://localhost:' + app.port);
    console.log('Entre com sua conta e selecione um personagem para jogar.');
    console.log('Para encerrar: Ctrl+C. O progresso é salvo no banco SQLite do ambiente.\n');
    const stop = async () => { await app.close(); process.exit(0); };
    process.once('SIGINT', stop); process.once('SIGTERM', stop);
  }).catch(e => { console.error('Não foi possível iniciar:', e.message); process.exit(1); });
}
