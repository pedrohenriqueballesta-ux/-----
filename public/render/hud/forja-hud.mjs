// Janela da Forja do Dr. Brief (16/12/2026; docs/sistemas/FORJA.md): fusão de 2 peças iguais no mesmo tier.
// O cliente só mostra e pede; o servidor (shared/sistemas/forja.mjs) confere tudo e sorteia.
import { NOVOS_ITENS } from '../../shared/sistemas/catalogo-itens.mjs';
import { FORJA } from '../../shared/sistemas/forja-config.mjs';
import { infoFusao, chanceFusao, chancePerda } from '../../shared/sistemas/forja.mjs';
import { JARRA_SELADA } from '../../shared/sistemas/jarra-selada-config.mjs';
import { PASSAGEM_INFERNAL } from '../../shared/sistemas/passagem-infernal-config.mjs';
import { LUA_DE_SANGUE } from '../../shared/sistemas/lua-de-sangue.mjs';
import { faltasLuaCheia } from '../../shared/sistemas/lua-cheia.mjs';

const criar = (tag, texto, classe) => { const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (classe) e.className = classe; return e; };
const numero = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const pct = n => numero(Math.round(n * 1000) / 10) + '%';

function icone(id) {
  const item = NOVOS_ITENS[id], caixa = criar('span', null, 'forja-icone'), img = criar('img');
  caixa.dataset.raridadeItem = item.raridade;
  img.src = item.icone; img.alt = ''; caixa.append(img);
  if (item.tier) caixa.append(criar('small', 'T' + item.tier, 'tier-selo'));
  return caixa;
}

export function instalarForja({ janela, obterEstado, acao }) {
  const conteudo = janela.querySelector('#forjaConteudo');
  const saldo = criar('p', null, 'forja-saldo'), lista = criar('div', null, 'forja-lista'), detalhe = criar('section', null, 'forja-detalhe');
  const status = criar('p', null, 'forja-status'); status.setAttribute('role', 'status');
  // Abas (19/12/2026): Fusão (tiers) e Selos (Jarra Selada do Rei Piccolo BOSS e, desde 20/12/2026, Passagem Infernal do Super C17).
  const abas = criar('div', null, 'forja-abas'), painelFusao = criar('div', null, 'forja-painel'), painelSelos = criar('div', null, 'forja-painel forja-selos');
  const botaoAba = (id, texto) => { const b = criar('button', texto, 'forja-aba'); b.type = 'button'; b.dataset.forjaAba = id; b.onclick = () => { aba = id; status.textContent = ''; desenhar(obterEstado(), true); }; return b; };
  abas.append(botaoAba('fusao', 'Fusão'), botaoAba('selos', 'Selos'));
  painelFusao.append(criar('p', 'Junte 2 peças iguais, no mesmo tier, para tentar subir 1 tier. Só arma, peito, cabeça e botas.', 'forja-nota'),
    criar('div', null, 'forja-corpo'));
  conteudo.append(abas, saldo, painelFusao, painelSelos, status);
  conteudo.querySelector('.forja-corpo').append(lista, detalhe);
  let selecionado = null, assinatura = '', fundindo = false, aba = 'fusao', selando = false, forjando = false;
  const selar = criar('button', null, 'primary'); selar.type = 'button';
  const forjar = criar('button', null, 'primary'); forjar.type = 'button';
  const secaoPassagem = criar('section', null, 'forja-secao-selo');
  // Lua Cheia (Lua de Sangue, 22/12/2026): 100 de cada cristal + zeni viram o item que liga a Lua nos Campos de Lava.
  const secaoLua = criar('section', null, 'forja-secao-selo'), forjarLua = criar('button', null, 'primary'); forjarLua.type = 'button';
  let forjandoLua = false;

  function desenharSelos(s) {
    const fragmentos = s?.inventory?.[JARRA_SELADA.fragmento] ?? 0, jarras = s?.inventory?.[JARRA_SELADA.jarra] ?? 0, zeni = s?.zeni ?? 0;
    const precisa = JARRA_SELADA.fragmentosPorJarra, custo = JARRA_SELADA.zeniPorJarra;
    const seta = criar('div', null, 'forja-seta');
    seta.append(icone(JARRA_SELADA.fragmento), criar('span', '× ' + precisa + ' →', 'forja-mais'), icone(JARRA_SELADA.jarra));
    const linhas = criar('dl', null, 'forja-dados');
    for (const [k, v] of [['Fragmentos de Selo', numero(fragmentos) + ' / ' + numero(precisa)], ['Custo', numero(custo) + ' Z'],
      ['Jarras na mochila', numero(jarras)]]) linhas.append(criar('dt', k), criar('dd', v));
    const motivo = fragmentos < precisa ? 'Faltam Fragmentos de Selo. Eles caem de qualquer mob comum das hunts.'
      : zeni < custo ? 'Zeni insuficiente.' : '';
    selar.disabled = selando || Boolean(motivo);
    selar.textContent = selando ? 'Selando…' : 'Selar jarra · ' + numero(custo) + ' Z';
    painelSelos.replaceChildren(criar('h3', 'Jarra Selada'), seta,
      criar('p', 'O Dr. Brief sela ' + precisa + ' Fragmentos de Selo numa Jarra Selada. Abra a jarra numa hunt (pelo menu da mochila) '
        + 'para soltar o Rei Piccolo BOSS: só você o enfrenta, com a força daquela hunt, e tem ' + Math.round(JARRA_SELADA.duracao / 60)
        + ' minutos para vencer. Fugir, morrer ou deixar o tempo acabar faz a jarra se perder.', 'forja-nota'),
      linhas, ...(motivo ? [criar('p', motivo, 'forja-aviso')] : []), selar, secaoPassagem);
    desenharPassagem(s);
  }
  // Passagem Infernal (20/12/2026): Fragmentos do Inferno (do C17 Infernal) + zeni viram a passagem da Sala Infernal.
  function desenharPassagem(s) {
    const P = PASSAGEM_INFERNAL, fragmentos = s?.inventory?.[P.fragmento] ?? 0, passagens = s?.inventory?.[P.passagem] ?? 0, zeni = s?.zeni ?? 0;
    const seta = criar('div', null, 'forja-seta');
    seta.append(icone(P.fragmento), criar('span', '× ' + P.fragmentosPorPassagem + ' →', 'forja-mais'), icone(P.passagem));
    const linhas = criar('dl', null, 'forja-dados');
    for (const [k, v] of [['Fragmentos do Inferno', numero(fragmentos) + ' / ' + numero(P.fragmentosPorPassagem)], ['Custo', numero(P.zeniPorPassagem) + ' Z'],
      ['Passagens na mochila', numero(passagens)]]) linhas.append(criar('dt', k), criar('dd', v));
    const motivo = fragmentos < P.fragmentosPorPassagem ? 'Faltam Fragmentos do Inferno. Eles caem do C17 Infernal da task da Saga dos Androides.'
      : zeni < P.zeniPorPassagem ? 'Zeni insuficiente.' : '';
    forjar.disabled = forjando || Boolean(motivo);
    forjar.textContent = forjando ? 'Forjando…' : 'Forjar passagem · ' + numero(P.zeniPorPassagem) + ' Z';
    secaoPassagem.replaceChildren(criar('h3', 'Passagem Infernal'), seta,
      criar('p', 'O Dr. Brief forja ' + P.fragmentosPorPassagem + ' Fragmentos do Inferno numa Passagem Infernal. Use a passagem numa zona segura '
        + '(pelo menu da mochila) para entrar na Sala Infernal: só você enfrenta o Super C17 e tem ' + Math.round(P.duracao / 60)
        + ' minutos para vencer. Fugir, morrer ou deixar o tempo acabar faz a passagem se perder.', 'forja-nota'),
      linhas, ...(motivo ? [criar('p', motivo, 'forja-aviso')] : []), forjar, secaoLua);
    desenharLuaCheia(s);
  }
  function desenharLuaCheia(s) {
    const L = LUA_DE_SANGUE, zeni = s?.zeni ?? 0, faltas = faltasLuaCheia(s);
    const seta = criar('div', null, 'forja-seta');
    for (const id of Object.keys(L.receita)) seta.append(icone(id));
    seta.append(criar('span', '× 100 →', 'forja-mais'), icone(L.item));
    const linhas = criar('dl', null, 'forja-dados');
    for (const [id, n] of Object.entries(L.receita)) linhas.append(criar('dt', NOVOS_ITENS[id].nome), criar('dd', numero(Math.min(s?.inventory?.[id] ?? 0, n)) + ' / ' + numero(n)));
    linhas.append(criar('dt', 'Custo'), criar('dd', numero(L.zeniPorLua) + ' Z'), criar('dt', 'Luas Cheias na mochila'), criar('dd', numero(s?.inventory?.[L.item])));
    const motivo = faltas.length ? 'Faltam cristais na mochila.' : zeni < L.zeniPorLua ? 'Zeni insuficiente.' : '';
    forjarLua.disabled = forjandoLua || Boolean(motivo);
    forjarLua.textContent = forjandoLua ? 'Forjando…' : 'Forjar Lua Cheia · ' + numero(L.zeniPorLua) + ' Z';
    secaoLua.replaceChildren(criar('h3', 'Lua Cheia'), seta,
      criar('p', 'O Dr. Brief forja 100 Cristais Azuis, 100 Esmeralda e 100 Vermelhos numa Lua Cheia. Use a Lua Cheia na zona segura dos '
        + 'Campos de Lava (pelo menu da mochila): a Lua de Sangue nasce só na sua hunt por ' + Math.round(L.duracaoMs / 3600_000) + ' horas, '
        + 'ou soma mais ' + Math.round(L.duracaoMs / 3600_000) + ' horas se já estiver valendo. O item é gasto ao usar.', 'forja-nota'),
      linhas, ...(motivo ? [criar('p', motivo, 'forja-aviso')] : []), forjarLua);
  }
  forjarLua.onclick = async () => {
    if (forjandoLua) return;
    forjandoLua = true; desenhar(obterEstado(), true);
    try {
      const r = await acao({ aba: 'luaCheia', quantidade: 1 });
      status.textContent = r?.ok ? r.mensagem : r?.reason || 'Não foi possível forjar a Lua Cheia.';
      status.className = 'forja-status ' + (r?.ok ? 'sucesso' : 'falha');
    } catch (erro) { status.textContent = erro.message; status.className = 'forja-status falha'; }
    finally { forjandoLua = false; desenhar(obterEstado(), true); }
  };
  forjar.onclick = async () => {
    if (forjando) return;
    forjando = true; desenhar(obterEstado(), true);
    try {
      const r = await acao({ aba: 'passagem', quantidade: 1 });
      status.textContent = r?.ok ? r.mensagem : r?.reason || 'Não foi possível forjar a passagem.';
      status.className = 'forja-status ' + (r?.ok ? 'sucesso' : 'falha');
    } catch (erro) { status.textContent = erro.message; status.className = 'forja-status falha'; }
    finally { forjando = false; desenhar(obterEstado(), true); }
  };
  selar.onclick = async () => {
    if (selando) return;
    selando = true; desenhar(obterEstado(), true);
    try {
      const r = await acao({ aba: 'selos', quantidade: 1 });
      status.textContent = r?.ok ? r.mensagem : r?.reason || 'Não foi possível selar a jarra.';
      status.className = 'forja-status ' + (r?.ok ? 'sucesso' : 'falha');
    } catch (erro) { status.textContent = erro.message; status.className = 'forja-status falha'; }
    finally { selando = false; desenhar(obterEstado(), true); }
  };
  const usarChance = criar('input'), usarProtecao = criar('input'), fundir = criar('button', 'Fundir', 'primary');
  usarChance.type = usarProtecao.type = 'checkbox'; fundir.type = 'button';
  usarChance.onchange = usarProtecao.onchange = () => desenharDetalhe(obterEstado());

  const pecas = s => Object.entries(s?.inventory ?? {}).filter(([id, q]) => q > 0 && infoFusao(id))
    .sort(([a, qa], [b, qb]) => Number(qb >= 2) - Number(qa >= 2) || NOVOS_ITENS[a].nome.localeCompare(NOVOS_ITENS[b].nome, 'pt-BR'));

  function desenharDetalhe(s) {
    detalhe.replaceChildren();
    const q = s?.inventory?.[selecionado] ?? 0, info = selecionado && infoFusao(selecionado);
    if (!info || !q) { detalhe.append(criar('p', 'Escolha uma peça da lista.', 'forja-nota')); return; }
    const nucleos = s.inventory?.[FORJA.nucleo] ?? 0, zeni = s.zeni ?? 0;
    const precisa = Number(usarChance.checked) + Number(usarProtecao.checked);
    const seta = criar('div', null, 'forja-seta');
    seta.append(icone(selecionado), criar('span', '+', 'forja-mais'), icone(selecionado), criar('span', '→', 'forja-mais'), icone(info.resultado));
    const linhas = criar('dl', null, 'forja-dados');
    for (const [k, v] of [['Resultado', NOVOS_ITENS[info.resultado].nome], ['Peças na mochila', numero(q) + (q < 2 ? ' (precisa de 2)' : '')],
      ['Custo', numero(info.custo) + ' Z'], ['Chance de sucesso', pct(chanceFusao(usarChance.checked))],
      ['Na falha', info.tier ? 'a 2ª peça cai para o Tier ' + (info.tier - 1) : 'a 2ª peça quebra'],
      ['Chance de perder na falha', pct(chancePerda(usarProtecao.checked))]]) linhas.append(criar('dt', k), criar('dd', v));
    const opcao = (input, texto) => { const l = criar('label', null, 'forja-opcao'); input.disabled = fundindo; l.append(input, criar('span', texto)); return l; };
    const motivo = q < 2 ? 'Precisa de 2 peças iguais na mochila.' : zeni < info.custo ? 'Zeni insuficiente.'
      : nucleos < precisa ? 'Núcleos da Forja insuficientes.' : '';
    fundir.disabled = fundindo || Boolean(motivo);
    fundir.textContent = fundindo ? 'Fundindo…' : 'Fundir · ' + numero(info.custo) + ' Z' + (precisa ? ' + ' + precisa + ' Núcleo' + (precisa > 1 ? 's' : '') : '');
    detalhe.append(criar('h3', NOVOS_ITENS[selecionado].nome), seta, linhas,
      opcao(usarChance, 'Usar 1 Núcleo: +' + pct(FORJA.bonusNucleo) + ' de chance'),
      opcao(usarProtecao, 'Usar 1 Núcleo: metade da chance de perder na falha'),
      ...(motivo ? [criar('p', motivo, 'forja-aviso')] : []), fundir);
  }

  function desenhar(s, forcar = false) {
    const lista_ = pecas(s);
    const chave = JSON.stringify([lista_, s?.zeni, s?.inventory?.[FORJA.nucleo], s?.inventory?.[JARRA_SELADA.fragmento], s?.inventory?.[JARRA_SELADA.jarra],
      s?.inventory?.[PASSAGEM_INFERNAL.fragmento], s?.inventory?.[PASSAGEM_INFERNAL.passagem], selecionado, fundindo, selando, forjando, aba,
      ...Object.keys(LUA_DE_SANGUE.receita).map(id => s?.inventory?.[id]), s?.inventory?.[LUA_DE_SANGUE.item], forjandoLua]);
    if (!forcar && chave === assinatura) return;
    assinatura = chave;
    for (const b of abas.children) { b.classList.toggle('ativa', b.dataset.forjaAba === aba); b.setAttribute('aria-pressed', String(b.dataset.forjaAba === aba)); }
    painelFusao.hidden = aba !== 'fusao'; painelSelos.hidden = aba !== 'selos';
    if (aba === 'selos') {
      saldo.textContent = 'Zeni: ' + numero(s?.zeni) + ' Z · Fragmentos de Selo: ' + numero(s?.inventory?.[JARRA_SELADA.fragmento])
        + ' · Fragmentos do Inferno: ' + numero(s?.inventory?.[PASSAGEM_INFERNAL.fragmento]);
      desenharSelos(s); return;
    }
    saldo.textContent = 'Zeni: ' + numero(s?.zeni) + ' Z · Núcleos da Forja: ' + numero(s?.inventory?.[FORJA.nucleo]);
    lista.replaceChildren(...(lista_.length ? lista_.map(([id, q]) => {
      const b = criar('button', null, 'forja-peca' + (id === selecionado ? ' ativa' : '') + (q < 2 ? ' sozinha' : ''));
      b.type = 'button'; b.setAttribute('aria-pressed', String(id === selecionado));
      b.append(icone(id), criar('span', NOVOS_ITENS[id].nome), criar('em', '× ' + numero(q)));
      b.onclick = () => { selecionado = id; status.textContent = ''; desenhar(obterEstado(), true); };
      return b;
    }) : [criar('p', 'Nenhuma peça de arma, peito, cabeça ou botas na mochila. Peças equipadas não entram na Forja.', 'forja-nota')]));
    desenharDetalhe(s);
  }

  fundir.onclick = async () => {
    if (fundindo || !selecionado) return;
    fundindo = true; desenhar(obterEstado(), true);
    try {
      const r = await acao({ aba: 'forja', item: selecionado, nucleoChance: usarChance.checked, nucleoProtecao: usarProtecao.checked });
      status.textContent = r?.ok ? r.mensagem : r?.reason || 'Não foi possível fundir.';
      status.className = 'forja-status ' + (r?.ok ? (r.sucesso ? 'sucesso' : 'falha') : 'falha');
      if (r?.sucesso) selecionado = r.resultado;
    } catch (erro) { status.textContent = erro.message; status.className = 'forja-status falha'; }
    finally { fundindo = false; desenhar(obterEstado(), true); }
  };

  return {
    abrir() { status.textContent = ''; desenhar(obterEstado(), true); if (!janela.open) janela.showModal(); },
    atualizar(s) { if (janela.open) desenhar(s); }
  };
}
