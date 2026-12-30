// Aba Prey da Enciclopédia (16/12/2026). Janelas verticais no formato da do Tibia (pedido do Pedro), uma por slot:
// nome, retrato, bônus com estrelas, barra de tempo, caixas de renovação automática e os três botões (nova lista,
// escolher direto, trocar bônus). O 2º slot aparece trancado até ser liberado na Store. O estado vem do snapshot
// (self.prey); a lista completa de criaturas vem com a Enciclopédia.
import { PREY } from '../../shared/sistemas/prey-config.mjs';
import { confirmarNoJogo } from './confirmacao.mjs';

const relogio = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const estrelas = n => '★'.repeat(n) + '☆'.repeat(PREY.estrelasMaximas - n);
const SIMBOLO = { dano: '⚔', reducao: '🛡', xp: 'XP', loot: '%' };
const CHAVE_SEM_CONFIRMACAO = 'dbz-prey-sem-confirmacao';
const ICONE_CARD = '/assets/inventario/novos/prey-card.png';
const ICONE_ZENI = '/assets/hud/personagem/zeni.png';

export function instalarPrey({ criar, painel, acao, retrato, numero, abrirStore }) {
  const slots = criar('div', null, 'prey-slots');
  const rodape = criar('div', null, 'prey-rodape');
  const status = criar('p', '', 'prey-status'); status.setAttribute('role', 'status');
  painel.append(slots, rodape);
  let estado = null, assinatura = '', assinaturaCatalogo = '', catalogo = [], ocupado = false;
  const semConfirmacao = () => { try { return localStorage.getItem(CHAVE_SEM_CONFIRMACAO) === '1'; } catch { return false; } };
  const confirmar = async (titulo, texto) => semConfirmacao() || confirmarNoJogo({ titulo, texto, icone: ICONE_CARD });

  async function executar(dados) {
    if (ocupado) return; ocupado = true; status.textContent = '';
    try { const r = await acao({ aba: 'prey', ...dados }); status.textContent = r?.ok ? 'Prey atualizada.' : r?.reason || 'Não foi possível concluir.'; }
    catch (e) { status.textContent = e.message || 'Não foi possível concluir.'; }
    finally { ocupado = false; }
  }
  const custoCards = n => { const c = criar('span', null, 'prey-custo'); const img = criar('img'); img.src = ICONE_CARD; img.alt = ''; c.append(String(n), img); return c; };
  function caixa(rotulo, marcado, aoMudar, custo) {
    const l = criar('label', null, 'prey-opcao'), cb = criar('input'); cb.type = 'checkbox'; cb.checked = marcado;
    cb.onchange = () => aoMudar(cb.checked);
    l.append(cb, criar('span', rotulo)); if (custo != null) l.append(custoCards(custo));
    return l;
  }
  function botaoAcao(titulo, icone, rodapeBotao, aoClicar, desabilitado) {
    const b = criar('button', null, 'prey-botao'); b.type = 'button'; b.title = titulo; b.setAttribute('aria-label', titulo);
    b.disabled = desabilitado; b.onclick = aoClicar;
    // Ícone em imagem (arte do Pedro, 17/12/2026) ou símbolo em texto.
    const simbolo = icone.endsWith('.png') ? Object.assign(criar('img', null, 'prey-botao-icone'), { src: icone, alt: '' }) : criar('span', icone, 'prey-botao-icone');
    b.append(simbolo, ...rodapeBotao);
    return b;
  }

  function topoAtiva(a) {
    const topo = criar('div', null, 'prey-topo');
    const moldura = criar('div', null, 'prey-moldura'); const r = retrato(a.tipo); r.classList.add('prey-retrato'); moldura.append(r);
    const bonus = criar('div', null, 'prey-moldura prey-bonus-caixa');
    const flamula = criar('span', SIMBOLO[a.bonus], 'prey-flamula prey-flamula-' + a.bonus);
    const textos = criar('div', null, 'prey-bonus-textos');
    textos.append(criar('b', a.nomeBonus), criar('strong', (a.bonus === 'reducao' ? '−' : '+') + a.percentual + '%'), criar('span', estrelas(a.estrelas), 'prey-estrelas'));
    bonus.append(flamula, textos);
    topo.append(moldura, bonus);
    return topo;
  }

  // Uma janela por slot. Guarda as referências dos relógios para atualizar sem redesenhar.
  function criarSlot(indice) {
    const janela = criar('section', null, 'prey-janela');
    let escolhaAberta = false, relogioAtivo = null, barraAtiva = null, situacao = null, barraGratis = null, textoGratis = null;
    const fazer = dados => executar({ slot: indice, ...dados });
    const titulo = nome => criar('h4', nome, 'prey-titulo');

    function trancado() {
      relogioAtivo = barraAtiva = situacao = barraGratis = textoGratis = null;
      janela.classList.add('prey-janela-trancada');
      const corpo = criar('div', null, 'prey-trancado');
      const liberar = criar('button', 'Liberar na Store · ' + numero(estado.precoSlot) + ' moedas'); liberar.type = 'button';
      liberar.onclick = () => abrirStore?.('itens');
      corpo.append(criar('span', '🔒', 'prey-cadeado'), criar('strong', 'Slot permanente'),
        criar('p', 'Libere o 2º slot de Prey na Store para caçar duas criaturas com bônus ao mesmo tempo. Vale para sempre neste personagem.'),
        liberar);
      janela.replaceChildren(titulo('Prey ' + (indice + 1)), corpo);
    }
    function listaParaEscolher(s) {
      const lista = criar('div', null, 'prey-lista');
      lista.append(criar('p', 'Escolha 1 das 3 criaturas', 'prey-dica'));
      s.lista.forEach((c, i) => {
        const linha = criar('div', null, 'prey-linha' + (c.chefe ? ' prey-chefe' : ''));
        const r = retrato(c.tipo); r.classList.add('prey-retrato-mini');
        const nome = criar('strong', c.nome, 'prey-nome');
        const b = criar('button', 'Escolher'); b.type = 'button'; b.onclick = () => fazer({ operacao: 'escolher', indice: i });
        linha.append(r, nome, b); lista.append(linha);
      });
      return lista;
    }
    function render(s) {
      if (s.bloqueado) return trancado();
      janela.classList.remove('prey-janela-trancada');
      const a = s.ativa, cards = estado.cards, custos = estado.custos;
      const partes = [titulo(a ? a.nome : 'Prey ' + (indice + 1))];
      if (a) {
        partes.push(topoAtiva(a));
        const barra = criar('div', null, 'prey-tempo');
        barraAtiva = criar('progress'); barraAtiva.max = a.duracao;
        relogioAtivo = criar('span', null, 'prey-tempo-texto');
        barra.append(barraAtiva, relogioAtivo);
        situacao = criar('small', null, 'prey-situacao');
        const opcoes = criar('div', null, 'prey-opcoes');
        opcoes.append(
          caixa('Renovar com bônus novo', a.autoBonus, v => fazer({ operacao: 'autoBonus', ligado: v }), custos.autoBonus),
          caixa('Renovar com o mesmo bônus', a.lock, v => fazer({ operacao: 'lock', ligado: v }), custos.lock));
        partes.push(barra, situacao, opcoes);
      } else {
        relogioAtivo = barraAtiva = situacao = null;
        partes.push(listaParaEscolher(s));
      }
      // Botões: nova lista (com o relógio do giro grátis), escolher direto (5 cards) e trocar bônus (1 card).
      const botoes = criar('div', null, 'prey-botoes');
      barraGratis = criar('progress', null, 'prey-gratis'); barraGratis.max = PREY.intervaloGratis;
      textoGratis = criar('span', null, 'prey-preco');
      const nova = botaoAcao('Nova lista', '⟳', [barraGratis, textoGratis], async () => {
        const atual = estado.slots[indice];
        const avisos = [atual.gratisEm > 0 ? 'Custa ' + numero(atual.custoLista) + ' Z (o próximo giro pago custa o dobro).' : '',
          atual.ativa ? 'Descarta a prey ativa (' + atual.ativa.nome + ').' : ''].filter(Boolean);
        if (avisos.length && !await confirmarNoJogo({ titulo: 'Nova lista?', texto: avisos.join(' ') })) return;
        fazer({ operacao: 'novaLista' });
      }, false);
      const direto = botaoAcao('Escolher criatura direto', '/assets/prey/alvo.png', [custoCards(custos.escolher)], () => { escolhaAberta = !escolhaAberta; render(estado.slots[indice]); },
        cards < custos.escolher || !catalogo.length);
      const trocar = botaoAcao('Trocar bônus (o tempo volta a 2 h)', '/assets/prey/dados.png', [custoCards(custos.bonus)], async () => {
        if (await confirmar('Trocar bônus?', 'Gastar ' + custos.bonus + ' Prey Card para trocar o bônus. As estrelas não diminuem e o tempo volta a 2 h.')) fazer({ operacao: 'trocarBonus' });
      }, !a || cards < custos.bonus);
      botoes.append(nova, direto, trocar);
      partes.push(botoes);
      if (escolhaAberta && cards >= custos.escolher) {
        const painelEscolha = criar('div', null, 'prey-escolha');
        const sel = criar('select'); sel.setAttribute('aria-label', 'Criatura para escolher direto no slot ' + (indice + 1));
        for (const c of catalogo) { const o = criar('option', c.nome); o.value = c.tipo; sel.append(o); }
        const ok = criar('button', 'Confirmar'); ok.type = 'button';
        ok.onclick = async () => {
          // Guarda a escolha antes de perguntar: a lista pode ser redesenhada enquanto a janela está aberta.
          const nome = sel.selectedOptions[0]?.textContent ?? '', tipo = sel.value;
          if (!await confirmar('Escolher ' + nome + '?', 'Gastar ' + custos.escolher + ' Prey Cards para escolher ' + nome + '.')) return;
          escolhaAberta = false; fazer({ operacao: 'escolherDireto', tipo });
        };
        painelEscolha.append(sel, ok); partes.push(painelEscolha);
      } else escolhaAberta = false;
      janela.replaceChildren(...partes);
      relogios(s);
    }
    function relogios(s) {
      if (s.bloqueado) return;
      const a = s.ativa;
      if (a && relogioAtivo) {
        relogioAtivo.textContent = relogio(a.restante); barraAtiva.value = a.restante;
        situacao.textContent = a.cacando ? 'Caçando' : 'Pausado: desce matando monstros fora da zona segura';
        situacao.dataset.cacando = String(a.cacando);
      }
      if (barraGratis) {
        barraGratis.value = PREY.intervaloGratis - s.gratisEm;
        textoGratis.textContent = s.gratisEm > 0 ? numero(s.custoLista) + ' Z · grátis em ' + relogio(s.gratisEm / 1000) : 'Grátis';
      }
    }
    return { janela, render, relogios };
  }
  const janelas = Array.from({ length: PREY.slots }, (_, i) => criarSlot(i));
  slots.append(...janelas.map(j => j.janela));

  // Preferências, saldos e retorno das ações são compartilhados pelos dois slots.
  const saldo = (icone, rotulo) => {
    const caixaSaldo = criar('span', null, 'prey-saldo'), valor = criar('b'), img = criar('img');
    img.src = icone; img.alt = ''; caixaSaldo.title = rotulo; caixaSaldo.setAttribute('aria-label', rotulo);
    caixaSaldo.append(valor, img);
    return { caixaSaldo, valor };
  };
  const zeni = saldo(ICONE_ZENI, 'Zeni'), cardsRodape = saldo(ICONE_CARD, 'Prey Cards');
  const saldos = criar('div', null, 'prey-saldos'); saldos.append(zeni.caixaSaldo, cardsRodape.caixaSaldo);
  // Acompanhar: mostra o tempo das preys no painel de acompanhamento da tela, embaixo da task e do Bestiário.
  const acompanhar = caixa('Acompanhar o tempo na tela', false, v => executar({ operacao: 'acompanhar', ligado: v }));
  const preferencias = criar('div', null, 'prey-preferencias');
  preferencias.append(caixa('Usar as cartas sem confirmação', semConfirmacao(), v => {
    try { localStorage.setItem(CHAVE_SEM_CONFIRMACAO, v ? '1' : '0'); } catch {}
  }), acompanhar);
  rodape.append(preferencias, saldos, status);
  function atualizarCards() {
    zeni.valor.textContent = numero(estado.zeni ?? 0);
    cardsRodape.valor.textContent = numero(estado.cards);
    acompanhar.querySelector('input').checked = estado.acompanhar === true;
  }
  function render() { estado.slots.forEach((s, i) => janelas[i]?.render(s)); atualizarCards(); }
  return {
    // A Enciclopédia recarrega a cada abate (o Bestiário conta abates) e manda o catálogo de novo. Ele não muda: só
    // redesenha se mudar de verdade. Antes redesenhava a cada abate e, no auto hunt, o clique em "Escolher" se perdia.
    aplicarCatalogo(lista) {
      const novo = Array.isArray(lista) ? lista : [], sig = JSON.stringify(novo.map(c => c.tipo));
      if (sig === assinaturaCatalogo) return;
      assinaturaCatalogo = sig; catalogo = novo; assinatura = ''; if (estado) render();
    },
    atualizar(novo) {
      if (!novo?.slots) return;
      estado = novo;
      // Tempo e relógio do giro grátis mudam a cada snapshot: não redesenham a janela (mantém select aberto e foco).
      const sig = JSON.stringify({ ...novo, zeni: 0, slots: novo.slots.map(({ gratisEm, ativa, ...resto }) =>
        ({ ...resto, ativa: ativa && { ...ativa, restante: 0, cacando: 0 }, gratis: gratisEm > 0 })) });
      if (sig !== assinatura) { assinatura = sig; render(); }
      else { estado.slots.forEach((s, i) => janelas[i]?.relogios(s)); atualizarCards(); }
    }
  };
}

// Acompanhamento na tela (pedido do Pedro, 16/12/2026): só mostra, sem ações. Fica dentro do painel de acompanhamento
// (o mesmo da task e do Bestiário), embaixo deles, para nunca cobrir os outros. Uma linha por prey ativa: retrato,
// nome, bônus e a barra com o tempo que falta. Para trocar, renovar ou girar, abre-se a Prey na Enciclopédia.
export function instalarAcompanhamentoPrey({ criar, retrato, fechar }) {
  const caixa = criar('div', null, 'hud-prey');
  // × fecha o acompanhamento (desliga a mesma opção da aba Prey; volta a ligar por lá).
  const botaoFechar = criar('button', '×', 'hud-prey-fechar');
  botaoFechar.type = 'button'; botaoFechar.title = 'Parar de acompanhar a Prey'; botaoFechar.setAttribute('aria-label', 'Parar de acompanhar a Prey');
  let assinatura = '', linhas = [], fechando = false;
  botaoFechar.onclick = async () => {
    if (fechando) return;
    fechando = true; caixa.hidden = true;
    try { const r = await fechar?.(); if (!r?.ok) fechando = false; } catch { fechando = false; }
  };
  function montar(ativas) {
    linhas = ativas.map(a => {
      const linha = criar('div', null, 'hud-prey-linha');
      const r = retrato(a.tipo); r.classList.add('hud-prey-retrato');
      const info = criar('div', null, 'hud-prey-info');
      const titulo = criar('span', '◎ ' + a.nome + ' · ' + (a.bonus === 'reducao' ? '−' : '+') + a.percentual + '% ' + PREY.bonus[a.bonus].nome.toLowerCase(), 'hud-prey-nome');
      const tempo = criar('div', null, 'hud-prey-tempo'), barra = criar('progress'), texto = criar('span', null, 'hud-prey-relogio');
      barra.max = a.duracao; tempo.append(barra, texto);
      info.append(titulo, tempo); linha.append(r, info);
      return { linha, barra, texto };
    });
    caixa.replaceChildren(botaoFechar, ...(linhas.length ? linhas.map(l => l.linha) : [criar('span', '◎ Prey: escolha uma criatura na Enciclopédia', 'hud-prey-nome')]));
  }
  return {
    elemento: caixa,
    // Devolve se a Prey aparece no painel (o painel some quando nada está acompanhado).
    atualizar(prey) {
      // Enquanto o servidor confirma o ×, não reaparece.
      if (!prey?.acompanhar || !prey.slots || fechando) { caixa.hidden = true; assinatura = ''; if (!prey?.acompanhar) fechando = false; return false; }
      const ativas = prey.slots.filter(s => !s.bloqueado && s.ativa).map(s => s.ativa);
      const sig = JSON.stringify(ativas.map(a => [a.tipo, a.bonus, a.percentual]));
      if (sig !== assinatura) { assinatura = sig; montar(ativas); }
      ativas.forEach((a, i) => {
        const l = linhas[i]; if (!l) return;
        l.barra.value = a.restante;
        l.texto.textContent = relogio(a.restante) + (a.cacando ? '' : ' · pausado');
        l.linha.dataset.cacando = String(a.cacando);
      });
      caixa.hidden = false;
      return true;
    }
  };
}
