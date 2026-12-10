import { fecharOutrasJanelas } from './janelas-hud.mjs';

export function instalarPainelCriadores({ api, soltarTeclas }) {
  const obter = id => document.getElementById(id);
  const janela = obter('criadoresDialog');
  const titulo = obter('criadoresTitulo');
  const barra = obter('ferramentasCriador');
  const abas = obter('criadoresAbas');
  const moderacao = obter('criadoresConteudo');
  const godmode = obter('criadoresGodmode');
  const abaModeracao = obter('criadoresAbaModeracao');
  const abaGodmode = obter('criadoresAbaGodmode');
  const controlesGodmode = obter('godmodeControles');
  const avisoObservacao = obter('godmodeObservacao');
  const status = obter('criadoresStatus');
  const atualizar = obter('criadoresAtualizar');
  const form = obter('criadoresModeracao');
  const nome = obter('criadoresPersonagem');
  const abrir = obter('criadoresAbrir');
  const observacao = obter('criadoresObservacao');
  const nomeObservado = obter('criadoresObservarNome');
  const nc = obter('criadoresNc');
  const sair = obter('criadoresSairObservacao');
  const controles = [atualizar, ...janela.querySelectorAll('form button')];
  const operacoesDeObservacao = new Set(['observar', 'alternarVisibilidade', 'encerrarObservacao']);

  async function carregar(operacao, personagem) {
    controles.forEach(botao => { botao.disabled = true; });
    status.textContent = 'Aguarde…';
    try {
      const r = await api({ aba:'criadores', operacao, personagem });
      if (!r.ok) {
        status.textContent = r.reason;
        return;
      }
      const ambiente = {production:'Alpha', staging:'Testes', development:'Desenvolvimento local'}[r.ambiente] || r.ambiente;
      obter('criadoresMetricas').textContent = [
        ambiente, `${r.online} online`, `${r.mobs} criaturas`,
        `Tick médio ${r.tickMedioMs} ms`, `${r.memoriaMB} MB em memória`,
      ].join(' · ');
      obter('criadoresSilenciados').textContent = r.silenciados.length
        ? 'Contas silenciadas · ' + r.silenciados.join(', ') : 'Nenhuma conta silenciada.';
      if (operacoesDeObservacao.has(operacao)) {
        status.textContent = '';
        if (operacao === 'observar') janela.close();
      } else {
        status.textContent = operacao ? (operacao === 'silenciar' ? 'Conta silenciada.' : 'Chat liberado.') : '';
      }
    } catch (erro) {
      status.textContent = erro.message;
    } finally {
      controles.forEach(botao => { botao.disabled = false; });
    }
  }

  let podeModerar = false, podeUsarGodmode = false;
  let abaAtual = null;
  const selecionarAba = aba => {
    if (aba === 'moderacao' && !podeModerar) return;
    if (aba === 'godmode' && !podeUsarGodmode) return;
    abaAtual = aba;
    moderacao.hidden = aba !== 'moderacao';
    godmode.hidden = aba !== 'godmode';
    abaModeracao.setAttribute('aria-pressed', String(!moderacao.hidden));
    abaGodmode.setAttribute('aria-pressed', String(!godmode.hidden));
  };
  abaModeracao.onclick = () => {
    selecionarAba('moderacao');
    if (!moderacao.hidden) carregar();
  };
  abaGodmode.onclick = () => selecionarAba('godmode');
  abrir.onclick = () => {
    soltarTeclas();
    fecharOutrasJanelas(janela);
    janela.showModal();
    if (abaAtual === 'moderacao') carregar();
  };
  atualizar.onclick = () => carregar();
  form.onsubmit = evento => {
    evento.preventDefault();
    if (evento.submitter?.value && nome.value.trim()) carregar(evento.submitter.value, nome.value.trim());
  };

  observacao.onsubmit = evento => {
    evento.preventDefault();
    const jogador = nomeObservado.value.trim();
    if (jogador) carregar('observar', jogador);
  };
  nc.onclick = () => carregar('alternarVisibilidade');
  sair.onclick = () => carregar('encerrarObservacao');

  return (permissoes, estado) => {
    podeModerar = Boolean(permissoes?.criador);
    podeUsarGodmode = Boolean(permissoes?.ferramentasDev);
    const tituloPainel = podeModerar ? 'Painel dos criadores' : 'God Mode';
    if (titulo.textContent !== tituloPainel) titulo.textContent = tituloPainel;
    const visibilidade = estado?.invisivel ? 'Invisível' : 'Visível';
    const rotulo = estado?.personagem ? 'Observando ' + estado.personagem + ' · ' + visibilidade
      : estado ? 'Modo invisível ativo' : tituloPainel;
    if (abrir.textContent !== rotulo) abrir.textContent = rotulo;
    const indicador = obter('criadoresObservacaoEstado');
    if (indicador.textContent !== (estado ? rotulo : 'Digite o nome do jogador para acompanhar sua visão da hunt.'))
      indicador.textContent = estado ? rotulo : 'Digite o nome do jogador para acompanhar sua visão da hunt.';
    sair.hidden = !estado;
    barra.hidden = !podeModerar && !podeUsarGodmode;
    abas.hidden = !podeModerar || !podeUsarGodmode;
    controlesGodmode.hidden = Boolean(estado);
    avisoObservacao.hidden = !estado;
    if (barra.hidden) {
      if (janela.open) janela.close();
      selecionarAba(null);
    } else if (!abaAtual || (abaAtual === 'moderacao' ? !podeModerar : !podeUsarGodmode)) {
      selecionarAba(podeModerar ? 'moderacao' : 'godmode');
    }
  };
}
