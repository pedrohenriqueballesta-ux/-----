// Safe Trade (19/12/2026; docs/sistemas/SAFE_TRADE.md): janela da troca e a mira, como no Tibia. O cliente só mostra e
// pede; o servidor (shared/sistemas/troca.mjs) confere tudo e troca na hora em que os dois aceitam.
import { ITENS_NEGOCIAVEIS } from '../../shared/sistemas/itens-negociaveis.mjs';
import { aplicarRaridadeItem } from './hud-elementos.mjs';
import { instalarArrasto } from './painel-movel.mjs';

const criar = (tag, texto, classe) => { const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (classe) e.className = classe; return e; };

// Mira do cursor (print do Tibia, sem o quadrado azul): quatro pontos laranja no centro e quatro setas brancas.
const MIRA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
<g fill="#fff" stroke="#000" stroke-width="1"><path d="M16 9 12.5 3h7z"/><path d="M16 23l3.5 6h-7z"/><path d="M9 16 3 12.5v7z"/><path d="M23 16l6 3.5v-7z"/></g>
<g fill="#ff5a1f" stroke="#7a1d00" stroke-width=".6"><circle cx="13.6" cy="13.6" r="2"/><circle cx="18.4" cy="13.6" r="2"/><circle cx="13.6" cy="18.4" r="2"/><circle cx="18.4" cy="18.4" r="2"/></g></svg>`;
export const CURSOR_MIRA = 'url("data:image/svg+xml,' + encodeURIComponent(MIRA_SVG) + '") 16 16, crosshair';

export function instalarTroca({ obterEstado, acao, avisar }) {
  const janela = criar('section', null, 'troca-janela'); janela.hidden = true;
  janela.setAttribute('role', 'dialog'); janela.setAttribute('aria-label', 'Troca');
  const topo = criar('header', null, 'troca-topo'), fechar = criar('button', '×', 'troca-x');
  fechar.type = 'button'; fechar.setAttribute('aria-label', 'Rejeitar e fechar');
  topo.append(criar('strong', 'Troca'), fechar);
  const lados = criar('div', null, 'troca-lados'), nota = criar('p', null, 'troca-nota');
  const aceitar = criar('button', 'Aceitar', 'troca-aceitar'), rejeitar = criar('button', 'Rejeitar', 'troca-rejeitar');
  aceitar.type = rejeitar.type = 'button';
  const botoes = criar('div', null, 'troca-botoes'); botoes.append(aceitar, rejeitar);
  janela.append(topo, lados, nota, botoes);
  document.body.append(janela);
  instalarArrasto(janela, topo, 'dbi-pos-troca');
  let assinatura = '', mira = null, enviando = false;

  const enviar = async dados => {
    if (enviando) return; enviando = true;
    try { const r = await acao(dados); if (r && !r.ok && r.reason) avisar?.(r.reason); return r; }
    finally { enviando = false; }
  };
  aceitar.onclick = () => enviar({ type: 'trocaAceitar' });
  rejeitar.onclick = fechar.onclick = () => enviar({ type: 'trocaRejeitar' });

  function lado(dados, meu) {
    const col = criar('div', null, 'troca-lado' + (dados.aceitou ? ' aceitou' : ''));
    col.append(criar('b', dados.nome, 'troca-nome'));
    const caixa = criar('div', null, 'troca-item');
    if (dados.item) {
      const item = ITENS_NEGOCIAVEIS[dados.item], img = criar('img');
      img.src = item?.icone ?? ''; img.alt = item?.nome ?? dados.item;
      caixa.dataset.inspecionarItem = dados.item; caixa.tabIndex = 0; caixa.setAttribute('aria-label', dados.quantidade + ' × ' + (item?.nome ?? dados.item));
      aplicarRaridadeItem(caixa, dados.item);
      caixa.append(img, ...(dados.quantidade > 1 ? [criar('small', dados.quantidade.toLocaleString('pt-BR'), 'troca-qtd')] : []));
    } else caixa.append(criar('span', meu ? 'Sua oferta' : 'Aguardando', 'troca-vazio'));
    col.append(caixa, criar('small', dados.aceitou ? '✔ Aceitou' : dados.item ? (ITENS_NEGOCIAVEIS[dados.item]?.nome ?? '') : '', 'troca-estado'));
    return col;
  }

  function atualizar(s) {
    const t = s?.troca ?? null;
    const chave = JSON.stringify(t);
    if (chave === assinatura) return;
    assinatura = chave;
    if (!t) { janela.hidden = true; return; }
    if (janela.hidden) { janela.hidden = false; }
    lados.replaceChildren(lado(t.eu, true), lado(t.outro, false));
    const completos = Boolean(t.eu.item && t.outro.item);
    aceitar.disabled = !completos || t.eu.aceitou;
    aceitar.textContent = t.eu.aceitou ? 'Aceito' : 'Aceitar';
    nota.textContent = !t.eu.item ? 'Botão direito num item da mochila → "Trocar com…" e clique em ' + t.outro.nome + ' com a mira.'
      : !t.outro.item ? 'Esperando ' + t.outro.nome + ' oferecer um item.'
        : t.eu.aceitou && !t.outro.aceitou ? 'Esperando ' + t.outro.nome + ' aceitar.'
          : !t.eu.aceitou && t.outro.aceitou ? t.outro.nome + ' já aceitou. Confira o item e aceite.'
            : 'Passe o mouse no item para ver os detalhes. A troca acontece quando os dois aceitarem.';
  }

  // Mira: o cursor vira a mira até clicar num personagem (no mundo) ou cancelar.
  function cancelarMira() { if (!mira) return; mira = null; document.body.classList.remove('mira-troca'); }
  function iniciarMira(item, quantidade, parceiro = null) {
    mira = { item, quantidade }; document.body.classList.add('mira-troca');
    avisar?.(parceiro ? 'Clique em ' + parceiro + ' para responder à troca. Esc cancela.' : 'Clique no personagem com quem quer trocar. Esc cancela.');
  }
  async function resolverMira(alvo) {
    const m = mira; cancelarMira();
    if (!m) return;
    if (!alvo) { avisar?.('Troca cancelada: clique em um personagem.'); return; }
    await enviar({ type: 'trocaOferecer', alvo: alvo.id, item: m.item, quantidade: m.quantidade });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') cancelarMira(); });
  // Clique fora do mundo (HUD, janelas) ou botão direito cancela a mira.
  addEventListener('pointerdown', e => {
    if (!mira) return;
    if (e.button !== 0 || e.target?.id !== 'world') { e.preventDefault(); e.stopPropagation(); cancelarMira(); }
  }, true);

  return {
    atualizar, iniciarMira, cancelarMira, resolverMira,
    miraAtiva: () => Boolean(mira)
  };
}
