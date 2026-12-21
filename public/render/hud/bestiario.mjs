import { instalarCatalogoItens } from './catalogo-itens-hud.mjs';
import { instalarBosstiario } from './bosstiario.mjs';
import { COLECIONAVEIS } from '../../shared/sistemas/premium-config.mjs';
import { aplicarRaridadeItem, marcarItemInspecionavel, nomeComRaridade } from './hud-elementos.mjs';
import { ITENS_NEGOCIAVEIS } from '../../shared/sistemas/itens-negociaveis.mjs';
import { tradutor } from '../../client/i18n.mjs';
import { instalarTreinamento } from './treinamento-hud.mjs';
import { instalarPrey } from './prey-hud.mjs';
import { TREINAMENTO } from '../../shared/tecnicas/treinamento-config.mjs';
import { fecharOutrasJanelas } from './janelas-hud.mjs';

const criar = (tag,texto,classe) => { const el=document.createElement(tag); if(texto!=null)el.textContent=texto;if(classe)el.className=classe;return el; };
const numero = n => Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
const porcentagem = n => (n * 100).toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + '%';
const tempo = segundos => segundos>=3600 ? numero(segundos/3600)+' h' : segundos>=60 ? numero(segundos/60)+' min' : numero(segundos)+' s';
const intervalo = (valores,formatar=numero) => valores[0]===valores[1] ? formatar(valores[0]) : formatar(valores[0])+'–'+formatar(valores[1]);
const limpar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const retratos=new Map();

export function fichasMaisPertoDoPonto(fichas, chave = ficha => ficha.tipo) {
  const porEspecie = new Map();
  for (const ficha of fichas) {
    if (ficha.progresso.proximo !== null && !porEspecie.has(chave(ficha))) porEspecie.set(chave(ficha), ficha);
  }
  const faltam = ficha => ficha.progresso.proximo - ficha.progresso.abates;
  return [...porEspecie.values()].sort((a,b) => faltam(a) - faltam(b));
}

export function textoAcompanhamentoBestiario(ficha, idioma) {
  const t = tradutor(idioma);
  const numero = n => n.toLocaleString(idioma || 'pt-BR');
  const { abates, proximo, recompensa } = ficha.progresso;
  if (proximo === null) return t('bestiarioAcompanhamentoCompleto', { nome:ficha.nome, abates:numero(abates) });
  return t('bestiarioAcompanhamentoHud', {
    nome:ficha.nome, abates:numero(abates), meta:numero(proximo), faltam:numero(proximo-abates), pontos:numero(recompensa),
  });
}

export function retrato(tipo) {
  const original = retratos.get(tipo) ?? prepararRetrato(tipo);
  const copia = original.cloneNode();
  const copiar = () => {
    copia.getContext('2d').drawImage(original, 0, 0);
    copia.dataset.carregado = 'true';
  };
  if (original.dataset.carregado === 'true') copiar();
  else original.addEventListener('retrato-pronto', copiar, { once:true });
  return copia;
}

function prepararRetrato(tipo) {
  // A tela pode escurecer a cópia da ficha sem alterar o retrato que a Prey reutiliza.
  const canvas=criar('canvas',null,'bestiario-retrato');canvas.width=150;canvas.height=150;retratos.set(tipo,canvas);
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Retrato do inimigo');
  const desenhar=async()=>{
    // A arte só é carregada ao abrir uma ficha, sem prender a inicialização da HUD.
    const [{GOLPE},{PARADO},{PASSARO_VOO},{INSETO_VOO},{PORUNGA_VOO},{PORUNGA_BOSS_VOO},{SENTINELA_PASSO}]=await Promise.all([
      import('../../art/atlas.mjs'),import('../../art/parado.mjs'),import('../../art/fauna/passaro-voo.mjs'),import('../../art/fauna/inseto-voo.mjs'),
      import('../../art/personagens/porunga/porunga-voo.mjs'),import('../../art/personagens/porunga/porunga-boss-voo.mjs'),import('../../art/personagens/sentinela/sentinela-passo.mjs')]);
    const arte = tipo === 'freezaBoss' ? 'freezaPe' : tipo === 'yamchaBoss' ? 'yamcha' : tipo;
    const folha=({passaro:PASSARO_VOO,inseto:INSETO_VOO,porunga:PORUNGA_VOO,boss:PORUNGA_BOSS_VOO})[tipo] ||
      PARADO[arte]?.[0] || (tipo === 'subboss' ? SENTINELA_PASSO : null) || GOLPE[arte]?.[0];
    if(!folha)return;
    const img=new Image();img.src=folha.file;await img.decode();
    const [x,y,w,h]=folha.frames[0][0],escala=Math.min(134/w,134/h);
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(img,x,y,w,h,(150-w*escala)/2,(150-h*escala)/2,w*escala,h*escala);canvas.dataset.carregado='true';canvas.dispatchEvent(new Event('retrato-pronto'));
  };
  desenhar().catch(()=>canvas.setAttribute('aria-label','Retrato indisponível'));
  return canvas;
}

export function instalarBestiario(obterSnapshot, api, abrirStore) {
  let catalogo=null,selecionado=null,carregando=false;
  let fichas=null, modoBoss=false;
  const preferenciasFicha = new Map();
  let abertura=0, personagem=null, revisao=-1, versaoTreino=-1, nivelTreino=null, versaoBoss=-1;
  let acompanhamento=null, revisaoAcompanhamento=-1, salvandoAcompanhamento=false;
  let controleAcompanhamento=null;
  const t = (chave, args) => tradutor(document.documentElement.lang)(chave, args);
  const numeroLocal = n => n.toLocaleString(document.documentElement.lang || 'pt-BR');
  const metaDaEspecie = TREINAMENTO.marcos.at(-1).abates;
  const rotuloMarco = ({ abates, proximo, recompensa }) => t('treinoProximo', {
    abates:numeroLocal(proximo), faltam:numeroLocal(proximo-abates), pontos:numeroLocal(recompensa),
  });
  const metaFinal = m => m.progresso.marcos?.at(-1).abates ?? metaDaEspecie;
  function barraDeAbates(m) {
    const barra = criar('progress', null, 'bestiario-barra-abates');
    barra.max = metaFinal(m);
    barra.value = Math.min(m.progresso.abates, barra.max);
    barra.setAttribute('aria-label', t('treinoMetaAbates', { abates:numeroLocal(m.progresso.abates), meta:numeroLocal(barra.max) }));
    return barra;
  }
  const localDaCriatura = m => [m.nomePlaneta,m.local].filter(Boolean).join(' · ');
  const faixaDaHunt = m => m.recomendado ? 'Nv. '+intervalo(m.recomendado) : null;
  function retratoDaFicha(m) {
    const imagem = m.tipo ? retrato(m.tipo) : criar('canvas',null,'bestiario-retrato');
    imagem.classList.toggle('bestiario-silhueta', !m.abates);
    return imagem;
  }
  const janela=criar('dialog',null,'bestiario');janela.id='bestiarioDialog';janela.setAttribute('aria-labelledby','bestiarioTitulo');
  const header=criar('header'),titulo=criar('h2','Enciclopédia');titulo.id='bestiarioTitulo';
  const fechar=criar('button','✕');fechar.type='button';fechar.setAttribute('aria-label','Fechar Enciclopédia');fechar.onclick=()=>janela.close();header.append(titulo,fechar);
  const filtros=criar('div',null,'bestiario-filtros');
  const busca=criar('input');busca.type='search';busca.placeholder='Buscar inimigo ou hunt';busca.setAttribute('aria-label','Buscar inimigo ou hunt');
  const planeta=criar('select');planeta.setAttribute('aria-label','Filtrar por planeta');
  filtros.append(busca,planeta);
  const ordenar=criar('button',t('bestiarioMaisPerto'),'bestiario-ordenar');
  ordenar.type='button';ordenar.setAttribute('aria-pressed','false');
  ordenar.onclick=()=>{
    ordenar.setAttribute('aria-pressed',String(ordenar.getAttribute('aria-pressed')!=='true'));
    selecionado=null;
    lista.scrollTop=0;
    filtrar();
  };
  filtros.append(ordenar);
  const corpo=criar('div',null,'bestiario-corpo'),lista=criar('nav',null,'bestiario-lista'),detalhe=criar('section',null,'bestiario-detalhe');lista.setAttribute('aria-label','Inimigos do bestiário');detalhe.setAttribute('aria-live','polite');corpo.append(lista,detalhe);
  const retratosVisiveis = new IntersectionObserver(entradas => {
    for (const { target, isIntersecting } of entradas) if (isIntersecting && lista.contains(target)) {
      retratosVisiveis.unobserve(target);
      const ficha = catalogo.find(m => m.id === target.dataset.inimigo);
      const imagem = retratoDaFicha(ficha);
      imagem.setAttribute('aria-hidden', 'true');
      target.prepend(imagem);
    }
  }, { root: lista });
  const resumo=criar('p','Carregando catálogo…','bestiario-resumo');resumo.setAttribute('role','status');
  const abas=criar('nav',null,'enciclopedia-abas');abas.setAttribute('aria-label','Seções da Enciclopédia');
  const painelBestiario=criar('section',null,'enciclopedia-painel');painelBestiario.id='enciclopediaBestiario';
  const pontos=criar('p',null,'treinamento-saldo');
  painelBestiario.append(filtros,pontos,resumo,corpo);
  const painelBoss=criar('section',null,'enciclopedia-painel');painelBoss.id='enciclopediaBosstiario';painelBoss.hidden=true;
  const faixaBoss=criar('div',null,'bosstiario-melhorias');
  const boss=instalarBosstiario({ criar, painel:faixaBoss, numero:numeroLocal,
    comprar:dados=>api({ aba:'bosstiario', ...dados }) });
  const painelTreino=criar('section',null,'enciclopedia-painel treinamento-painel');painelTreino.id='enciclopediaTreinamento';painelTreino.hidden=true;
  const treino=instalarTreinamento({ criar, painel:painelTreino, t, numero:numeroLocal,
    comprar: dados => api({ aba:'treinamento', ...dados }), atualizarSaldo: texto => { pontos.textContent=texto; } });
  const painelItens=criar('section',null,'enciclopedia-painel');painelItens.id='enciclopediaItens';painelItens.hidden=true;
  // Prey (16/12/2026): aba depois de Itens, no lugar marcado pelo Pedro.
  const painelPrey=criar('section',null,'enciclopedia-painel prey-painel');painelPrey.id='enciclopediaPrey';painelPrey.hidden=true;
  const prey=instalarPrey({ criar, painel:painelPrey, acao:api, retrato, numero:numeroLocal, abrirStore });
  const grade=criar('div',null,'enciclopedia-grade-itens');painelItens.append(grade);
  const itens = [
    ...Object.values(ITENS_NEGOCIAVEIS).filter(item => !item.tier),   // a Forja cria variantes com tier; a Enciclopédia mostra só a peça
    ...Object.entries(COLECIONAVEIS).map(([id, item]) => ({
      id, nome:item.nome, icone:item.imagem, tipo:'colecionavel', categoria:item.tipo
    }))
  ];
  const mostrarItens=instalarCatalogoItens({ grade, itens, criarCard(item) {
    const cartao=marcarItemInspecionavel(criar('article',null,'enciclopedia-item'),item.id);
    aplicarRaridadeItem(cartao,item.id);
    cartao.dataset.enciclopediaItem=item.id;
    const img=criar('img');img.src=item.icone;img.alt='';img.loading='lazy';img.dataset.ancoraInspecao='';
    const nome=nomeComRaridade(criar('strong',item.nome),item.id);
    const detalhe=criar('small',item.categoria ?? ('Peso unitário · '+numero(item.peso)+' kg'));
    cartao.append(img,nome,detalhe);
    return cartao;
  }});
  let itensMontados=false;
  function atualizarPlanetas() {
    const todos = criar('option','Todos os planetas');
    todos.value = '';
    const opcoes = new Map((catalogo ?? []).filter(m=>m.planeta).map(m=>[m.planeta,m.nomePlaneta]));
    planeta.replaceChildren(todos,...[...opcoes].map(([id,nome])=>{
      const opcao=criar('option',nome);
      opcao.value=id;
      return opcao;
    }));
  }
  function selecionarCatalogo(chefes) {
    if (chefes === modoBoss) return;
    preferenciasFicha.set(modoBoss,{ selecionado, busca:busca.value, planeta:planeta.value,
      ordenar:ordenar.getAttribute('aria-pressed'), lista:lista.scrollTop, detalhe:detalhe.scrollTop });
    modoBoss=chefes;
    const estado=preferenciasFicha.get(modoBoss);
    const painel=modoBoss?painelBoss:painelBestiario;
    painel.append(filtros,modoBoss?faixaBoss:pontos,resumo,corpo);
    lista.setAttribute('aria-label',modoBoss?'Chefes do Bosstiário':'Inimigos do Bestiário');
    const buscar=modoBoss?'Buscar chefe ou hunt':'Buscar inimigo ou hunt';
    busca.placeholder=buscar;
    busca.setAttribute('aria-label',buscar);
    selecionado=estado?.selecionado ?? null;
    busca.value=estado?.busca ?? '';
    ordenar.setAttribute('aria-pressed',estado?.ordenar ?? 'false');
    catalogo=fichas?.[modoBoss?'chefes':'inimigos'] ?? null;
    atualizarPlanetas();
    planeta.value=estado?.planeta ?? '';
    if (catalogo) {
      filtrar();
      lista.scrollTop=estado?.lista ?? 0;
      detalhe.scrollTop=estado?.detalhe ?? 0;
    }
  }
  function selecionarAba(nome) {
    painelBestiario.hidden=nome!=='bestiario';painelBoss.hidden=nome!=='bosstiario';painelItens.hidden=nome!=='itens';painelTreino.hidden=nome!=='treinamento';painelPrey.hidden=nome!=='prey';
    for (const botao of abas.children) botao.setAttribute('aria-pressed',String(botao.dataset.enciclopediaAba===nome));
    if (nome==='bestiario' || nome==='bosstiario') selecionarCatalogo(nome==='bosstiario');
    if (nome==='itens' && !itensMontados) { mostrarItens();itensMontados=true; }
    if (nome==='prey') prey.atualizar(obterSnapshot()?.self?.prey);
  }
  for (const [nome,rotulo,id] of [['bestiario','Bestiário',painelBestiario.id],['bosstiario','Bosstiário',painelBoss.id],['treinamento',t('treinoAba'),painelTreino.id],['itens','Itens',painelItens.id],['prey','Prey',painelPrey.id]]) {
    const botao=criar('button',rotulo);botao.type='button';botao.dataset.enciclopediaAba=nome;
    botao.setAttribute('aria-controls',id);botao.onclick=()=>selecionarAba(nome);abas.append(botao);
  }
  janela.append(header,abas,painelBestiario,painelBoss,painelTreino,painelItens,painelPrey);document.body.append(janela);
  const tabela = pares => {const dl=criar('dl');for(const [k,v]of pares)dl.append(criar('dt',k),criar('dd',v));return dl;};
  function atualizarControleAcompanhamento() {
    if (!controleAcompanhamento) return;
    const { botao, tipo } = controleAcompanhamento;
    const ativo=acompanhamento?.tipo===tipo;
    botao.disabled=salvandoAcompanhamento;
    botao.setAttribute('aria-pressed',String(ativo));
    botao.textContent=t(ativo?'bestiarioPararAcompanhamento':'bestiarioAcompanhar');
  }
  function receberAcompanhamento(ficha, versao) {
    if (!(versao >= revisaoAcompanhamento)) return;
    if (versao===revisaoAcompanhamento && ficha?.id===acompanhamento?.id) return;
    acompanhamento=ficha;
    revisaoAcompanhamento=versao;
    atualizarControleAcompanhamento();
  }
  async function alternarAcompanhamento(ficha, status) {
    if (salvandoAcompanhamento) return;
    const atual=abertura;
    salvandoAcompanhamento=true;
    atualizarControleAcompanhamento();
    status.textContent='';
    try {
      const id=acompanhamento?.tipo===ficha.tipo?null:ficha.id;
      const resultado=await api({aba:'bestiario',operacao:'acompanhar',id});
      if (atual!==abertura) return;
      if (!resultado.ok) throw new Error('Acompanhamento recusado');
      receberAcompanhamento(resultado.acompanhado,resultado.revisao);
    } catch {
      if (atual===abertura) status.textContent=t('bestiarioErroAcompanhamento');
    } finally {
      if (atual===abertura) { salvandoAcompanhamento=false;atualizarControleAcompanhamento(); }
    }
  }
  const exibir = m => {
    selecionado=m.id;
    for(const botao of lista.children)botao.setAttribute('aria-pressed',String(botao.dataset.inimigo===m.id));
    const topo=criar('div',null,'bestiario-apresentacao'),nomes=criar('div');
    if (m.categoria) nomes.append(criar('p',m.categoria,'bestiario-categoria'));
    nomes.append(criar('h3',m.nome),criar('p',localDaCriatura(m)));
    if (m.recomendado) nomes.append(criar('p',faixaDaHunt(m)));
    topo.append(retratoDaFicha(m),nomes);
    detalhe.replaceChildren(topo);
    const outrasHunts=[...new Set(catalogo.filter(ficha=>m.tipo && ficha.tipo===m.tipo).map(localDaCriatura))]
      .filter(local=>local!==localDaCriatura(m));
    if (outrasHunts.length) detalhe.append(criar('p',t('bestiarioTambemEm',{locais:outrasHunts.join(', ')}),'bestiario-nota'));
    if (m.progresso) {
      const { abates, pontos, proximo } = m.progresso;
      const saldo=modoBoss ? `${numeroLocal(abates)} abates · ${numeroLocal(pontos)} Pontos de Boss` :
        t('treinoEspecie', { abates:numeroLocal(abates), pontos:numeroLocal(pontos) });
      detalhe.append(criar('p', saldo, 'treinamento-saldo'),
        barraDeAbates(m), criar('p', proximo === null ? t('treinoCompleto') : rotuloMarco(m.progresso)));
      if (modoBoss) {
        const metas=criar('ul',null,'bosstiario-marcos');
        for (const marco of m.progresso.marcos) {
          const completo=abates>=marco.abates;
          const linha=criar('li',`${numeroLocal(marco.abates)} abates · +${numeroLocal(marco.pontos)} pts${completo?' ✓':''}`,completo?'concluido':null);
          metas.append(linha);
        }
        detalhe.append(metas);
      }
    }
    controleAcompanhamento=null;
    if (!modoBoss) {
      const acompanhar=criar('button',null,'bestiario-ordenar');acompanhar.type='button';
      const statusAcompanhamento=criar('p',null,'bestiario-nota');statusAcompanhamento.setAttribute('role','status');
      acompanhar.onclick=()=>alternarAcompanhamento(m,statusAcompanhamento);
      controleAcompanhamento={botao:acompanhar,tipo:m.tipo};
      atualizarControleAcompanhamento();
      detalhe.append(acompanhar,statusAcompanhamento);
    }
    if (!m.abates) {
      detalhe.append(criar('p',m.coletivo?'Participe de uma vitória contra este chefe para revelar a ficha.':
        'Derrote esta criatura nesta hunt para revelar a ficha.','bestiario-desbloqueio'));
      return;
    }
    if (m.coletivo) {
      detalhe.append(criar('p','Consulte o evento para ver as recompensas coletivas.','bestiario-nota'));
      return;
    }
    const atributos=tabela([['Nível da criatura',numero(m.nivel)],['HP máximo',numero(m.hp)],['Ataque',numero(m.ataque)],['Defesa',numero(m.defesa)],['XP base por abate',numero(m.xp)+' XP'],['Zeni por abate',intervalo(m.zeni)+' Z'],(m.aparece?['Aparece',m.aparece]:m.aparecimento?['Aparece','Sorteio por hora de caça · '+m.aparecimento.categoria+' ('+numero(m.aparecimento.chance*100)+'%)']:m.chefeDeTask?['Aparece','Ao cumprir a task da hunt']:['Renascimento',intervalo(m.renascimento,tempo)]),['Velocidade',numero(m.velocidade)],['Comportamento',m.agressivo?'Agressivo':'Reage ao ser atacado'],['Ataques',m.ataques],['Raio de percepção',numero(m.aggro)+' unidades'],['Limite de perseguição',numero(m.perseguicao)+' unidades']]);
    detalhe.append(atributos, criar('h4','Drops possíveis'));
    if (!m.drops) {
      const progresso = numero(m.abates)+' / '+numero(m.abatesParaDrops);
      detalhe.append(criar('p','Derrote esta criatura mais vezes nesta hunt para revelar os drops e as chances. '+progresso+' abates.','bestiario-desbloqueio'));
    } else {
      const drops=criar('ul',null,'bestiario-drops');
      const sorte=obterSnapshot()?.self?.stats?.lootChance;
      for(const drop of m.drops){const chance=drop.chance ?? (sorte!=null?drop.fracaoLoot*sorte:null);const texto=(chance!=null?porcentagem(chance)+' por abate':porcentagem(drop.fracaoLoot)+' da chance de loot do personagem')+(drop.quantidade?' · '+drop.quantidade[0]+' a '+drop.quantidade[1]+' un.'+(drop.queda?' (quanto mais, mais raro)':''):'');const li=marcarItemInspecionavel(criar('li'),drop.item);const img=criar('img');img.dataset.ancoraInspecao='';img.src=ITENS_NEGOCIAVEIS[drop.item].icone;img.alt='';li.append(img,nomeComRaridade(criar('span',drop.nome),drop.item),criar('b',texto));drops.append(li);}
      detalhe.append(drops,criar('p','O XP base é reduzido gradualmente quando a criatura está abaixo do seu nível. O Cristal Azul depende da chance de loot do seu personagem. A semente e os drops da criatura têm sorteios independentes. O peso disponível limita a coleta.','bestiario-nota'));
    }
    for(const nota of m.observacoes)detalhe.append(criar('p',nota,'bestiario-aviso'));
  };
  const filtrar = () => {
    if(!catalogo)return;
    const termo=limpar(busca.value.trim());
    const filtradas=catalogo.filter(m=>(!planeta.value||m.planeta===planeta.value)&&limpar(m.nome+' '+localDaCriatura(m)).includes(termo));
    const porProximidade=ordenar.getAttribute('aria-pressed')==='true';
    const itens=porProximidade?fichasMaisPertoDoPonto(filtradas,modoBoss?m=>m.id:undefined):filtradas;
    resumo.textContent=itens.length+' de '+catalogo.length+(modoBoss?' chefes':' inimigos');
    const posicao = lista.scrollTop;
    retratosVisiveis.disconnect();
    lista.replaceChildren(...itens.map(m => {
      const botao = criar('button');
      botao.type = 'button';
      botao.dataset.inimigo = m.id;
      const nomes = criar('span', null, 'bestiario-lista-nomes');
      nomes.append(criar('strong',m.nome),criar('small',localDaCriatura(m)));
      if (m.recomendado) nomes.append(criar('small',faixaDaHunt(m)));
      if (m.categoria) nomes.append(criar('small',m.categoria));
      if (m.progresso) {
        const { abates, proximo } = m.progresso;
        const texto=proximo===null?t('treinoCompleto'):porProximidade?t('bestiarioFaltam',{abates:numeroLocal(proximo-abates)}):
          t('treinoMetaAbates',{abates:numeroLocal(abates),meta:numeroLocal(metaFinal(m))});
        nomes.append(barraDeAbates(m),criar('small',texto));
      }
      botao.append(nomes);
      botao.onclick = () => exibir(m);
      return botao;
    }));
    lista.scrollTop = posicao;
    for (const botao of lista.children) retratosVisiveis.observe(botao);
    if(!itens.length){controleAcompanhamento=null;detalhe.replaceChildren(criar('p',porProximidade?t('bestiarioSemMarco'):'Nenhum inimigo encontrado.'));return;}
    exibir(itens.find(m=>m.id===selecionado)||itens[0]);
  };
  busca.oninput=filtrar;planeta.onchange=filtrar;
  janela.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();janela.close();}});
  async function carregar() {
    if (carregando) return;
    const atual = abertura;
    const nivel = obterSnapshot()?.self?.treinamentoNivel;
    carregando = true;
    if (!catalogo) resumo.textContent = 'Carregando catálogo…';
    try {
      const resposta = await fetch('/api/bestiario');
      if (!resposta.ok) throw new Error('Não foi possível carregar o bestiário.');
      const dados = await resposta.json();
      if (atual !== abertura || !janela.open || personagem !== obterSnapshot()?.selfId) return;
      fichas = { inimigos:dados.inimigos, chefes:dados.chefes };
      const primeiraCarga = !catalogo;
      catalogo = fichas[modoBoss?'chefes':'inimigos'];
      if (primeiraCarga) atualizarPlanetas();
      revisao = dados.revisao;
      receberAcompanhamento(dados.acompanhado,dados.revisao);
      nivelTreino = nivel;
      versaoTreino = dados.treinamento.versao;
      treino.aplicar(dados.treinamento);
      boss.aplicar(dados.bosstiario);
      prey.aplicarCatalogo(dados.prey);
      versaoBoss = boss.versao();
      treino.zonaSegura(obterSnapshot()?.self?.treinamentoZonaSegura ?? dados.treinamento.podeRedistribuir);
      const rolagem = detalhe.scrollTop;
      filtrar();
      detalhe.scrollTop = rolagem;
    } catch {
      if (atual !== abertura || !janela.open) return;
      revisao = obterSnapshot()?.self?.bestiarioRevisao ?? -1;
      nivelTreino = nivel;
      versaoTreino = obterSnapshot()?.self?.treinamentoVersao ?? -1;
      versaoBoss = obterSnapshot()?.self?.bosstiarioVersao ?? -1;
      resumo.textContent = 'Não foi possível atualizar o bestiário.';
      const tentar = criar('button','Tentar novamente');
      tentar.type = 'button';
      tentar.onclick = carregar;
      detalhe.replaceChildren(tentar);
    } finally {
      if (atual === abertura) carregando = false;
    }
  }
  function abrir(aba) {
    if (!janela.open) {
      abertura++;
      personagem = obterSnapshot()?.selfId;
      revisao = -1;
      nivelTreino = null;
      versaoTreino = -1;
      versaoBoss = -1;
      catalogo = null;
      fichas = null;
      acompanhamento=null;
      revisaoAcompanhamento=-1;
      salvandoAcompanhamento=false;
      controleAcompanhamento=null;
      ordenar.textContent=t('bestiarioMaisPerto');
      treino.reiniciar();
      boss.reiniciar();
      for (const botao of abas.children) if (botao.dataset.enciclopediaAba === 'treinamento') botao.textContent = t('treinoAba');
      carregando = false;
      retratosVisiveis.disconnect();
      lista.replaceChildren();
      detalhe.replaceChildren();
      selecionarAba(aba);
      janela.show();
      carregar();
    } else selecionarAba(aba);
  }
  return {
    alternar() {
      if (janela.open) janela.close();
      else abrir('bestiario');
    },
    abrirTreinamento(tecnica = null) {
      fecharOutrasJanelas(janela);
      abrir('treinamento');
      treino.focar(tecnica);
    },
    atualizar() {
      if (!janela.open || (painelBestiario.hidden && painelBoss.hidden && painelTreino.hidden && painelPrey.hidden)) return;
      const snapshot = obterSnapshot();
      if (!snapshot?.self || snapshot.selfId !== personagem) { janela.close(); return; }
      const self = snapshot.self;
      if (!painelPrey.hidden) prey.atualizar(self.prey);
      receberAcompanhamento(snapshot.bestiarioAcompanhado,self.bestiarioRevisao);
      treino.zonaSegura(self.treinamentoZonaSegura);
      if (self.bestiarioRevisao > revisao || self.treinamentoVersao > versaoTreino || self.treinamentoNivel !== nivelTreino ||
          (!painelBoss.hidden && self.bosstiarioVersao > Math.max(versaoBoss,boss.versao()))) carregar();
    }
  };
}
