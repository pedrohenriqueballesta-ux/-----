// Janela de confirmação do jogo (30/12/2026), no lugar do confirm() do navegador: aquele mostrava o endereço do site e
// congelava a tela até a resposta. Aqui o jogo continua rodando atrás e a resposta vem numa promessa (true = confirmou).
// Esc, Cancelar, clicar fora, abrir outra janela ou voltar à tela de entrada valem como "não".
// A janela não pausa nada: quem chama deve guardar a escolha antes de esperar, e o servidor continua validando a ação.
let encerrarAtual = null;

export function confirmarNoJogo({ texto, titulo = 'Confirmar', confirmar = 'Confirmar', cancelar = 'Cancelar', icone = null, perigo = false }) {
  encerrarAtual?.();
  const criar = (tag, classe, conteudo) => {
    const e = document.createElement(tag); if (classe) e.className = classe; if (conteudo != null) e.textContent = conteudo; return e;
  };
  const janela = criar('dialog', 'confirmacao-jogo');
  janela.setAttribute('role', 'alertdialog');
  janela.setAttribute('aria-labelledby', 'confirmacaoTitulo'); janela.setAttribute('aria-describedby', 'confirmacaoTexto');
  const topo = criar('h2', 'confirmacao-titulo', titulo); topo.id = 'confirmacaoTitulo';
  const corpo = criar('div', 'confirmacao-corpo'), mensagem = criar('p', null, texto); mensagem.id = 'confirmacaoTexto';
  if (icone) { const img = criar('img'); img.src = icone; img.alt = ''; corpo.append(img); }
  corpo.append(mensagem);
  const botoes = criar('div', 'confirmacao-botoes');
  const nao = criar('button', null, cancelar), sim = criar('button', perigo ? 'perigo' : 'primario', confirmar);
  nao.type = sim.type = 'button';
  botoes.append(nao, sim); janela.append(topo, corpo, botoes);
  // No fim do body: o Esc do jogo fecha a última janela aberta da página, que precisa ser esta.
  document.body.append(janela);
  return new Promise(resolver => {
    let respondida = false;
    const encerrar = (resposta = false) => {
      if (respondida) return; respondida = true;
      if (encerrarAtual === encerrar) encerrarAtual = null;
      if (janela.open) janela.close();
      janela.remove(); resolver(resposta);
    };
    encerrarAtual = encerrar;
    sim.onclick = () => encerrar(true);
    nao.onclick = () => encerrar(false);
    janela.addEventListener('close', () => encerrar(false));
    // O clique no fundo escurecido chega no próprio <dialog>; dentro da caixa, chega num filho ou no espaço dela.
    janela.addEventListener('pointerdown', e => {
      if (e.target !== janela) return;
      const r = janela.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) encerrar(false);
    });
    janela.showModal();
    (perigo ? nao : sim).focus();
  });
}
