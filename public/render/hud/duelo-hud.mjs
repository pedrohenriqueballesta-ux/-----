// Duelo por convite (30/12/2026): pedidos recebidos, botão Desafiar no alvo, contagem, painel da luta e resultado.
import { el, botao } from './hud-elementos.mjs';
import { confirmarNoJogo } from './confirmacao.mjs';
import { VOCACOES } from '../../shared/sistemas/vocacoes.mjs';

const classe = v => VOCACOES[v]?.nome ?? v ?? '';
const placar = p => (p?.vitorias ?? 0).toLocaleString('pt-BR') + ' V · ' + (p?.derrotas ?? 0).toLocaleString('pt-BR') + ' D';
const MOTIVOS = { morte: ['Você derrotou ', 'Você foi derrotado por '], desistiu: ['Desistiu do duelo: ', 'Você desistiu do duelo contra '], conexao: ['Ficou sem conexão: ', 'Você ficou sem conexão no duelo contra '] };
const escrever = (no, texto) => { if (no.textContent !== texto) no.textContent = texto; };

export function instalarDueloHud(action) {
  const jogo = document.querySelector('main.jogo') ?? document.body;
  const pedidosEl = el('div', null, 'pedidos-duelo'); pedidosEl.setAttribute('role', 'status');
  const painel = el('section', null, 'hud-duelo moldura-azul'); painel.setAttribute('aria-label', 'Duelo');
  const titulo = el('strong'), detalhe = el('span');
  const desistir = botao('Desistir', async () => {
    if (await confirmarNoJogo({ titulo: 'Desistir do duelo?', texto: 'Desistir conta como derrota. Você não perde XP nem itens.', confirmar: 'Desistir', perigo: true })) action({ type: 'desistirDuelo' });
  });
  painel.append(titulo, detalhe, desistir);
  const centro = el('div', null, 'duelo-centro'); centro.setAttribute('aria-live', 'polite');
  const grande = el('b'), pequeno = el('span'); centro.append(grande, pequeno);
  jogo.append(pedidosEl, painel, centro);
  // Alvo clicado que é outro jogador, na cidade: botão para desafiar.
  let nomeAlvo = null, inicioLuta = 0, faseAntes = null, assinatura = '';
  const desafiar = botao('⚔ Desafiar para duelo', () => { if (nomeAlvo) action({ type: 'desafiarDuelo', nome: nomeAlvo }); });
  desafiar.className = 'duelo-desafiar'; desafiar.hidden = true;
  document.getElementById('targetHud')?.append(desafiar);

  return (s, snapshot) => {
    const d = s.duelo, pedidos = s.pedidosDuelo ?? [];
    const nova = pedidos.map(p => p.de).join(',');
    if (nova !== assinatura) {
      assinatura = nova;
      pedidosEl.replaceChildren(...pedidos.map(p => {
        const linha = el('div', null, 'pedido-encontro pedido-duelo'); linha.dataset.de = p.de;
        const sim = botao('Aceitar', () => action({ type: 'responderDuelo', de: p.de, aceitar: true })); sim.classList.add('aceitar');
        linha.append(el('span'), sim, botao('Recusar', () => action({ type: 'responderDuelo', de: p.de, aceitar: false }))); return linha;
      }));
    }
    for (const p of pedidos) {
      const t = pedidosEl.querySelector('[data-de="' + CSS.escape(p.de) + '"] span');
      if (t) escrever(t, '⚔ ' + p.nome + ' (' + classe(p.vocacao) + ' · Nv. ' + p.nivel + ' · ' + placar(p) + ') desafiou você' + (p.distante ? ' · grande diferença de nível' : '') + ' (' + p.restante + ' s)');
    }
    pedidosEl.hidden = !pedidos.length;

    const alvo = !d && s.targetId ? snapshot.players.find(p => p.id === s.targetId && !p.observador) : null;
    nomeAlvo = alvo?.name ?? null; desafiar.hidden = !alvo || !s.naCidade || s.hp <= 0;

    if (d?.fase === 'luta' && faseAntes !== 'luta') inicioLuta = snapshot.time;
    faseAntes = d?.fase ?? null;
    painel.hidden = !d; centro.hidden = !d || (d.fase === 'luta' && snapshot.time - inicioLuta > 1);
    if (!d) return;
    const nome = d.adversario?.nome ?? 'adversário';
    escrever(titulo, '⚔ Duelo contra ' + nome);
    escrever(detalhe, d.adversario?.semConexao && d.fase === 'luta' ? 'O adversário ficou sem conexão. Se não voltar logo, a vitória é sua.'
      : (d.adversario ? classe(d.adversario.vocacao) + ' · Nv. ' + d.adversario.nivel + ' · ' : '') + (d.valendo ? 'Seu placar: ' + placar(d.placar) : 'Teste com God Mode: não conta no placar'));
    desistir.hidden = d.fase === 'fim';
    centro.className = 'duelo-centro' + (d.fase === 'fim' ? d.venceu ? ' vitoria' : ' derrota' : '');
    if (d.fase === 'contagem') { escrever(grande, String(Math.max(1, Math.ceil(d.restante)))); escrever(pequeno, 'Prepare-se! Você já pode se transformar.'); }
    else if (d.fase === 'luta') { escrever(grande, 'LUTEM!'); escrever(pequeno, ''); }
    else { escrever(grande, d.venceu ? 'VITÓRIA' : 'DERROTA'); escrever(pequeno, MOTIVOS[d.motivo][d.venceu ? 0 : 1] + nome + '. Voltando em ' + Math.ceil(d.restante) + ' s'); }
  };
}
