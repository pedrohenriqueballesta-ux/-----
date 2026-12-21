import {fecharOutrasJanelas} from './janelas-hud.mjs';
import {el} from './hud-elementos.mjs';
import {montarPerfil} from './perfil-hud.mjs';
import {montarConfiguracoes} from './configuracoes-hud.mjs';
import {instalarIndicadorAtividades,montarAtividades} from './atividades-hud.mjs';
import {tAtividade} from './textos-atividades.mjs';
import {tDaily} from './daily-reward-hud.mjs';
import {montarCorreio} from './correio-hud.mjs';
import {instalarPerfilPublico} from './perfil-publico-hud.mjs';
import {montarRanking} from './ranking-hud.mjs';
import {montarGuildas} from './guildas-hud.mjs';
import {textoAcompanhamentoBestiario,retrato} from './bestiario.mjs';
import {instalarAcompanhamentoPrey} from './prey-hud.mjs';
const nomes={personagem:'Personagem',ajustes:'Configurações',missoes:'Missões',correio:'Mensagens e novidades',ranking:'Ranking',guilda:'Guildas'};
export function instalarAbasHud(ctx,{autoHunt,avisar,abrirTreinamento}){
 const janela=el('dialog',null,'hud-funcional'),cabecalho=el('header'),titulo=el('h2'),fechar=el('button','×'),status=el('p','','hud-status'),corpo=el('div',null,'hud-funcional-corpo'),rastreio=el('aside',null,'hud-missao');
 const missaoAcompanhada=el('span',null,'hud-missao-texto'), especieAcompanhada=el('span',null,'hud-missao-especie');
 rastreio.hidden=true;
 const preyAcompanhada=instalarAcompanhamentoPrey({criar:el,retrato,fechar:()=>ctx.api('hud',{aba:'prey',operacao:'acompanhar',ligado:false})});
 // Prey sempre embaixo da task e do Bestiário: tudo no mesmo painel, sem sobrepor.
 rastreio.append(missaoAcompanhada,especieAcompanhada,preyAcompanhada.elemento);
 janela.id='hudFuncionalDialog';janela.setAttribute('aria-labelledby','hudFuncionalTitulo');titulo.id='hudFuncionalTitulo';fechar.type='button';fechar.setAttribute('aria-label','Fechar janela');cabecalho.append(titulo,fechar);janela.append(cabecalho,status,corpo);document.body.append(janela,rastreio);
 const atualizarIndicador=instalarIndicadorAtividades();
 const avisoDaily=el('button',null,'daily-aviso');
 avisoDaily.type='button';avisoDaily.hidden=true;document.body.append(avisoDaily);
 let ultimoAviso='',timerDaily;
 avisoDaily.onclick=()=>{
  avisoDaily.hidden=true;
  if(!janela.open||aba!=='missoes')abrir('missoes');
  modulo?.abrirDaily?.();
 };
 let aba=null,atualizador=null,modulo=null,ultimaPreferencia='',origem=null;
 const executar=async dados=>{try{const r=await ctx.api('action',dados);status.textContent=r.ok?'Alteração salva.':r.reason||'Não foi possível concluir.';return r;}catch(e){status.textContent=e.message;return{ok:false,reason:e.message};}};
 const consultar=d=>ctx.api('hud',d);
 const perfilPublico=instalarPerfilPublico({consultar,soltarTeclas:ctx.soltarTeclas});
 const opcoes={sairConta:ctx.sairConta,selecionarPersonagem:ctx.selecionarPersonagem,reverTutorial:ctx.reverTutorial,acao:executar,api:ctx.api,consultar,perfilPublico,avisar,autoHunt:()=>{janela.close();autoHunt();},abrirGuilda:()=>abrir('guilda'),abrirTreinamento:tecnica=>{ctx.soltarTeclas();abrirTreinamento(tecnica);}};
 const limpar=()=>{modulo?.fechar?.();modulo=null;atualizador=null;};
 janela.addEventListener('close',()=>{if(janela.open)return;limpar();ctx.soltarTeclas();origem?.focus({preventScroll:true});});fechar.onclick=()=>janela.close();
 janela.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();janela.close();}e.stopPropagation();});
 const abrir=nome=>{
  if(!Object.hasOwn(nomes,nome))return false;
  if(!ctx.snapshot()?.self){avisar('Aguarde a conexão com o servidor.');return true;}
  if(janela.open&&aba===nome){janela.close();return true;}
  fecharOutrasJanelas(janela);limpar();aba=nome;janela.dataset.hudView=nome;janela.classList.remove('hud-minimizada');const minimizar=janela.querySelector('.hud-botao-minimizar');if(minimizar){minimizar.textContent='−';minimizar.setAttribute('aria-expanded','true');minimizar.setAttribute('aria-label','Minimizar janela');minimizar.title='Minimizar janela';}status.textContent='';titulo.textContent=nome==='missoes'?tAtividade('central'):nomes[nome];corpo.replaceChildren();origem=document.querySelector('[data-menu="'+nome+'"]');
  janela.querySelectorAll('.missao-nuvem').forEach(nuvem=>nuvem.remove());
  if(nome==='missoes')for(const canto of ['top-left','top-right','bottom-left','bottom-right']){
   const nuvem=el('img',null,'missao-nuvem missao-nuvem-'+canto);
   const arte=canto.startsWith('top-')?canto.replace('top-','bottom-'):canto;
   nuvem.src='/assets/hud/clouds/cloud-'+arte+'.png';nuvem.alt='';nuvem.setAttribute('aria-hidden','true');
   janela.append(nuvem);
  }
  const fabrica={personagem:montarPerfil,ajustes:montarConfiguracoes,missoes:montarAtividades,correio:montarCorreio,ranking:montarRanking,guilda:montarGuildas}[nome];
  const r=fabrica(corpo,opcoes);if(typeof r==='function')atualizador=r;else{modulo=r;atualizador=s=>r.atualizar(s);}
  // As novas telas seguem o modelo não modal da Mochila: o mundo continua simulando.
  ctx.soltarTeclas();if(!janela.open)janela.show();atualizador(ctx.snapshot());fechar.focus({preventScroll:true});return true;
 };
 const atualizar=s=>{
  if(!s?.self){rastreio.hidden=true;avisoDaily.hidden=true;ultimoAviso='';return;}const p=s.self.preferencias,sig=JSON.stringify(p);
  if(sig!==ultimaPreferencia){ultimaPreferencia=sig;const root=document.documentElement;root.style.setProperty('--hud-escala',p.escalaHud);root.style.setProperty('--hud-opacidade',p.opacidade);root.classList.toggle('hud-reduzir-animacoes',p.reduzirAnimacoes);root.classList.toggle('hud-sem-extras',!p.informacoesExtras);root.dataset.avisos=String(p.notificacoes);dispatchEvent(new Event('resize'));}
  const m=s.self.missoes.find(m=>m.acompanhada), especie=s.bestiarioAcompanhado;
  const comPrey=preyAcompanhada.atualizar(s.self.prey);
  rastreio.hidden=!m&&!especie&&!comPrey;
  missaoAcompanhada.hidden=!m;
  especieAcompanhada.hidden=!especie;
  if(m) missaoAcompanhada.textContent='◎ '+m.nome+' · '+m.progresso+' / '+m.meta;
  if(especie){
   const texto=textoAcompanhamentoBestiario(especie,document.documentElement.lang);
   if(especieAcompanhada.textContent!==texto)especieAcompanhada.textContent=texto;
  }
  const daily=s.self.recompensaDiaria;
  atualizarIndicador(s.eventos?.indicador,daily?.disponivel);
  if(!daily?.disponivel)avisoDaily.hidden=true;
  else if(p.notificacoes&&ultimoAviso!==String(daily.renovaEm)){
   ultimoAviso=String(daily.renovaEm);avisoDaily.textContent=tDaily('aviso');avisoDaily.hidden=false;
   clearTimeout(timerDaily);timerDaily=setTimeout(()=>{avisoDaily.hidden=true;},9000);
  }
  if(janela.open)atualizador?.(s);
 };
 return{abrir,atualizar,abrirPerfilPublico:perfilPublico.abrir};
}
