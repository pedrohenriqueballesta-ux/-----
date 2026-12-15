export function instalarBosstiario({ criar, painel, comprar, numero }) {
  const saldo = criar('p', null, 'treinamento-saldo');
  const aviso = criar('p', null, 'bosstiario-aviso');
  aviso.setAttribute('role', 'status');
  const melhorias = criar('div', null, 'bosstiario-grade');
  const secao = criar('details');
  secao.append(criar('summary', 'Melhorias do Bosstiário'), melhorias);
  painel.append(saldo, secao, aviso);
  let estado, pendente, abertura = 0;

  function mostrarMelhorias() {
    saldo.textContent = `Pontos de Boss: ${numero(estado.saldo)} disponíveis · ${numero(estado.ganhos)} ganhos · ${numero(estado.gastos)} gastos`;
    melhorias.replaceChildren(...estado.melhorias.map(m => {
      const cartao = criar('article', null, 'bosstiario-cartao');
      const efeito = valor => (m.id === 'protecao' ? '−' : '+') + numero(valor) + '%';
      const botao = criar('button', m.proximo === null ? 'Nível máximo' : `Melhorar · ${numero(m.custo)} pontos`);
      botao.type = 'button';
      botao.disabled = pendente || m.proximo === null || estado.saldo < m.custo;
      botao.onclick = async () => {
        if (pendente) return;
        const atual = abertura;
        pendente = true;
        aviso.textContent = '';
        mostrarMelhorias();
        try {
          const resposta = await comprar({ operacao:'comprar', melhoria:m.id, versao:estado.versao });
          if (atual !== abertura) return;
          if (resposta.bosstiario && resposta.bosstiario.versao >= estado.versao) estado = resposta.bosstiario;
          aviso.textContent = resposta.ok ? 'Melhoria aplicada.' : (resposta.reason ?? 'Não foi possível comprar a melhoria.');
        } catch (erro) {
          if (atual === abertura) aviso.textContent = erro.message || 'Não foi possível comprar a melhoria.';
        } finally {
          if (atual === abertura) {
            pendente = false;
            mostrarMelhorias();
            melhorias.querySelectorAll('button')[estado.melhorias.findIndex(opcao => opcao.id === m.id)]?.focus();
          }
        }
      };
      cartao.append(criar('h4', m.nome), criar('p', `Nível ${m.nivel}/${m.limite} · Atual ${efeito(m.efeito)}`));
      if (m.proximo !== null) cartao.append(criar('p', `Próximo nível ${efeito(m.proximo)}`));
      cartao.append(botao);
      return cartao;
    }));
  }

  return {
    versao: () => estado?.versao ?? -1,
    reiniciar() {
      abertura++;
      estado = null;
      pendente = false;
      secao.open = false;
      saldo.textContent = 'Carregando Bosstiário…';
      aviso.textContent = '';
      melhorias.replaceChildren();
    },
    aplicar(novoEstado) {
      if (!estado || novoEstado.versao > estado.versao ||
          (novoEstado.versao === estado.versao && novoEstado.ganhos !== estado.ganhos)) {
        estado = novoEstado;
        mostrarMelhorias();
      }
    }
  };
}
