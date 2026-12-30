import { TREINAMENTO } from '../../shared/tecnicas/treinamento-config.mjs';
import { confirmarNoJogo } from './confirmacao.mjs';

// Cartão dos atributos do personagem: usa o mesmo id que o servidor aceita em compra e redistribuição.
const ATRIBUTOS = 'atributos';
const CASAS_ATRIBUTO = { defesa: 100, capacidade: 10 };

export function instalarTreinamento({ criar, painel, t, numero, comprar, atualizarSaldo, confirmar = confirmarNoJogo }) {
  // O estado pode mudar enquanto a janela está aberta: só segue se ainda der para redistribuir.
  const confirmarReset = async texto => {
    const abertura = ciclo;
    const sim = await confirmar({ titulo: t('treinoConfirmarTitulo'), texto, confirmar: t('treinoConfirmarSim'), cancelar: t('treinoConfirmarNao'), perigo: true });
    return sim && abertura === ciclo && !pendente && Boolean(dados?.podeRedistribuir);
  };
  const saldo = criar('p', '', 'treinamento-saldo');
  const tela = criar('div', null, 'treinamento-lista');
  const status = criar('p', '', 'treinamento-status');
  status.setAttribute('role', 'status');
  const rodape = criar('footer', null, 'treinamento-rodape');
  const filtros = criar('div', null, 'treinamento-filtros');
  function criarFiltro(rotulo, opcoes) {
    const label = criar('label', t(rotulo));
    const select = criar('select');
    for (const [valor, texto] of opcoes) {
      const opcao = criar('option', t(texto));
      opcao.value = valor;
      select.append(opcao);
    }
    select.value = '';
    select.onchange = () => { tela.scrollTop = 0; render(); };
    label.append(select);
    filtros.append(label);
    return select;
  }
  const porTecnica = criarFiltro('treinoFiltroTecnicas', [
    ['', 'treinoTodasTecnicas'], ['liberada', 'treinoSoLiberadas'], ['investida', 'treinoSoInvestidas'],
  ]);
  const porEfeito = criarFiltro('treinoFiltroEfeitos', [
    ['', 'treinoTodosEfeitos'], [ATRIBUTOS, 'treinoAtributos'], ...Object.keys(TREINAMENTO.porRank).map(id => [id, 'treino_' + id]),
  ]);
  const reset = criar('button');
  reset.type = 'button';
  const motivoReset = criar('small');
  rodape.append(reset, motivoReset);
  painel.append(saldo, filtros, tela, rodape, status);

  let dados = null, pendente = false, ciclo = 0;
  let tecnicaEmFoco = null;
  const cartoes = new Map();
  const escreverSaldo = () => dados ? t('treinoSaldo', {
    ganhos: numero(dados.ganhos), investidos: numero(dados.investidos), disponiveis: numero(dados.disponiveis),
  }) : t('carregando');
  const pontosDaTecnica = tecnica => tecnica.melhorias.reduce((total,m) => total + m.rank * dados.custo, 0);

  function render() {
    saldo.textContent = escreverSaldo();
    atualizarSaldo(saldo.textContent);
    const posicao = tela.scrollTop;
    tela.replaceChildren();
    cartoes.clear();
    reset.textContent = t('treinoResetar');
    const bloqueioReset = !dados ? '' : !dados.podeRedistribuir ? 'treinoZonaSegura' : !dados.investidos ? 'treinoSemRanks' : '';
    reset.disabled = pendente || !dados || Boolean(bloqueioReset);
    motivoReset.textContent = bloqueioReset ? t(bloqueioReset) : '';
    if (!dados) return;
    const atributos = dados.atributos?.length ? [{ id: ATRIBUTOS, nome: t('treinoAtributosCartao'), liberada: true,
      comum: null, nivelMinimo: 0, melhorias: dados.atributos }] : [];
    const visiveis = [...atributos, ...dados.tecnicas].filter(tecnica => {
      if (porTecnica.value === 'liberada' && !tecnica.liberada) return false;
      if (porTecnica.value === 'investida' && !pontosDaTecnica(tecnica)) return false;
      if (porEfeito.value === ATRIBUTOS) return tecnica.id === ATRIBUTOS;
      return !porEfeito.value || tecnica.melhorias.some(m => m.id === porEfeito.value);
    });
    if (!visiveis.length) tela.append(criar('p', t(dados.tecnicas.length ? 'treinoFiltroVazio' : 'treinoSemTecnicas')));
    for (const [comum, rotulo] of [[null, 'treinoAtributos'], [true, 'treinoComuns'], [false, 'treinoVocacao']]) {
      const tecnicas = visiveis.filter(tecnica => tecnica.comum === comum)
        .sort((a,b) => Number(b.liberada) - Number(a.liberada) || a.nivelMinimo - b.nivelMinimo);
      if (!tecnicas.length) continue;
      const grupo = criar('section', null, 'treinamento-grupo');
      grupo.append(criar('h3', t(rotulo), 'treinamento-grupo-titulo'), ...tecnicas.map(cartao));
      tela.append(grupo);
    }
    tela.scrollTop = posicao;
    focarCartao();
  }

  function focarCartao() {
    const artigo = cartoes.get(tecnicaEmFoco);
    if (!artigo || painel.hidden) return;
    tecnicaEmFoco = null;
    artigo.scrollIntoView({ block:'nearest' });
    artigo.focus({ preventScroll:true });
  }

  // Ícones das linhas do Treino de atributos (arte do Pedro, 17/12/2026).
  const ICONE_ATRIBUTO = { vida:'vida', kiMaximo:'ki', defesa:'defesa', capacidade:'carga', velocidade:'velocidade' };

  function cartao(tecnica) {
    const artigo = criar('article', null, 'treinamento-tecnica');
    artigo.tabIndex = -1;
    cartoes.set(tecnica.id, artigo);
    const cabecalho = criar('h4');
    const atributo = tecnica.id === ATRIBUTOS;
    if (!atributo) {
      const icone = tecnica.imagem ? criar('img') : criar('span', null, 'tecnica-icone ' + tecnica.icone);
      if (tecnica.imagem) { icone.src = tecnica.imagem; icone.alt = ''; icone.loading = 'lazy'; }
      else icone.setAttribute('aria-hidden', 'true');
      cabecalho.append(icone);
    }
    cabecalho.append(tecnica.nome);
    artigo.append(cabecalho);
    if (!tecnica.liberada) artigo.append(criar('p', t('treinoNivelMinimo', { nivel: tecnica.nivelMinimo }), 'treinamento-requisito'));
    const melhoriasVisiveis = tecnica.melhorias.filter(m => !porEfeito.value || atributo || m.id === porEfeito.value);
    for (const melhoria of melhoriasVisiveis) {
      const { id, rank, porRank } = melhoria;
      const linha = criar('div', null, 'treinamento-melhoria');
      const descricao = criar('div');
      const rotulo = t((atributo ? 'treinoAtributo_' : 'treino_') + id);
      const bonus = melhoria.unidade === 'un' ? n => t('treinoUnidades', { valor: numero(n * porRank) })
        : n => (n && porRank < 0 ? '−' : '+') + numero(Math.abs(n * porRank * 100)) + '%';
      const atual = bonus(rank), proximo = rank < dados.limite ? ' → ' + bonus(rank + 1) : atributo ? ' ' + t('treinoMaximo') : '';
      descricao.append(criar('strong', rotulo + ': ' + atual + proximo),
        criar('small', t('treinoRank', { rank, limite: dados.limite, custo: dados.custo })));
      if (atributo) {
        // Efeito por rank, total em 5/5 e o valor real calculado pelo servidor (atual → próximo rank).
        const casas = CASAS_ATRIBUTO[id] ?? 1;
        const valor = v => numero(Math.round(v * casas) / casas) + (id === 'capacidade' ? ' kg' : '');
        descricao.append(criar('small', t('treinoPorRank', { bonus: bonus(1), limite: dados.limite, total: bonus(dados.limite) })),
          criar('small', t('treinoValorAtual', { valor: valor(melhoria.valor) }) +
            (melhoria.proximo == null ? '' : ' → ' + valor(melhoria.proximo) + ' · ' +
              t('treinoValorMaximo', { limite: dados.limite, valor: valor(melhoria.maximo) }))));
      }
      const bloqueio = !tecnica.liberada ? 'treinoBloqueado' : rank >= dados.limite ? 'treinoRankMaximo' : dados.disponiveis < dados.custo ? 'treinoSemSaldo' : '';
      const botao = criar('button', t('treinoInvestir'));
      botao.type = 'button';
      botao.disabled = pendente || Boolean(bloqueio);
      botao.setAttribute('aria-label', t('treinoComprarNome', { melhoria: rotulo, tecnica: tecnica.nome }));
      botao.onclick = () => enviar({ operacao: 'comprar', tecnica: tecnica.id, melhoria: id, rank });
      if (bloqueio && tecnica.liberada) descricao.append(criar('small', t(bloqueio)));
      if (atributo && ICONE_ATRIBUTO[id]) {
        const img = criar('img', null, 'treinamento-atributo-icone');
        img.src = '/assets/treino/atributos/' + ICONE_ATRIBUTO[id] + '.png'; img.alt = ''; img.loading = 'lazy';
        linha.append(img);
      }
      linha.append(descricao, botao);
      artigo.append(linha);
    }
    const investidos = pontosDaTecnica(tecnica);
    if (investidos) {
      const acoes = criar('div', null, 'treinamento-rodape');
      const redistribuir = criar('button', t('treinoResetarTecnica'));
      redistribuir.type = 'button';
      redistribuir.disabled = pendente || !dados.podeRedistribuir;
      redistribuir.setAttribute('aria-label', t('treinoResetarNome', { tecnica: tecnica.nome }));
      redistribuir.onclick = async () => {
        if (redistribuir.disabled) return;
        const mensagem = t('treinoConfirmarResetTecnica', { tecnica: tecnica.nome, pontos: numero(investidos) });
        if (await confirmarReset(mensagem)) return enviar({ operacao:'resetarTecnica', tecnica:tecnica.id });
      };
      acoes.append(redistribuir);
      if (!dados.podeRedistribuir) acoes.append(criar('small', t('treinoZonaSegura')));
      artigo.append(acoes);
    }
    return artigo;
  }

  async function enviar(acao) {
    if (pendente || !dados) return;
    const abertura = ciclo;
    pendente = true;
    status.textContent = '';
    render();
    try {
      const resultado = await comprar({ ...acao, versao: dados.versao });
      if (abertura !== ciclo) return;
      aplicar(resultado.treinamento);
      status.textContent = t(resultado.ok ? (acao.operacao === 'comprar' ? 'treinoCompraFeita' : 'treinoResetFeito') :
        resultado.erro || 'treinoIndisponivel');
    } catch {
      if (abertura === ciclo) status.textContent = t('conexao');
    } finally {
      if (abertura === ciclo) { pendente = false; render(); }
    }
  }

  function aplicar(estado) {
    if (!estado || estado.versao < (dados?.versao ?? -1)) return;
    dados = estado;
    render();
  }

  reset.onclick = async () => {
    if (reset.disabled) return;
    if (await confirmarReset(t('treinoConfirmarReset', { pontos: numero(dados.investidos) }))) return enviar({ operacao: 'resetar' });
  };

  return {
    aplicar,
    focar(id) {
      tecnicaEmFoco = id;
      if (id && (porTecnica.value || porEfeito.value)) {
        porTecnica.value = porEfeito.value = '';
        render();
      } else focarCartao();
    },
    zonaSegura(segura) {
      if (dados && segura !== dados.podeRedistribuir) {
        dados = { ...dados, podeRedistribuir: segura };
        render();
      }
    },
    reiniciar() { ciclo++; dados = null; pendente = false; tecnicaEmFoco = null; status.textContent = ''; render(); },
  };
}
