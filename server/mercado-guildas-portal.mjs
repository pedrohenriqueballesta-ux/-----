import { randomUUID } from 'node:crypto';
import { FalhaAuth, digest } from './auth.mjs';
import { createPlayer, reconciliarSlots, atualizarCapacidade } from '../public/shared/nucleo/characters.mjs';
import { produtoMarket, ofertaExpirada, ZENI_DOURADO_MARKET } from '../public/shared/sistemas/mercado.mjs';
import { exportarDeposito, totaisDoDeposito } from '../public/shared/sistemas/deposito.mjs';
import { ITENS_NEGOCIAVEIS, saldoReal } from '../public/shared/sistemas/itens-negociaveis.mjs';
import { vocacaoDoPersonagem } from '../public/shared/sistemas/vocacoes.mjs';
import { RARIDADES_ITENS, descricaoItem } from '../public/shared/sistemas/catalogo-itens.mjs';
import { privacidadeDaFicha } from './comunidade-portal.mjs';

const DIA = 86400000;
const antes = texto => String(texto ?? '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
const erro = (code, status = 409) => { throw new FalhaAuth(code, status); };
const acoesMercado = new Set(['anunciar', 'comprar', 'cancelar', 'receber']);
const acoesGuilda = new Set(['criar','editar','solicitar','responderConvite','convidar','responderSolicitacao','cargo','expulsar','transferir','sair','dissolver']);
const criticas = new Set(['cargo','expulsar','transferir','dissolver']);
const qualidades = ['comum','incomum','raro','epico','lendario','store'];
const rotulos = { arma:'Equipamentos', equipamento:'Equipamentos', consumivel:'Consumíveis', material:'Materiais', moeda:'Moeda', especial:'Especiais' };
const pagina = (linhas, q, limite = 20) => {
  const paginas = Math.max(1, Math.ceil(linhas.length / limite)), numero = Number(q.get('pagina'));
  const atual = Number.isSafeInteger(numero) ? Math.min(paginas, Math.max(1, numero)) : 1;
  return { total: linhas.length, pagina: atual, paginas, linhas: linhas.slice((atual - 1) * limite, atual * limite) };
};
const catalogo = new Map([...Object.keys(ITENS_NEGOCIAVEIS), ZENI_DOURADO_MARKET].flatMap(id => {
  const i = produtoMarket(id);
  if (!i) return [];
  const categoria = i.slot ? 'equipamento' : i.tipo ?? (id === ZENI_DOURADO_MARKET ? 'moeda' : 'especial');
  return [[id, { id, nome: i.nome, icone: i.icone, raridade: i.raridade ?? null, categoria,
    categoriaNome: rotulos[categoria] ?? categoria, nivel: i.nivel ?? null, vocacao: i.vocacao ?? null,
    detalhes: id === ZENI_DOURADO_MARKET ? 'Moeda premium registrada na carteira da conta.' : descricaoItem(i) }]];
}));
const categorias = [...new Map([...catalogo.values()].map(i => [i.categoria, i.categoriaNome]))];

export function criarOperacoesPortal({ jogo, auth, economia, estado, sessoes, conectados, bazaar, comunidade, admin, gravar, demonstracao = false }) {
  const { mercado, guildas } = jogo;
  estado.recibos ??= {};
  estado.denuncias ??= [];
  estado.auditoria ??= [];
  estado.pausas ??= { mercado: false, guildas: false };
  const cPorMercado = id => [...auth.contas.values()].flatMap(a => a.personagens).find(c => c.save.mercadoId === id);
  const pessoas = () => [...auth.contas.values()].flatMap(a => a.personagens.map(c => {
    const p = sessoes(c.id);
    return { id: c.save.mercadoId, nome: c.save.name, nivel: p?.levelReal ?? p?.level ?? c.save.level ?? 1,
      vocacao: vocacaoDoPersonagem(c.save), kills: p?.kills ?? c.save.kills ?? 0, c };
  }));
  const quer = (a,id) => auth.dono(a,id);
  const conferir = c => {
    if (bazaar.personagemBloqueado(c.id)) erro('bloqueioBazaar', 403);
  };

  function mercadoAcao(p, carteira, operacao, dados, { acesso, c } = {}) {
    const portal = Boolean(c);
    if (!acoesMercado.has(operacao)) erro('rotaInvalida', 404);
    if (estado.pausas.mercado && !['receber','cancelar'].includes(operacao)) erro('funcaoPausada', 503);
    if (portal) {
      conferir(c);
      if (sessoes(c.id)) erro('personagemEmJogo');
      if (c.save.godmode) erro('personagemEmTeste');
    }
    const anterior = mercado.exportar();
    const bolsa = { inventory: { ...p.inventory }, entregasPremium: { ...p.entregasPremium }, slots: structuredClone(p.slots), deposito: structuredClone(p.deposito),
      stats: { ...p.stats }, hp: p.hp, ki: p.ki, zeni: p.zeni, zeniReal: p.zeniReal };
    const saldo = carteira.saldo, save = c?.save;
    const opts = { portal };
    const vendedorId = operacao === 'comprar' ? mercado.ofertas.get(dados.id)?.vendedorId : null;
    let r;
    try {
      r = operacao === 'anunciar' ? mercado.anunciar(p, dados, 0, carteira, opts)
        : operacao === 'receber' ? mercado.receber(p, opts) : mercado[operacao](p, dados, carteira, opts);
      if (!r.ok) return r;
      reconciliarSlots(p);
      atualizarCapacidade(p);
      if (portal) c.save = { ...save, inventory: p.inventory, entregasPremium: p.entregasPremium,
        ...(save.inventory ? {} : { equipamentos: p.equipamentos, setInicialProcessado: true }),
        slots: p.slots, deposito: exportarDeposito(p.deposito), zeni: p.zeni };
      persistirRecibo(acesso, dados, r);
    } catch (e) {
      mercado.restaurar(anterior);
      carteira.saldo = saldo;
      Object.assign(p, bolsa);
      if (c) c.save = save;
      throw e;
    }
    if (operacao === 'comprar') jogo.avisarVenda(vendedorId, r);   // só depois de gravado
    return r;
  }

  function guildaAcao(p, operacao, d, acesso, dadosPessoas = pessoas(), guardarRecibo = false) {
    if (!acoesGuilda.has(operacao)) erro('rotaInvalida', 404);
    if (estado.pausas.guildas) erro('funcaoPausada', 503);
    const alvo = ['convidar', 'responderSolicitacao'].includes(operacao) && cPorMercado(d.alvo);
    if (alvo) conferir(alvo);
    const anterior = guildas.exportar(), n = estado.auditoria.length;
    const grupo = guildas.lista.get(d.guilda) ?? guildas.doJogador(p.mercadoId);
    try {
      const r = guildas.processar(p, { ...d, operacao }, dadosPessoas);
      if (!r.ok) return r;
      const g = grupo ?? guildas.doJogador(p.mercadoId);
      estado.auditoria.push({ tipo: 'guilda', operacao, quando: Date.now(), conta: acesso.conta.id,
        personagem: p.mercadoId, alvo: d.alvo ?? null, guilda: g?.id ?? null, nomeGuilda:g?.nome ?? null,
        ...(['responderSolicitacao','responderConvite'].includes(operacao)&&{aceitou:d.aceitar}) });
      persistirRecibo(guardarRecibo ? acesso : null, d, r);
      comunidade.invalidar();
      return r;
    } catch (e) {
      guildas.restaurar(anterior);
      estado.auditoria.length = n;
      throw e;
    }
  }

  const chave = (a,d) => a && a.conta.id + ':' + d.chave;
  const assinatura = d => digest(JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k])=>k!=='senha'&&k!=='chave').sort())));
  function repetido(a,d) {
    if (typeof d.chave !== 'string' || !/^[a-f0-9-]{36}$/i.test(d.chave)) erro('requisicaoInvalida', 400);
    const r = estado.recibos[chave(a,d)];
    if (r && r.assinatura !== assinatura(d)) erro('chaveRepetida');
    return r?.resultado;
  }
  function persistirRecibo(a,d,resultado) {
    const k = chave(a,d);
    if (k) estado.recibos[k] = { assinatura: assinatura(d), resultado };
    try { gravar(Boolean(a)); }
    catch {
      if (k) delete estado.recibos[k];
      erro('persistenciaOperacao', 503);
    }
  }

  function projetarOferta(o) {
    return { id:o.id, item:catalogo.get(o.item), quantidade:o.quantidade, unitario:o.preco,
      total:o.quantidade*o.preco, publicadoEm:o.criadoEm>1e12?o.criadoEm:null, expiraEm:o.expiraEm??null, expirada:ofertaExpirada(o) };
  }

  function mercadoPublico(q) {
    if(q.has('oferta')){
      const o=mercado.ofertas.get(q.get('oferta'));
      if(!o||ofertaExpirada(o)||!catalogo.has(o.item))erro('ofertaIndisponivel',404);
      return projetarOferta(o);
    }
    const id = q.get('item'), i = id && catalogo.get(id);
    if (id && !i) erro('itemNaoEncontrado',404);
    let ofertas = [...mercado.ofertas.values()].filter(o=>catalogo.has(o.item)&&!ofertaExpirada(o));
    if (id) {
      const dias = [1,7,30,90].includes(Number(q.get('dias'))) ? Number(q.get('dias')) : 7;
      const inicio = Date.now() - dias * DIA;
      const trades = mercado.historico.filter(h=>h.tipo==='compra'&&h.item===id&&h.quando>=inicio);
      const quantidade = trades.reduce((n,t)=>n+t.quantidade,0), valor = trades.reduce((n,t)=>n+t.total,0);
      ofertas = ofertas.filter(o=>o.item===id).sort((a,b)=>a.preco-b.preco);
      const grupos = new Map(), passo = dias===1 ? 3600000 : DIA;
      for (const t of trades) {
        const k = Math.floor(t.quando / passo)*passo, balde = grupos.get(k) ?? { quando:k, soma:0, quantidade:0 };
        balde.soma += t.total; balde.quantidade += t.quantidade; grupos.set(k,balde);
      }
      return { item:i, dias, menor:ofertas[0]?.preco??null, quantidade, media:quantidade ? valor/quantidade : null,
        serie:[...grupos.values()].sort((a,b)=>a.quando-b.quando).map(g=>({quando:g.quando,preco:g.soma/g.quantidade,quantidade:g.quantidade})),
        ultimas:trades.slice(-20).reverse().map(({quando,preco,quantidade,total})=>({quando,preco,quantidade,total})),
        ...pagina(ofertas.map(projetarOferta),q) };
    }
    const busca=antes(q.get('q')).slice(0,60), atributos=antes(q.get('atributos')).slice(0,80);
    const min=(k,v)=>q.get(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : v;
    ofertas = ofertas.filter(o=>{
      const i=catalogo.get(o.item);
      return q.get('tipo')!=='compra' && [null,'','principal'].includes(q.get('servidor')) && antes(i.nome).includes(busca) &&
        (!q.get('categoria')||i.categoria===q.get('categoria')) && (!q.get('raridade')||i.raridade===q.get('raridade')) &&
        (!q.get('vocacao')||!i.vocacao||i.vocacao===q.get('vocacao')) && antes(i.detalhes).includes(atributos) &&
        (i.nivel??0)>=min('nivelMin',0)&&(i.nivel??0)<=min('nivelMax',1000)&&o.preco>=min('precoMin',0)&&o.preco<=min('precoMax',Infinity);
    });
    const ordem = q.get('ordem');
    ofertas.sort((a,b)=>ordem==='preco'?a.preco-b.preco:ordem==='quantidade'?b.quantidade-a.quantidade:
      ordem==='raridade'?qualidades.indexOf(catalogo.get(b.item).raridade)-qualidades.indexOf(catalogo.get(a.item).raridade):b.criadoEm-a.criadoEm);
    return { categorias, raridades: Object.entries(RARIDADES_ITENS), catalogo:[...catalogo.values()].map(({id,nome})=>({id,nome})),
      ...pagina(ofertas.map(projetarOferta),q) };
  }

  function personagemVisivel(p, online) {
    const priv=privacidadeDaFicha(p?.c);
    const demo=demonstracao&&p?.c.demonstracaoPortal===true;
    if(!p||!priv.perfil||p.c.bot||(!demo&&(p.c.teste||p.c.demonstracaoPortal))) return {nome:null,nivel:null,vocacao:null,online:null};
    return { nome:p.nome,nivel:p.nivel,vocacao:p.vocacao.nome,online:priv.online?online.has(p.c.id):null, demo };
  }

  function guildaPublica(q) {
    const id=q.get('id'), texto=antes(q.get('q')).slice(0,60), ranks=comunidade.estatisticasGuildas();
    const porId=new Map(pessoas().map(p=>[p.id,p])), ativos=new Set(conectados().map(p=>p.personagemId));
    const projetar=g=>({
      id:g.id,nome:g.nome,sigla:g.sigla,descricao:g.descricao,emblema:g.emblema,criadaEm:g.criadoEm??null,
      recrutando:g.recrutando!==false,requisito:g.requisito,vocacoes:g.vocacoes??[],apresentacao:g.apresentacao??'',
      lider:personagemVisivel(porId.get(g.membros.find(m=>m.cargo==='lider')?.id),ativos).nome,
      total:g.membros.length,posicao:ranks.get(g.sigla)?.posicao??null,abates:ranks.get(g.sigla)?.valor??null,
      ...(id&&{membros:g.membros.map(m=>({...personagemVisivel(porId.get(m.id),ativos),cargo:m.cargo}))})
    });
    if(id){
      const g=guildas.lista.get(id);
      if(!g)erro('guildaNaoEncontrada',404);
      return projetar(g);
    }
    const linhas=[...guildas.lista.values()].filter(g=>(q.get('recrutando')!=='1'||g.recrutando!==false)&&
      antes(g.nome+' '+g.sigla).includes(texto)).map(projetar).sort((a,b)=>(a.posicao??Infinity)-(b.posicao??Infinity)||a.nome.localeCompare(b.nome,'pt-BR'));
    return pagina(linhas,q);
  }

  function privado(acesso, area, q) {
    if(area==='gestao'){
      if(!admin(acesso.conta))erro('permissaoNegada',403);
      return { pausas:estado.pausas, denuncias:estado.denuncias.slice(-100).reverse(),
        auditoria:estado.auditoria.slice(-100).reverse(), ofertas:[...mercado.ofertas.values()].slice(-100).map(o=>({...projetarOferta(o),vendedor:o.vendedorId})),
        negociacoes:mercado.historico.slice(-100).reverse(), guildas:[...guildas.lista.values()].map(({id,nome})=>({id,nome})) };
    }
    const personagens=acesso.conta.personagens.map(c=>({id:c.id,nome:c.save.name,bloqueado:bazaar.personagemBloqueado(c.id),online:Boolean(sessoes(c.id))}));
    const id=q.get('personagem');
    if(!id)return {personagens};
    const c=quer(acesso.conta,id), p=sessoes(c.id)??createPlayer('p'+id,c.save.name,c.save);
    if(area==='guildas'){
      const r=guildas.resumo(p,pessoas());
      return { personagens, conta:r.conta, atual:r.atual ? {...r.atual,
        recrutando:guildas.lista.get(r.atual.id)?.recrutando!==false,vocacoes:guildas.lista.get(r.atual.id)?.vocacoes??[],
        apresentacao:guildas.lista.get(r.atual.id)?.apresentacao??''}:null,
        convites:r.convites, solicitacoes:r.guildas.filter(g=>g.solicitada).map(({id,nome})=>({id,nome})),
        respostas:estado.auditoria.filter(e=>e.operacao==='responderSolicitacao'&&e.alvo===p.mercadoId||
          e.operacao==='responderConvite'&&e.personagem===p.mercadoId).slice(-20).reverse()
          .map(({operacao,quando,nomeGuilda,aceitou})=>({operacao,quando,nomeGuilda,aceitou})),
        candidatos:r.jogadores.filter(x=>!bazaar.personagemBloqueado(cPorMercado(x.id)?.id)).slice(0,200) };
    }
    const w=economia.carteira(acesso.conta);
    return {personagens,zeni:saldoReal(p),premium:w.saldo,credito:mercado.creditos.get(p.mercadoId)??0,
      estoque:Object.entries(totaisDoDeposito(p.deposito)).filter(([id])=>catalogo.has(id))
        .map(([id,quantidade])=>({item:catalogo.get(id),origem:'deposito',quantidade})),
      ofertas:[...mercado.ofertas.values()].filter(o=>o.vendedorId===p.mercadoId&&catalogo.has(o.item)).map(projetarOferta),
      historico:mercado.historico.filter(h=>[h.personagem,h.vendedor].includes(p.mercadoId)).slice(-100).reverse()
        .map(({tipo,quando,item,quantidade,preco,total,vendedor})=>({tipo:tipo==='compra'&&vendedor===p.mercadoId?'venda':tipo,quando,item:catalogo.get(item)?.nome,quantidade,preco,total}))};
  }

  async function operar(acesso,area,d,ip) {
    const { operacao }=d;
    d={...d, area};
    const anterior=repetido(acesso,d);
    if(anterior)return anterior;
    if(area==='gestao'&&operacao!=='denunciar'){
      if(!admin(acesso.conta))erro('permissaoNegada',403);
      await auth.reautenticar(acesso,d.senha,ip);
    }
    if(area==='guildas'&&criticas.has(operacao))await auth.reautenticar(acesso,d.senha,ip);
    auth.validarSessao(acesso);
    const durante=repetido(acesso,d);
    if(durante)return durante;
    if(area==='gestao')return administrar(acesso,d);
    const c=quer(acesso.conta,d.personagem);
    conferir(c);
    if(area==='mercado'){
      const p=createPlayer('p'+c.id,c.save.name,c.save);
      p.contaId=acesso.conta.id;
      return mercadoAcao(p,economia.carteira(acesso.conta),operacao,d,{acesso,c});
    }
    return guildaAcao({mercadoId:c.save.mercadoId},operacao,d,acesso,pessoas(),true);
  }

  function administrar(acesso,d) {
    const inicial=structuredClone(estado), grupos=guildas.exportar();
    const texto=typeof d.texto==='string'?d.texto.trim().slice(0,500):'';
    try {
      if(d.operacao==='denunciar'){
        const alvo=d.tipo==='guilda'?guildas.lista.has(d.alvo):d.tipo==='oferta'&&(mercado.ofertas.has(d.alvo)||mercado.historico.some(h=>h.id===d.alvo));
        if(!alvo||texto.length<8)erro('requisicaoInvalida',400);
        estado.denuncias.push({id:randomUUID(),tipo:d.tipo,alvo:d.alvo,texto,por:acesso.conta.id,quando:Date.now(),situacao:'aberta'});
      }else if(d.operacao==='pausar'){
        if(!['mercado','guildas'].includes(d.alvo)||typeof d.ativo!=='boolean')erro('requisicaoInvalida',400);
        estado.pausas[d.alvo]=d.ativo;
      }else if(d.operacao==='resolver'){
        const r=estado.denuncias.find(x=>x.id===d.alvo&&x.situacao==='aberta');
        if(!r||!texto)erro('requisicaoInvalida',400);
        Object.assign(r,{situacao:'resolvida',resposta:texto,moderador:acesso.conta.id});
      }else if(d.operacao==='moderarGuilda'){
        const g=guildas.lista.get(d.alvo), nome=String(d.nome??'').trim();
        if(!g||!texto||!/^[\p{L}\p{N}][\p{L}\p{N} ]{2,39}$/u.test(nome)||!['★','龍','☀','⚡'].includes(d.emblema)||
          [...guildas.lista.values()].some(x=>x!==g&&antes(x.nome)===antes(nome)))erro('requisicaoInvalida',400);
        Object.assign(g,{nome,descricao:String(d.descricao??'').trim().slice(0,300),emblema:d.emblema});
        guildas.revisao++;
      }else erro('rotaInvalida',404);
      if(d.operacao!=='denunciar')estado.auditoria.push({tipo:'administracao',operacao:d.operacao,alvo:d.alvo,quanto:d.ativo,texto,conta:acesso.conta.id,quando:Date.now()});
      const r={ok:true};
      persistirRecibo(acesso,d,r);
      comunidade.invalidar();
      return r;
    }catch(e){Object.assign(estado,inicial);guildas.restaurar(grupos);throw e;}
  }
  let proximoPrazo = 0, cursor = 0;
  function expirar(agora = Date.now()) {
    if (agora < proximoPrazo) return;
    proximoPrazo = agora + 60_000;
    const expiradas = [...mercado.ofertas.values()].filter(o=>ofertaExpirada(o,agora));
    if (!expiradas.length) return;
    const titulares = new Map([...auth.contas.values()].flatMap(a=>a.personagens.map(c=>[c.save.mercadoId,{a,c}])));
    const inicio=expiradas.findIndex(o=>Number(o.id.slice(7))>cursor);
    const fila=inicio<=0?expiradas:expiradas.slice(inicio).concat(expiradas.slice(0,inicio));
    for (const o of fila.slice(0,20)) {
      cursor=Number(o.id.slice(7));
      const titular = titulares.get(o.vendedorId);
      if (!titular || sessoes(titular.c.id) || titular.c.save.godmode || bazaar.personagemBloqueado(titular.c.id)) continue;
      const p = createPlayer('p'+titular.c.id,titular.c.save.name,titular.c.save);
      mercadoAcao(p,economia.carteira(titular.a),'cancelar',{id:o.id},{c:titular.c});
    }
  }
  return { mercadoPublico,guildaPublica,privado,operar,mercadoAcao,guildaAcao,expirar };
}
