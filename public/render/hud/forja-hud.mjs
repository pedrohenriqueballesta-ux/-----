// Janela da Forja do Dr. Brief (16/12/2026; docs/sistemas/FORJA.md): fusão de 2 peças iguais no mesmo tier.
// O cliente só mostra e pede; o servidor (shared/sistemas/forja.mjs) confere tudo e sorteia.
import { NOVOS_ITENS } from '../../shared/sistemas/catalogo-itens.mjs';
import { FORJA } from '../../shared/sistemas/forja-config.mjs';
import { infoFusao, chanceFusao, chancePerda } from '../../shared/sistemas/forja.mjs';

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
  conteudo.append(saldo, criar('p', 'Junte 2 peças iguais, no mesmo tier, para tentar subir 1 tier. Só arma, peito, cabeça e botas.', 'forja-nota'),
    criar('div', null, 'forja-corpo'), status);
  conteudo.querySelector('.forja-corpo').append(lista, detalhe);
  let selecionado = null, assinatura = '', fundindo = false;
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
    const chave = JSON.stringify([lista_, s?.zeni, s?.inventory?.[FORJA.nucleo], selecionado, fundindo]);
    if (!forcar && chave === assinatura) return;
    assinatura = chave;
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
