import { vocacaoDoPersonagem } from '../../shared/sistemas/vocacoes.mjs';
import { nomeDaForma } from '../../shared/tecnicas/formas.mjs';
import { botao, el, numero } from './hud-elementos.mjs';
import { tAtividade as t, textoEvento } from './textos-atividades.mjs';
import { spriteVocacao } from './vocacao-retrato.mjs';

function renderizarPerfilPublico(painel,p) {
  const nome=el('h3',p.nome);
  nome.tabIndex=-1;
  const vocacao=vocacaoDoPersonagem(p.vocacao);
  const grade=el('div',null,'perfil-publico-grade');
  const visual=el('section',null,'perfil-visual perfil-publico-visual');
  const sprite=spriteVocacao(vocacao,p.aparencia);
  const skin=t(p.aparencia.skin==='natalino'?'skinNatalina':'skinBase');
  sprite.setAttribute('aria-label',vocacao.nome+' · '+skin);
  visual.append(sprite,el('strong',vocacao.nome+' · '+t('nivel')+' '+numero(p.nivel)));
  visual.append(el('p',t('skinPersonagem')+' · '+skin,'hud-nota'));
  if(p.aparencia.forma!=='base') visual.append(el('p',nomeDaForma(p.aparencia.forma),'hud-nota'));

  const secao=el('section',null,'perfil-secao');
  const atributos=el('dl',null,'perfil-atributos');
  const pares=[
    ['poderCombate',p.atributos.poder],['hpBase',p.atributos.hp],['ataqueBase',p.atributos.ataque],
    ['defesaBase',p.atributos.defesa],['mobsDerrotados',p.abates.mobs],['chefesDerrotados',p.abates.chefes],
  ];
  for(const [rotulo,valor] of pares) atributos.append(el('dt',t(rotulo)),el('dd',numero(valor)));
  secao.append(el('h4',t('atributosPublicos')),atributos);
  grade.append(visual,secao);

  const medalhas=el('section',null,'perfil-condecoracoes');
  medalhas.append(el('h4',t('condecoracoes')));
  if (!p.medalhas.length) medalhas.append(el('p',t('semDestaquesPublicos'),'hud-nota'));
  else {
    const lista=el('ul',null,'perfil-publico-medalhas');
    for (const m of p.medalhas) {
      const item=el('li'), rotulo=textoEvento(m.nome)+(m.previa?' · '+t('previaMedalha'):'');
      if(m.sprite) {
        const img=el('img',null,'condecoracao-sprite');
        img.src=m.sprite; img.alt=''; img.loading='lazy';
        item.append(img);
      }
      item.append(el('span',rotulo));
      lista.append(item);
    }
    medalhas.append(lista);
  }
  painel.replaceChildren(nome,grade,medalhas);
  nome.focus({preventScroll:true});
}

export function instalarPerfilPublico({consultar,soltarTeclas}) {
  const janela=el('dialog',null,'hud-funcional');
  const cabecalho=el('header'), titulo=el('h2',t('perfilPublico'));
  const fechar=botao('×',()=>janela.close());
  const corpo=el('div',null,'hud-funcional-corpo perfil-publico-corpo');
  const dados=el('div',null,'perfil-publico-dados');
  const voltar=botao(t('voltarRanking'),()=>janela.close());
  janela.id='perfilPublicoDialog';
  titulo.id='perfilPublicoTitulo';
  janela.setAttribute('aria-labelledby',titulo.id);
  fechar.setAttribute('aria-label','Fechar perfil público');
  cabecalho.append(titulo,fechar);corpo.append(dados,voltar);janela.append(cabecalho,corpo);
  document.body.append(janela);
  let revisao=0, origem;

  janela.addEventListener('close',()=>{
    if(janela.open)return;
    revisao++;
    delete janela.dataset.janelaPai;
    soltarTeclas();
    origem?.focus({preventScroll:true});
  });

  async function abrir(id,{gatilho,pai}={}) {
    const atual=++revisao;
    origem=gatilho??document.activeElement;
    if(pai?.open && pai.id) janela.dataset.janelaPai=pai.id;
    else delete janela.dataset.janelaPai;
    voltar.hidden=pai?.dataset.hudView!=='ranking';
    titulo.textContent=t('perfilPublico');
    const status=el('p',t('carregar'),'hud-nota');
    status.setAttribute('role','status');
    dados.replaceChildren(status);
    corpo.scrollTop=0;
    soltarTeclas();
    if(!janela.open)janela.showModal();
    try {
      const perfil=await consultar({aba:'ranking',operacao:'perfilPublico',id});
      if(atual!==revisao || !janela.open)return;
      if(!perfil.ok){status.textContent=t('perfilIndisponivel');return;}
      renderizarPerfilPublico(dados,perfil);
    } catch {
      if(atual!==revisao || !janela.open)return;
      status.textContent=t('falha');
      dados.append(botao(t('repetir'),()=>abrir(id,{gatilho,pai})));
    }
  }

  return {abrir,aberto:()=>janela.open};
}
