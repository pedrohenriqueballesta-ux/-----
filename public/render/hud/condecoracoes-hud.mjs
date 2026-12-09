import { el, botao } from './hud-elementos.mjs';
import { idiomaAtividades, tAtividade as t, textoEvento } from './textos-atividades.mjs';

export function montarCondecoracoes(container,consultar) {
  const secao=el('section',null,'perfil-condecoracoes');
  const grade=el('div',null,'condecoracoes-grade'), colecao=el('details',null,'condecoracoes-colecao');
  const lista=el('div',null,'condecoracoes-lista'), detalhe=el('div',null,'condecoracoes-detalhe'), status=el('p',null,'hud-nota');
  status.setAttribute('role','status');
  const dica=el('div',null,'condecoracao-dica');
  dica.id='condecoracaoServicoDica';
  dica.setAttribute('role','tooltip');
  dica.setAttribute('popover','manual');
  secao.append(dica);
  colecao.append(el('summary',t('colecao')),lista);
  secao.append(el('h4',t('condecoracoes')),grade,status,detalhe,colecao);
  container.append(secao);
  let dados, ocupado=false, revisao=-1, aberta=true, selecionada;
  const itensDaColecao=()=>dados.colecao.flatMap(d=>{
    if(d.fonte!=='servico' || !d.niveis.every(n=>n.sprite)) return [d.idArte?{...d,id:d.idArte}:d];
    return d.niveis.map(n=>({...d,...n,niveis:[n],obtidas:d.obtidas.filter(o=>o.meta===n.meta)}));
  });
  const melhorGrau=()=>itensDaColecao().filter(d=>d.fonte==='servico' && d.obtidas.length).at(-1)?.id;
  const idVisivel=id=>id==='tempo-de-servico'?melhorGrau():id==='fundador'?'service_founder':id;
  const arteDaColecao=d=>Boolean(d.sprite && (d.id.startsWith('service_') || d.id.startsWith('level_') || d.id.startsWith('hunter_') || d.id.startsWith('rare_boss_') || d.id.startsWith('world_boss_') || d.id.startsWith('time_chamber_') || d.id.startsWith('planetary_invasion_') || ['esferas-do-dragao','fendas-dimensionais'].includes(d.categoria)));
  const emPreparacao=d=>!d.habilitada && (d.categoria==='sala-do-tempo' || ['pendente','colecao-world-boss'].includes(d.fonte));
  const data=ms=>new Intl.DateTimeFormat(idiomaAtividades(),{dateStyle:'medium'}).format(ms);
  const marco=(d,meta)=>{
    if(d.categoria==='sala-do-tempo') return t('ondaSala')+' '+meta;
    if(d.categoria==='nivel') return t('nivel')+' '+meta;
    if(['mobs','chefes'].includes(d.categoria)) return new Intl.NumberFormat(idiomaAtividades()).format(meta)+' '+t(d.categoria==='mobs'?'monstrosDerrotados':'chefesDerrotados');
    if(d.fonte!=='servico') return String(meta);
    if(meta===12) return t('umAno');
    return meta<12 || meta%12!==0?meta+' '+t('meses'):meta/12+' '+t('anos');
  };
  function simbolo(d) {
    if(d.sprite) {
      const img=el('img',null,'condecoracao-sprite'); img.alt=''; img.src=d.sprite; img.loading='lazy'; img.decoding='async';
      return img;
    }
    const forma=el('span',String(d.obtidas.length||'–'),'condecoracao-provisoria');
    forma.setAttribute('aria-hidden','true');
    return forma;
  }
  function inspecionar(d) {
    selecionada=d.id;
    const obtida=d.obtidas.at(-1), proxima=d.niveis[d.obtidas.length];
    detalhe.replaceChildren(el('strong',textoEvento(d.nome)),el('div',textoEvento(d.descricao)),el('small',t(d.raridade)));
    if (obtida) detalhe.append(el('small',t('nivelDaMedalha')+' '+d.obtidas.length+' · '+marco(d,obtida.meta)+' · '+t('obtida')+' '+data(obtida.desbloqueadaEm)));
    else detalhe.append(el('small',t('bloqueada')));
    if (d.fonte==='servico' && !dados.criacaoConhecida) detalhe.append(el('small',t('dataDesconhecida')));
    else if (proxima) detalhe.append(el('small',t('progresso')+' · '+marco(d,d.progresso)+' / '+marco(d,proxima.meta)));
    for (const r of d.requisitos) detalhe.append(el('small',textoEvento(r)));
  }
  function fecharDica() {
    if(dica.matches(':popover-open')) dica.hidePopover();
  }
  function abrirDica(d,b) {
    dica.replaceChildren(el('strong',textoEvento(d.nome)),
      el('p',t('categoriaMedalha')+' · '+t(({nivel:'progressaoMedalha',mobs:'cacadorMedalha',chefes:'chefesRarosMedalha','world-boss':'worldBossMedalha','sala-do-tempo':'sala','invasoes-planetarias':'invasoesMedalha','esferas-do-dragao':'esferasMedalha','fendas-dimensionais':'fendasMedalha'})[d.categoria]??'servicoMedalha')),
      el('p',d.estagio?t('estagioMedalha')+' · '+textoEvento(d.estagio):t('raridadeMedalha')+' · '+t(d.raridadePendente?'raridadePendente':d.raridade)));
    if(d.fonte==='colecao-world-boss') dica.append(el('p',t('raridadeMedalha')+' · '+t(d.raridade)));
    if(d.fonte!=='pendente' || ['invasoes-planetarias','esferas-do-dragao','fendas-dimensionais'].includes(d.categoria)) dica.append(el('p',textoEvento(d.descricao)));
    const obtida=d.obtidas[0];
    if (obtida?.previa) dica.append(el('p',t('previaMedalha')));
    else if (obtida?.desbloqueadaEm!=null) dica.append(el('p',t('obtida')+' '+data(obtida.desbloqueadaEm)));
    else if (!obtida) {
      let estado='bloqueada';
      if(d.fonte==='fundacao' && !d.habilitada) estado='janelaFundador';
      if(emPreparacao(d)) estado='preparando';
      dica.append(el('p',t(estado)));
    }
    const meta=d.meta??(['nivel','mobs','chefes'].includes(d.categoria)?d.niveis[0]?.meta:null);
    if(meta) dica.append(el('p',t('requisitos')+' · '+marco(d,meta)));
    if(d.fonte==='pendente') {
      const invasao=d.categoria==='invasoes-planetarias';
      dica.append(...d.requisitos.map(r=>el('p',t(invasao?'requisitoProposto':'requisitos')+' · '+textoEvento(r))));
      if(invasao && !obtida) dica.append(el('p',t('progresso')+' · '+t('aguardandoAprovacao')));
    }
    if(!obtida && d.categoria==='esferas-do-dragao' && d.fonte==='pendente') {
      dica.append(el('p',t('requisitos')+' · '+t('aguardandoAprovacao')));
    }
    if(!obtida && d.categoria==='fendas-dimensionais' && d.fonte==='pendente') {
      dica.append(el('p',t('progresso')+' · '+t('aguardandoAprovacao')));
    }
    if(!obtida && d.categoria==='sala-do-tempo') {
      dica.append(el('p',t('melhorTentativaSala')+' · '+d.progresso+' / '+d.niveis[0].meta));
    }
    if(!obtida && d.fonte==='colecao-world-boss') {
      const total=d.niveis[0]?.meta;
      const progresso=total?d.progresso+' / '+total:String(d.progresso);
      dica.append(el('p',t('worldBossDistintos')+' · '+progresso));
    }
    if(!obtida && d.fonte==='servico' && !dados.criacaoConhecida) dica.append(el('p',t('dataDesconhecida')));
    dica.showPopover();
    const origem=b.getBoundingClientRect(), r=dica.getBoundingClientRect();
    const x=origem.right+8+r.width<=innerWidth-8?origem.right+8:origem.left-8-r.width;
    dica.style.left=Math.max(8,Math.min(innerWidth-r.width-8,x))+'px';
    const y=origem.top+r.height<=innerHeight-8?origem.top:origem.bottom-r.height;
    dica.style.top=Math.max(8,Math.min(innerHeight-r.height-8,y))+'px';
  }
  function controle(d,isGrade) {
    const temArte=arteDaColecao(d);
    const b=botao('',()=>temArte?abrirDica(d,b):inspecionar(d));
    b.className='condecoracao-botao';
    b.dataset.raridade=d.raridade;
    b.setAttribute('aria-label',textoEvento(d.nome));
    if(temArte) {
      b.classList.add('condecoracao-arte');
      b.dataset.obtida=String(Boolean(d.obtidas.length));
      b.setAttribute('aria-describedby',dica.id);
      b.addEventListener('pointerenter',e=>{ if(e.pointerType!=='touch') abrirDica(d,b); });
      b.addEventListener('pointerleave',()=>{ if(document.activeElement!==b) fecharDica(); });
      b.addEventListener('focus',()=>abrirDica(d,b));
      b.addEventListener('blur',fecharDica);
    } else {
      b.addEventListener('pointerenter',()=>inspecionar(d));
      b.addEventListener('focus',()=>inspecionar(d));
    }
    b.append(simbolo(d));
    if(!isGrade&&!temArte)b.append(el('span',textoEvento(d.nome)));
    return b;
  }
  function render() {
    if(!dados) return;
    fecharDica();
    const itens=itensDaColecao(), porId=new Map(itens.map(d=>[d.id,d]));
    const destaques=[...new Set(dados.destaques.map(idVisivel))];
    grade.replaceChildren(...destaques.filter(id=>porId.has(id)).map(id=>controle(porId.get(id),true)));
    if(!grade.childElementCount && !ocupado) status.textContent=t('semDestaques');
    lista.replaceChildren(...itens.map(d=>{
      const row=el('article',null,'condecoracao-item');
      if(arteDaColecao(d)) row.classList.add('condecoracao-item-arte');
      row.append(controle(d,false));
      if(d.obtidas.length) {
        const marcado=destaques.includes(d.id);
        const salvar=botao(t(marcado?'removerDestaque':'destaque'),()=>atualizarDados(marcado?dados.destaques.filter(id=>idVisivel(id)!==d.id):[...dados.destaques,d.id]));
        salvar.setAttribute('aria-pressed',String(marcado));
        salvar.disabled=ocupado || !marcado && dados.destaques.length>=8;
        row.append(salvar);
      } else if(!['world-boss','sala-do-tempo','invasoes-planetarias','esferas-do-dragao','fendas-dimensionais'].includes(d.categoria)) row.append(el('span',t('bloqueada'),'hud-nota'));
      return row;
    }));
    if (porId.has(selecionada)) inspecionar(porId.get(selecionada));
  }
  async function atualizarDados(ids) {
    if(!consultar || ocupado || !aberta) return;
    ocupado=true;
    status.textContent=t('carregar');
    if(ids) render();
    let erro=false;
    try {
      const r=await consultar({aba:'condecoracoes',...(ids?{operacao:'destacar',ids}:{})});
      if(!r.ok) throw new Error();
      dados=r;
    } catch { erro=true; }
    finally {
      ocupado=false;
      if(aberta) {
        status.textContent='';
        render();
        if(erro) {
          status.textContent=t('falha')+' ';
          status.append(botao(t('repetir'),()=>atualizarDados(ids)));
        }
      }
    }
  }
  const foraDaDica=e=>{if(!e.target.closest?.('.condecoracao-arte')) fecharDica();};
  window.addEventListener('pointerdown',foraDaDica);
  window.addEventListener('resize',fecharDica);
  window.addEventListener('scroll',fecharDica,true);
  return {
    atualizar(s) {
      const atual=s?.eventos?.revisaoCondecoracoes??0;
      if(atual===revisao || ocupado) return;
      revisao=atual;
      atualizarDados();
    },
    fechar(){
      aberta=false;
      fecharDica();
      window.removeEventListener('pointerdown',foraDaDica);
      window.removeEventListener('resize',fecharDica);
      window.removeEventListener('scroll',fecharDica,true);
    },
  };
}
