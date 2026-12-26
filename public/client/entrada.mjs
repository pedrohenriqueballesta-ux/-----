import {idiomaInicial,tradutor,textoLocal} from './i18n.mjs';
import {el,botao,campo,selecionar} from '../render/hud/hud-elementos.mjs';
import {VOCACOES} from '../shared/sistemas/vocacoes.mjs';
import {spriteVocacao} from '../render/hud/vocacao-retrato.mjs';
export async function requisitarAuth(rota,dados){
 const abortar=new AbortController(),prazo=setTimeout(()=>abortar.abort(),15000);
 try{
  const r=await fetch('/api/auth/'+rota,{method:dados===undefined?'GET':'POST',credentials:'same-origin',signal:abortar.signal,headers:dados===undefined?{}:{'Content-Type':'application/json'},...(dados===undefined?{}:{body:JSON.stringify(dados)})});
  const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.error||'conexao'),{code:d.error||'conexao',status:r.status});return d;
 }catch(e){if(e.code)throw e;throw Object.assign(new Error('conexao'),{code:'conexao'});}finally{clearTimeout(prazo);}
}
export function montarEntrada({entrarNoMundo,sairDoMundo,ajustarAudio,preferenciasAudio}){
 const janela=document.getElementById('welcomeDialog'),dicaAudio=janela.querySelector('.hud-nota');janela.replaceChildren();janela.className='entrada';janela.setAttribute('aria-label','DBZ Evolution');janela.addEventListener('cancel',e=>e.preventDefault());
 let salvo,usuarioSalvo='',legacyToken=null;try{salvo=localStorage.getItem('dbi-idioma');usuarioSalvo=localStorage.getItem('dbi-usuario')||'';legacyToken=sessionStorage.getItem('dbi-session')||localStorage.getItem('dbi-last-session');}catch{}
 let idioma=idiomaInicial(navigator.language,salvo),t=tradutor(idioma),fase='login',conta=null,selecionado=null,chave=null,aposChave='selecao',ocupado=false,erroCode='',news={noticias:[],links:{},online:null},poll=null,parado=false;
 const cenario=el('div',null,'entrada-cenario'),paisagem=el('div',null,'entrada-paisagem'),fundo=el('img');fundo.src='/assets/login/dbz-evolution-login-background.png';fundo.alt='';paisagem.append(fundo);cenario.append(paisagem);janela.append(cenario,el('div',null,'entrada-sombra'));
 const estrutura=el('div',null,'entrada-estrutura'),topo=el('header',null,'entrada-topo'),logo=el('img',null,'entrada-logo');
 logo.src='/assets/login/dbz-evolution-logo.png';logo.alt='DBZ Evolution';logo.width=1774;logo.height=887;logo.draggable=false;
 const controles=el('div',null,'entrada-controles'),idiomas=selecionar([['pt-BR','🇧🇷 PT'],['en','🇺🇸 EN'],['es','🇪🇸 ES']],'Idioma'),audioBox=el('details',null,'entrada-audio'),audioTitulo=el('summary','♪'),mute=campo(t('silenciar'),'checkbox'),volume=campo(t('volume'),'range'),efeitos=campo(t('efeitos'),'range'),audioNota=el('small');volume.i.min=efeitos.i.min=0;volume.i.max=efeitos.i.max=100;volume.i.step=efeitos.i.step=1;efeitos.i.value=80;efeitos.i.disabled=true;
 let audioPref=preferenciasAudio();mute.i.checked=!audioPref.musicaAtiva;volume.i.value=Math.round(audioPref.volumeMusica*100);audioBox.append(audioTitulo,mute.l,volume.l,efeitos.l,audioNota);if(dicaAudio)audioBox.append(dicaAudio);controles.append(idiomas,audioBox);topo.append(logo,controles);
 const grade=el('div',null,'entrada-grade'),host=el('aside',null,'entrada-anfitriao'),balao=el('div',null,'entrada-balao'),hostTag=el('span','GOKU'),fala=el('p'),goku=el('img');goku.src='/assets/login/goku-anfitriao.png';goku.alt='Goku';goku.draggable=false;balao.append(hostTag,fala);host.append(balao,goku);
 const painel=el('section',null,'entrada-painel'),erro=el('p',null,'entrada-erro'),formArea=el('div'),lateral=el('aside',null,'entrada-lateral'),online=el('p',null,'entrada-online'),newsTitulo=el('h2'),newsLista=el('div'),newsTodas=botao('',()=>verNoticias()),rodape=el('footer',null,'entrada-rodape'),links=el('nav'),copyright=el('small');erro.setAttribute('role','alert');painel.append(erro,formArea);lateral.append(online,newsTitulo,newsLista,newsTodas);grade.append(host,painel,lateral);rodape.append(links,copyright);estrutura.append(topo,grade,rodape);janela.append(estrutura);
 const modal=el('dialog',null,'entrada-info'),modalTopo=el('header'),modalTitulo=el('h2'),modalFechar=botao('×',()=>modal.close()),modalCorpo=el('div');modalFechar.setAttribute('aria-label','Fechar informação');modalTopo.append(modalTitulo,modalFechar);modal.append(modalTopo,modalCorpo);document.body.append(modal);
 const errosOperacionais={
  mfaCodigoInvalido:{'pt-BR':'Informe um código novo do autenticador.',en:'Enter a fresh authenticator code.',es:'Introduce un código nuevo del autenticador.'},
  mfaNaoConfigurado:{'pt-BR':'A conta administrativa precisa ser cadastrada no autenticador.',en:'This admin account needs an authenticator.',es:'La cuenta administrativa necesita un autenticador.'},
  manutencao:{'pt-BR':'O jogo está em manutenção.',en:'The game is undergoing maintenance.',es:'El juego está en mantenimiento.'}
 };
 const traducaoErro=e=>{const code=e?.code||e?.message||'conexao';return errosOperacionais[code]?.[idioma]??t(code);};
 const erroVisivel=e=>{erroCode=e?.code||e?.message||'conexao';erro.textContent=traducaoErro(e);fala.textContent=t('hostErro');};
 const guardarUsuario=(u,lembrar)=>{try{if(lembrar)localStorage.setItem('dbi-usuario',u);else localStorage.removeItem('dbi-usuario');}catch{}};
 const limparLegado=()=>{legacyToken=null;try{sessionStorage.removeItem('dbi-session');localStorage.removeItem('dbi-last-session');localStorage.removeItem('dbi-name');}catch{}};
 const atualizarConta=a=>{conta=a;if(a?.audio){audioPref={...audioPref,...a.audio};mute.i.checked=!audioPref.musicaAtiva;volume.i.value=Math.round(audioPref.volumeMusica*100);ajustarAudio(audioPref);}if(a?.idioma&&a.idioma!==idioma){idioma=a.idioma;t=tradutor(idioma);idiomas.value=idioma;try{localStorage.setItem('dbi-idioma',idioma);}catch{}}};
 const executar=async fn=>{if(ocupado)return;ocupado=true;painel.setAttribute('aria-busy','true');painel.classList.add('ocupado');erroCode='';erro.textContent='';try{await fn();}catch(e){erroVisivel(e);}finally{ocupado=false;painel.removeAttribute('aria-busy');painel.classList.remove('ocupado');}};
 const formulario=acao=>{const f=el('form');f.autocomplete='on';f.noValidate=true;f.onsubmit=e=>{e.preventDefault();const vazio=[...f.querySelectorAll('input[required]')].find(i=>!i.value);if(vazio){erroVisivel({code:'campoObrigatorio'});vazio.focus();return;}const senha=[...f.querySelectorAll('input')].find(i=>i.autocomplete==='current-password'||i.autocomplete==='new-password');if(senha&&(senha.value.length<10||senha.value.length>128)){erroVisivel({code:'senhaInvalida'});senha.focus();return;}executar(()=>acao(f));};return f;};
 const textoCampo=(nome,tipo='text')=>{const c=campo(t(nome),tipo);c.i.name=nome;c.i.required=true;if(tipo==='password'){c.i.minLength=10;c.i.maxLength=128;c.i.autocomplete=nome==='senha'&&fase==='login'?'current-password':'new-password';const b=botao(t('mostrar'),()=>{c.i.type=c.i.type==='password'?'text':'password';b.textContent=t(c.i.type==='password'?'mostrar':'ocultar');});b.className='entrada-mostrar';c.l.append(b);}return c;};
 const enviar=(f,chaveTexto)=>{const b=el('button',t(chaveTexto),'entrada-primario');b.type='submit';f.append(b);};
 const titulo=(tag,titulo,sub)=>{formArea.append(el('small',t(tag),'entrada-tag'),el('h1',t(titulo)),el('p',t(sub),'entrada-sub'));};
 const ir=novo=>{fase=novo;erroCode='';erro.textContent='';render();};
 const renderLinks=()=>{
  links.replaceChildren(...['regras','termos','privacidade','suporte','noticias','discord','instagram','youtube'].map(k=>{if(news.links[k]){const a=el('a',t(k));a.href=news.links[k];a.target='_blank';a.rel='noopener noreferrer';return a;}return botao(t(k),()=>{if(k==='noticias'){verNoticias();return;}modalTitulo.textContent=t(k);modalCorpo.replaceChildren(el('p',t('naoConfigurado')));modal.showModal();});}));
 };
 const render=()=>{
  document.documentElement.lang=idioma;idiomas.value=idioma;idiomas.setAttribute('aria-label',t('idioma'));audioTitulo.textContent='♫ '+t('audio');mute.l.firstChild.textContent=t('silenciar');volume.l.firstChild.textContent=t('volume');efeitos.l.firstChild.textContent=t('efeitos');audioNota.textContent=t('semEfeitos');mute.i.setAttribute('aria-label',t('silenciar'));volume.i.setAttribute('aria-label',t('volume'));efeitos.i.setAttribute('aria-label',t('efeitos'));modalFechar.setAttribute('aria-label',t('fechar'));copyright.textContent=t('rodape');newsTitulo.textContent=t('novidades');newsTodas.textContent=t('verTodas');
  renderLinks();
  formArea.replaceChildren();const hostKey={login:'hostLogin',cadastro:'hostCadastro',recuperar:'hostRecuperar',selecao:conta?.personagens.length?'hostSelecao':'hostVazio',criacao:'hostCriacao',loading:'hostLoading',chave:'hostCadastro'}[fase];fala.textContent=t(hostKey||'hostWelcome');
  if(fase==='login'||fase==='cadastro'||fase==='recuperar'){
   titulo('loginTag',fase==='login'?'loginTitulo':fase==='cadastro'?'cadastroTitulo':'recuperarTitulo',fase==='login'?'loginSub':fase==='cadastro'?'cadastroSub':'recuperarSub');
   const u=textoCampo('usuario');u.i.autocomplete='username';u.i.maxLength=24;u.i.value=usuarioSalvo;
   const senha=textoCampo(fase==='recuperar'?'novaSenha':'senha','password'),lembrar=campo(t('lembrar'),'checkbox');lembrar.i.checked=!!usuarioSalvo;
   const confirmar=fase!=='login'?textoCampo('confirmarSenha','password'):null,rec=fase==='recuperar'?textoCampo('chave'):null;
   const otp=fase==='login'?campo(({en:'Authenticator code for admins',es:'Código de autenticación para administradores'})[idioma]??'Código do autenticador para administradores','text'):null;
   if(otp)Object.assign(otp.i,{autocomplete:'one-time-code',inputMode:'numeric',maxLength:6});
   const f=formulario(async()=>{
    if(confirmar&&confirmar.i.value!==senha.i.value)throw Object.assign(new Error(),{code:'senhasDiferentes'});
    const dados={usuario:u.i.value,senha:senha.i.value,idioma,...(otp?.i.value?{otp:otp.i.value}:{}),...(rec?{chave:rec.i.value}:{}),...(legacyToken?{legacyToken}:{})};
    const r=await requisitarAuth(fase==='login'?'login':fase==='cadastro'?'cadastro':'recuperar',dados);usuarioSalvo=u.i.value;guardarUsuario(u.i.value,lembrar.i.checked);senha.i.value='';if(confirmar)confirmar.i.value='';
    if(r.conta){atualizarConta(r.conta);if(!r.conta.audio){const pref=await requisitarAuth('preferencias',{audio:audioPref});atualizarConta(pref.conta);}limparLegado();}if(r.chaveRecuperacao){chave=r.chaveRecuperacao;aposChave=r.conta?'selecao':'login';ir('chave');}else ir('selecao');
   });f.append(u.l,...(rec?[rec.l]:[]),senha.l,...(otp?[otp.l]:[]),...(confirmar?[confirmar.l]:[]),lembrar.l);enviar(f,fase==='login'?'entrar':fase==='cadastro'?'criarConta':'redefinir');formArea.append(f);
   const alternativas=el('div',null,'entrada-alternativas');if(fase==='login')alternativas.append(botao(t('cadastro'),()=>ir('cadastro')),botao(t('recuperar'),()=>ir('recuperar')));else alternativas.append(botao(t('voltar'),()=>ir('login')));formArea.append(alternativas);
  }else if(fase==='chave'){
   formArea.append(el('h1',t('chaveTitulo')),el('p',t('chaveTexto')),el('code',chave,'entrada-chave'),botao(t('copiar'),async()=>{try{await navigator.clipboard.writeText(chave);erro.textContent=t('copiado');}catch{const r=document.createRange();r.selectNodeContents(formArea.querySelector('code'));const selecao=getSelection();selecao.removeAllRanges();selecao.addRange(r);}}),botao(t('continuar'),()=>{chave=null;ir(aposChave);}));
  }else if(fase==='selecao'){
   titulo('loginTag','selecaoTitulo','selecaoSub');
   const lista=el('div',null,'entrada-personagens');
   const cartoes=[];
   const atualizarSelecao=()=>{
    for(const {botao:cartao, rotulo, id} of cartoes){
     const ativo=selecionado===id;
     cartao.classList.toggle('selecionado',ativo);
     cartao.setAttribute('aria-pressed',String(ativo));
     rotulo.textContent=t(ativo?'selecionado':'selecionar');
    }
    entrar.disabled=!selecionado;
   };
   for(const c of conta.personagens){
    const b=botao('',()=>executar(async()=>{
     await requisitarAuth('selecionar',{id:c.id});
     selecionado=c.id;
     atualizarSelecao();
    }));
    b.className='entrada-personagem';b.dataset.personagem=c.id;
    const info=el('span'),rotulo=el('b');
    info.append(el('strong',c.nome),el('small',t('nivel')+' '+c.nivel+' · '+c.character),el('small',t('vitorias')+': '+c.kills),rotulo);
    b.append(spriteVocacao(c.vocacao),info);lista.append(b);
    cartoes.push({botao:b,rotulo,id:c.id});
   }
   if(!cartoes.length)lista.append(el('p',t('semPersonagens'),'entrada-vazio'));
   formArea.append(lista);
   const entrar=botao(t('entrarMundo'),()=>executar(async()=>{ir('loading');const ok=await entrarNoMundo();if(ok){fase='world';document.title='DBZ Evolution';document.body.classList.remove('em-login');janela.close();pararPoll();}else{selecionado=null;ir('selecao');erroVisivel({code:'conexao'});}}));entrar.className='entrada-primario';entrar.disabled=!selecionado;const criar=botao(t('criarPersonagem'),()=>ir('criacao'));criar.disabled=conta.personagens.length>=conta.maxPersonagens;const acoes=el('div',null,'entrada-acoes-personagem'),sessao=el('div',null,'entrada-acoes-sessao');acoes.append(entrar,criar,el('small',t('limite',{n:conta.maxPersonagens})));sessao.append(botao(t('voltar'),sair),botao(t('sair'),sair));formArea.append(acoes,sessao);atualizarSelecao();
  }else if(fase==='criacao'){
   titulo('loginTag','criacaoTitulo','nomeRegra');const n=textoCampo('nomePersonagem');n.i.minLength=3;n.i.maxLength=18;const v=el('select');v.name='vocacao';Object.entries(VOCACOES).forEach(([id,{nome}])=>{const o=el('option');o.value=id;o.textContent=nome;v.append(o);});const f=formulario(async()=>{const r=await requisitarAuth('criar-personagem',{nome:n.i.value,vocacao:v.value});atualizarConta(r.conta);selecionado=null;ir('selecao');});f.append(n.l,v);enviar(f,'criarPersonagem');formArea.append(f,botao(t('voltar'),()=>ir('selecao')));
  }else if(fase==='loading')formArea.append(el('div','✦','entrada-loading'),el('h1',t('carregando')));
  atualizarNoticias();
 };
 const atualizarNoticias=()=>{online.textContent='● '+t('online')+': '+(news.online==null?t('indisponivel'):news.online);newsLista.replaceChildren(...news.noticias.slice(0,5).map(n=>noticia(n,false)));if(!news.noticias.length)newsLista.append(el('p',t('semNoticias'),'entrada-nota'));if(news.manutencao){const m=news.manutencao,min=Math.max(0,Math.ceil((Date.parse(m.inicio)-Date.now())/60000));newsLista.prepend(el('p',m.titulo+' · '+(m.ativa?new Date(m.fim).toLocaleString(idioma):min+' min'),'entrada-nota'));}devBtn.hidden=!(fase==='login'&&news.devSkip);};
 const noticia=(n,completa)=>{const a=el('article');a.append(el('small',t(n.categoria)+' · '+new Date(n.data).toLocaleDateString(idioma)),el('h3',textoLocal(n.titulo,idioma)),el('p',textoLocal(completa?n.conteudo:n.descricao,idioma)));if(!completa)a.append(botao(t('lerMais'),()=>{modalTitulo.textContent=textoLocal(n.titulo,idioma);modalCorpo.replaceChildren(noticia(n,true));modal.showModal();}));return a;};
 const verNoticias=()=>{modalTitulo.textContent=t('novidades');modalCorpo.replaceChildren(...news.noticias.map(n=>noticia(n,true)));if(!news.noticias.length)modalCorpo.append(el('p',t('semNoticias')));modal.showModal();};
 const pararPoll=()=>{clearTimeout(poll);poll=null;};
 const consultarNoticias=async()=>{pararPoll();if(parado||fase==='world')return;try{const r=await fetch('/api/entrada',{cache:'no-store'});if(!r.ok)throw Error();news=await r.json();if(fase!=='world'){atualizarNoticias();renderLinks();}}catch{news.online=null;atualizarNoticias();}if(!parado&&fase!=='world')poll=setTimeout(consultarNoticias,10000);};
 const abrir=()=>{document.body.classList.add('em-login');for(const d of document.querySelectorAll('dialog[open]'))if(d!==janela)d.close();if(!janela.open)janela.showModal();consultarNoticias();};
 const sair=()=>executar(async()=>{sairDoMundo();let falha=null;try{await requisitarAuth('sair',{});}catch(e){falha=e;}conta=null;selecionado=null;ir('login');abrir();if(falha)erroVisivel(falha);});
 // Só para teste (botão "Pular login (DEV)"): entra com a conta de teste, sem login nem criação. REMOVER ao desligar o atalho.
 const entrarDev=()=>executar(async()=>{ir('loading');try{const r=await requisitarAuth('dev');atualizarConta(r.conta);const ok=await entrarNoMundo();if(ok){fase='world';document.title='DBZ Evolution';document.body.classList.remove('em-login');janela.close();pararPoll();return;}erroVisivel({code:'conexao'});}catch(e){erroVisivel(e);}ir('login');});
 const devBtn=botao('Pular login (DEV)',entrarDev);devBtn.className='entrada-dev';devBtn.hidden=true;painel.append(devBtn);
 idiomas.onchange=()=>{idioma=idiomas.value;t=tradutor(idioma);try{localStorage.setItem('dbi-idioma',idioma);}catch{}if(modal.open)modal.close();render();if(conta)requisitarAuth('preferencias',{idioma}).then(r=>{conta=r.conta;}).catch(erroVisivel);};
 const mudarAudio=(persistir=true)=>{audioPref={musicaAtiva:!mute.i.checked,volumeMusica:Number(volume.i.value)/100};ajustarAudio(audioPref);if(conta&&persistir)requisitarAuth('preferencias',{audio:audioPref}).then(r=>{conta=r.conta;}).catch(erroVisivel);};mute.i.onchange=()=>mudarAudio();volume.i.oninput=()=>mudarAudio(false);volume.i.onchange=()=>mudarAudio();
 render();abrir();
 const iniciar=async()=>{try{const r=await requisitarAuth('sessao');atualizarConta(r.conta);selecionado=null;ir('selecao');}catch(e){conta=null;ir('login');if(e.status!==401)erroVisivel(e);}};iniciar();
 return{get conta(){return conta;},get idioma(){return idioma;},t:(k,args)=>t(k,args),atualizarConta,erro:erroVisivel,sair,async voltar(){sairDoMundo();try{const r=await requisitarAuth('voltar',{});atualizarConta(r.conta);selecionado=null;ir('selecao');}catch{conta=null;ir('login');}abrir();},async sessaoExpirada(){if(fase!=='world'&&fase!=='loading')return;await this.voltar();},destruir(){parado=true;pararPoll();modal.remove();}};
}
