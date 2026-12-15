import { el, botao } from './hud-elementos.mjs';
import { montarMissoes } from './missoes-hud.mjs';
import { montarDaily, tDaily } from './daily-reward-hud.mjs';
import { idiomaAtividades, tAtividade as t, textoEvento } from './textos-atividades.mjs';
import { ITENS_NEGOCIAVEIS } from '../../shared/sistemas/itens-negociaveis.mjs';

export function instalarIndicadorAtividades() {
  const botao=document.querySelector('[data-menu="missoes"]'), icone=botao?.querySelector('i');
  if (!icone) return ()=>{};
  const selo=el('span',null,'atividade-indicador');
  selo.hidden=true;
  icone.append(selo);
  let anterior='';
  return ({estado,pendentes=0}={},daily=false)=>{
    const lang=idiomaAtividades(), atual=[estado,pendentes,lang,daily].join('|');
    if (anterior===atual) return;
    anterior=atual;
    selo.hidden=!estado&&!pendentes&&!daily;
    selo.dataset.estado=pendentes||daily?'pendente':estado??'';
    selo.textContent=pendentes?(pendentes>99?'99+':String(pendentes)):'';
    const descricao=pendentes?t('pendentes')+' · '+pendentes:estado?t(estado==='ativo'?'avisoACTIVE':'avisoANNOUNCED'):'';
    botao.setAttribute('aria-label',[t('central'),descricao,daily?tDaily('aviso'):''].filter(Boolean).join(' · '));
  };
}

export function montarAtividades(container,opcoes) {
  const abas=['missoes','daily','eventos','desafios','historico'];
  const nav=el('nav',null,'atividade-abas'), conteudo=el('div',null,'atividade-conteudo');
  const paineis=new Map(), botoes=new Map();
  nav.setAttribute('aria-label',t('central'));
  container.append(nav,conteudo);
  for (const nome of abas) {
    const b=botao(nome==='daily'?tDaily('titulo'):t(nome),()=>abrir(nome)), painel=el('section',null,'atividade-painel');
    b.dataset.atividade=nome;
    painel.hidden=true;
    nav.append(b);
    conteudo.append(painel);
    paineis.set(nome,painel);
    botoes.set(nome,b);
  }
  const mostrarMissoes=montarMissoes(paineis.get('missoes'),opcoes);
  const daily=montarDaily(paineis.get('daily'),opcoes.acao);
  const desafios=paineis.get('desafios');
  desafios.append(el('p',t('preparando'),'hud-nota'),...['sala','gravidade','cacadas'].map(id=>el('p',t(id),'hud-card')));
  let aba='missoes', dados, revisao=-1, carregando=false, fechado=false, base=0, timer, falha='', operando=false, erroDeRede=false;
  let fuso='America/Sao_Paulo';
  const datas=v=>new Intl.DateTimeFormat(idiomaAtividades(),{dateStyle:'medium',timeStyle:'short',timeZone:fuso||undefined}).format(v);
  const secao=(rota,titulo)=>{const bloco=el('section',null,'atividade-lista');bloco.append(el('h3',t(titulo)));rota.append(bloco);return bloco;};
  const linha=(pai,rotulo,valor)=>pai.append(el('p',t(rotulo)+' · '+valor,'hud-nota'));
  function abrir(nome) {
    aba=nome;
    for (const [id,painel] of paineis) {
      painel.hidden=id!==nome;
      botoes.get(id).setAttribute('aria-pressed',String(id===nome));
    }
    conteudo.scrollTop=0;
    clearInterval(timer);
    if (['eventos','historico'].includes(nome)) {
      render();
      if (!dados || dados.revisao!==revisao) carregar();
      if (nome==='eventos') timer=setInterval(atualizarRelogios,1000);
    }
  }
  async function carregar(operacao,id) {
    if (carregando || fechado || operando) return;
    operando=Boolean(operacao);
    carregando=true;
    erroDeRede=false;
    falha='';
    if (operando) render();
    try {
      if (operacao) {
        const r=await opcoes.consultar({aba:'eventos',operacao,id});
        if (!r.ok) falha=t(['mochila','limiteZeni','entregaPendente','lotado','fechado','personagem','tentativaSala'].includes(r.codigo)?r.codigo:'falha');
      }
      const resposta=await opcoes.consultar({aba:'eventos'});
      if (!resposta.ok) throw new Error();
      dados=resposta; base=performance.now();
    } catch { erroDeRede=true; falha=t('falha'); }
    finally { carregando=operando=false; if(!fechado) render(); }
  }
  function atualizarRelogios() {
    const agora=dados?.agora+performance.now()-base;
    for (const relogio of paineis.get('eventos').querySelectorAll('time[data-ate]')) {
      const total=Math.max(0,Math.ceil((Number(relogio.dataset.ate)-agora)/1000));
      const hh=String(Math.floor(total/3600)).padStart(2,'0');
      const mm=String(Math.floor(total/60)%60).padStart(2,'0');
      const ss=String(total%60).padStart(2,'0');
      relogio.textContent=t('faltam')+' · '+hh+':'+mm+':'+ss;
    }
  }
  function cartao(e) {
    const card=el('article',null,'hud-card atividade-evento');
    if (e.icone) {
      const img=el('img',null,'atividade-evento-icone'); img.src=e.icone; img.alt=''; card.append(img);
    }
    card.append(el('h4',textoEvento(e.nome)),el('p',textoEvento(e.descricao)));
    linha(card,'inicio',datas(e.inicio));
    card.append(el('p',t(e.estado)+' · '+t(e.modalidade),'hud-nota'));
    if (e.planeta || e.area) card.append(el('p',[e.planeta,e.area].filter(Boolean).join(' · '),'hud-nota'));
    if (e.nivelMin || e.nivelMax) linha(card,'nivel',(e.nivelMin??1)+'–'+(e.nivelMax??'∞'));
    for (const requisito of e.requisitos??[]) card.append(el('p',textoEvento(requisito),'hud-nota'));
    linha(card,'participantes',e.participantes+' / '+e.max+(e.min>1?' · ≥ '+e.min:''));
    const tempo=el('time'); tempo.dataset.ate=String(e.estado==='ACTIVE'?e.fim:e.inicio); card.append(tempo);
    if (e.estado==='OPEN' || e.inscrito) {
      const b=botao(t(e.inscrito?'sair':'entrar'),()=>carregar(e.inscrito?'sair':'entrar',e.id));
      b.disabled=operando||(!e.inscrito&&Boolean(e.elegibilidade));
      card.append(b);
      if (!e.inscrito && ['lotado','personagem','participando','tentativaSala'].includes(e.elegibilidade)) card.append(el('p',t(e.elegibilidade),'hud-nota'));
    }
    return card;
  }
  function premios(pai,lista,pendentes) {
    for (const r of lista) {
      const card=el('article',null,'hud-card');
      card.append(el('h4',textoEvento(r.nome)));
      for (const p of r.premios) linha(card,p.tipo==='fichas'?'fichas':p.tipo,p.quantidade+(p.item?' · '+(ITENS_NEGOCIAVEIS[p.item]?.nome??p.item):''));
      if (pendentes) {
        const b=botao(t('resgatar'),()=>carregar('resgatar',r.id));
        b.disabled=operando;
        card.append(b);
      } else card.append(el('p',datas(r.entregueEm),'hud-nota'));
      pai.append(card);
    }
  }
  function render() {
    if (!['eventos','historico'].includes(aba)) return;
    const painel=paineis.get(aba);
    painel.replaceChildren();
    if (falha) painel.append(el('p',falha,'hud-nota'));
    if (erroDeRede) painel.append(botao(t('repetir'),()=>carregar()));
    if (!dados) {
      if (!falha) painel.append(el('p',t('carregar'),'hud-nota'));
      return;
    }
    if (aba==='eventos') {
      linha(painel,'fichas',dados.fichas);
      const pendentes=dados.recompensas.filter(r=>r.entregueEm===null);
      if (pendentes.length) premios(secao(painel,'pendentes'),pendentes,true);
      const ativos=dados.eventos.filter(e=>['OPEN','ACTIVE'].includes(e.estado));
      const proximos=dados.eventos.filter(e=>!ativos.includes(e));
      for (const [titulo,lista] of [['ativos',ativos],['proximos',proximos]]) {
        const s=secao(painel,titulo);
        if (!lista.length) s.append(el('p',t('vazio'),'hud-nota'));
        else s.append(...lista.map(cartao));
      }
      const detalhes=el('details');
      detalhes.append(el('summary',t('calendario')));
      const seletor=el('select');
      seletor.setAttribute('aria-label',t('calendario'));
      seletor.append(new Option(t('brasilia'),'America/Sao_Paulo'),new Option(t('local'),''));
      seletor.value=fuso;
      const agenda=el('div');
      const montarAgenda=()=>agenda.replaceChildren(...(dados.eventos.length?dados.eventos.map(e=>el('p',datas(e.inicio)+' · '+textoEvento(e.nome),'hud-nota')):[el('p',t('vazio'),'hud-nota')]));
      seletor.onchange=()=>{const aberto=detalhes.open; fuso=seletor.value; render(); paineis.get('eventos').querySelector('details').open=aberto;};
      montarAgenda(); detalhes.append(seletor,agenda); painel.append(detalhes);
      atualizarRelogios();
    } else {
      const s=secao(painel,'historico');
      if (!dados.historico.length) s.append(el('p',t('vazioHistorico'),'hud-nota'));
      else {
        linha(s,'quantidadeEventos',dados.estatisticas.quantidade);
        if (dados.estatisticas.melhor) linha(s,'melhor',dados.estatisticas.melhor+'º');
      }
      for (const r of dados.historico) {
        const card=el('article',null,'hud-card');
        card.append(el('h4',textoEvento(r.nome)),el('p',t(r.estado)+' · '+datas(r.inicio),'hud-nota'));
        if (r.colocacao) linha(card,'colocacao',r.colocacao+'º');
        linha(card,'pontos',r.pontos);
        for (const [chave,valor] of Object.entries(r.bruto)) linha(card,chave,valor);
        s.append(card);
      }
      const recebidas=dados.recompensas.filter(r=>r.entregueEm!==null);
      if (recebidas.length) premios(secao(painel,'recebidas'),recebidas,false);
    }
  }
  abrir('missoes');
  return {
    abrirDaily(){abrir('daily');},
    atualizar(s) {
      mostrarMissoes(s);
      daily.atualizar(s.self.recompensaDiaria);
      const atual=s.eventos?.revisao??0;
      if (atual===revisao) return;
      revisao=atual;
      if (['eventos','historico'].includes(aba)) carregar();
    },
    fechar() { fechado=true; clearInterval(timer); daily.fechar(); },
  };
}
