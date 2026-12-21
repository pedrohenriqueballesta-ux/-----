// Janela de Restauração da Bulma (17/12/2026; docs/sistemas/RESTAURACAO.md): peças danificadas + Aglomerados de
// Minério + zeni viram a peça restaurada. O cliente só mostra e pede; o servidor (shared/sistemas/restauracao.mjs) confere.
import { NOVOS_ITENS, descricaoItem } from '../../shared/sistemas/catalogo-itens.mjs';
import { RECEITAS_RESTAURACAO, faltasRestauracao } from '../../shared/sistemas/restauracao.mjs';

const criar = (tag, texto, classe) => { const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (classe) e.className = classe; return e; };
const numero = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function icone(id) {
  const item = NOVOS_ITENS[id], caixa = criar('span', null, 'forja-icone'), img = criar('img');
  caixa.dataset.raridadeItem = item.raridade;
  img.src = item.icone; img.alt = ''; caixa.append(img);
  return caixa;
}

export function instalarRestauracao({ janela, obterEstado, acao }) {
  const conteudo = janela.querySelector('#restauracaoConteudo');
  const saldo = criar('p', null, 'forja-saldo'), lista = criar('div', null, 'restauracao-lista');
  const status = criar('p', null, 'forja-status'); status.setAttribute('role', 'status');
  conteudo.append(saldo, criar('p', 'Traga as peças danificadas e os Aglomerados de Minério: a Bulma restaura a peça original.', 'forja-nota'), lista, status);
  let assinatura = '', restaurando = null;

  function cartao(r, s) {
    const artigo = criar('article', null, 'restauracao-receita');
    const topo = criar('div', null, 'restauracao-topo');
    const nome = criar('div');
    nome.append(criar('h3', NOVOS_ITENS[r.resultado].nome), criar('small', descricaoItem(NOVOS_ITENS[r.resultado])));
    topo.append(icone(r.resultado), nome);
    const materiais = criar('ul', null, 'restauracao-materiais');
    for (const [item, precisa] of Object.entries(r.materiais)) {
      const tem = s?.inventory?.[item] ?? 0, li = criar('li', null, tem >= precisa ? 'ok' : 'falta');
      li.append(icone(item), criar('span', NOVOS_ITENS[item].nome), criar('strong', numero(Math.min(tem, precisa)) + ' / ' + numero(precisa)));
      materiais.append(li);
    }
    const zeni = s?.zeni ?? 0, li = criar('li', null, zeni >= r.zeni ? 'ok' : 'falta');
    li.append(criar('span', 'Z', 'restauracao-zeni'), criar('span', 'Zeni'), criar('strong', numero(r.zeni) + ' Z'));
    materiais.append(li);
    const motivo = faltasRestauracao(s, r).length ? 'Faltam materiais na mochila.' : zeni < r.zeni ? 'Zeni insuficiente.' : '';
    const botao = criar('button', restaurando === r.resultado ? 'Restaurando…' : 'Restaurar', 'primary');
    botao.type = 'button'; botao.disabled = Boolean(restaurando) || Boolean(motivo);
    botao.dataset.restaurar = r.resultado;
    botao.onclick = () => restaurar(r.resultado);
    artigo.append(topo, materiais, ...(motivo ? [criar('p', motivo, 'forja-aviso')] : []), botao);
    return artigo;
  }

  function desenhar(s, forcar = false) {
    const chave = JSON.stringify([s?.zeni, RECEITAS_RESTAURACAO.map(r => Object.keys(r.materiais).map(i => s?.inventory?.[i] ?? 0)), restaurando]);
    if (!forcar && chave === assinatura) return;
    assinatura = chave;
    saldo.textContent = 'Zeni: ' + numero(s?.zeni) + ' Z';
    lista.replaceChildren(...RECEITAS_RESTAURACAO.map(r => cartao(r, s)));
  }

  async function restaurar(resultado) {
    if (restaurando) return;
    restaurando = resultado; desenhar(obterEstado(), true);
    try {
      const r = await acao({ aba: 'restauracao', resultado });
      status.textContent = r?.ok ? r.mensagem : r?.reason || 'Não foi possível restaurar.';
      status.className = 'forja-status ' + (r?.ok ? 'sucesso' : 'falha');
    } catch (erro) { status.textContent = erro.message; status.className = 'forja-status falha'; }
    finally { restaurando = null; desenhar(obterEstado(), true); }
  }

  return {
    abrir() { status.textContent = ''; desenhar(obterEstado(), true); if (!janela.open) janela.showModal(); },
    atualizar(s) { if (janela.open) desenhar(s); }
  };
}
