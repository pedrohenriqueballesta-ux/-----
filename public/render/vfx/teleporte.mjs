// Transição visual: a viagem continua sendo validada pela ação de portal do servidor.
const duracoesMs = [70, 70, 70, 80, 80, 80, 90, 90, 90, 100, 160, 160, 130, 90, 80, 60];
const finsEmMs = duracoesMs.reduce((fins, duracao) => [...fins, (fins.at(-1) ?? 0) + duracao], []);
const fins = Object.freeze(finsEmMs.map(ms => ms / 1000));
const quadroDaTroca = 9, quadroDaRevelacao = 13;
const duracao = fins.at(-1), revelar = fins[quadroDaRevelacao - 1];
export const TELEPORTE = Object.freeze({
  imagens: Object.freeze(duracoesMs.map((_, i) =>
    '/assets/teleports/transicao-nimbus/frame_' + String(i).padStart(2, '0') + '.png')),
  largura: 414, altura: 231, quadros: fins.length, fins,
  troca: fins[quadroDaTroca - 1], revelar, duracao,
  fadeEntrada: 0.09, fadeSaida: (finsEmMs.at(-1) - finsEmMs[quadroDaRevelacao - 1]) / 1000,
  limiteEspera: 20,
});

export class RelogioTeleport {
  constructor() { this.ativa = false; }
  iniciar() {
    if (this.ativa) return false;
    this.ativa = true;
    this.tempo = 0;
    this.saidaAdiada = false;
    this.inicioDaRevelacao = null;
    this.enviada = false;
    this.confirmada = false;
    this.erro = null;
    return true;
  }
  atualizar(dt, pronto = false) {
    if (!this.ativa) return { quadro: -1, viajar: false };
    this.tempo += dt;
    const viajar = !this.enviada && this.tempo + 1e-9 >= TELEPORTE.troca;
    if (viajar) this.enviada = true;
    const destinoPronto = this.confirmada && pronto;
    if (this.tempo + 1e-9 >= TELEPORTE.revelar && !destinoPronto) this.saidaAdiada = true;

    if (this.tempo >= TELEPORTE.duracao + TELEPORTE.limiteEspera && !destinoPronto)
      this.erro = 'O destino demorou para carregar. Confira a conexão.';
    if (!this.erro && this.tempo + 1e-9 < TELEPORTE.duracao) {
      const quadro = TELEPORTE.fins.findIndex(fim => this.tempo + 1e-9 < fim);
      const restante = (TELEPORTE.duracao - this.tempo) / TELEPORTE.fadeSaida;
      if (this.saidaAdiada) {
        return { quadro, viajar, carregando:true, opacidade:1, opacidadeQuadro:Math.min(1, restante) };
      }
      return { quadro, viajar, opacidade: Math.min(1, this.tempo / TELEPORTE.fadeEntrada, restante) };
    }
    if (!this.erro && this.saidaAdiada) {
      if (!destinoPronto) return { quadro: -1, viajar, carregando:true, opacidade:1 };
      this.inicioDaRevelacao ??= this.tempo;
      const restante = 1 - (this.tempo - this.inicioDaRevelacao) / TELEPORTE.fadeSaida;
      if (restante > 1e-9) return { quadro:-1, viajar, carregando:true, opacidade:restante };
    }
    this.ativa = false;
    return { quadro: -1, viajar: false };
  }
}

export function enquadramentoTeleport(largura, altura) {
  const t = TELEPORTE, escala = Math.min(largura / t.largura, altura / t.altura);
  const cobertura = Math.max(largura / t.largura, altura / t.altura);
  return { x: (largura - t.largura * escala) / 2, y: (altura - t.altura * escala) / 2,
    w: t.largura * escala, h: t.altura * escala,
    fundoW: t.largura * cobertura, fundoH: t.altura * cobertura };
}

export function criarTransicaoTeleport({ viajar, pronto, concluir, avisar, container }) {
  const relogio = new RelogioTeleport(), imagens = TELEPORTE.imagens.map(src => {
    const imagem = new Image(); imagem.src = src; return imagem;
  });
  let preparando = false, versao = 0, cobreMundo = false, emCarregamento = false;
  return {
    get ativa() { return preparando || relogio.ativa; },
    get cobreMundo() { return cobreMundo; },
    get podeDesenharDestino() { return relogio.confirmada && relogio.tempo >= TELEPORTE.fins[11]; },
    get emCarregamento() { return emCarregamento; },
    async iniciar(destino) {
      if (preparando || relogio.ativa) return;
      const rodada = ++versao;
      preparando = true;
      let camada;
      let prazo;
      try {
        // Não viaja com a tela descoberta se o arquivo estiver ausente ou ainda carregando.
        await Promise.race([Promise.all(imagens.map(imagem => imagem.decode())), new Promise((_, rejeitar) => {
          prazo = setTimeout(() => rejeitar(new Error('Não foi possível carregar a animação de teleporte.')), 10000);
        })]);
        clearTimeout(prazo);
        camada = document.createElement('div');
        camada.className = 'transicao-teleporte';
        camada.setAttribute('role', 'status');
        camada.setAttribute('aria-label', 'Viajando para o destino');
        const tela = document.createElement('div');
        tela.className = 'transicao-quadros';
        tela.setAttribute('aria-hidden', 'true');
        for (const imagem of imagens) {
          imagem.hidden = true;
          tela.append(imagem);
        }
        const carregando = document.createElement('p');
        carregando.className = 'transicao-carregando';
        carregando.hidden = true;
        carregando.textContent = 'Carregando destino…';
        camada.append(carregando, tela);
        (container || document.body).append(camada);
        relogio.iniciar();
        preparando = false;
        let anterior = performance.now(), ultimoQuadro = -1;
        const finalizar = () => {
          camada.remove();
          relogio.ativa = false;
          cobreMundo = emCarregamento = false;
          concluir();
          if (relogio.erro) avisar(relogio.erro);
        };
        const frame = agora => {
          // Quadros atrasados são pulados pelo relógio monotônico do navegador.
          const dt = Math.max(0, (agora - anterior) / 1000);
          anterior = agora;
          const estado = relogio.atualizar(dt, pronto(destino));
          if (estado.viajar) {
            Promise.resolve().then(() => viajar(destino)).then(resultado => {
              if (rodada !== versao || !relogio.ativa) return;
              if (!resultado?.ok) relogio.erro = resultado?.reason || 'O teleporte não foi autorizado.';
              else relogio.confirmada = true;
            }).catch(erro => { if (rodada === versao && relogio.ativa) relogio.erro = erro.message; });
          }
          if (!relogio.ativa) { finalizar(); return; }
          cobreMundo = estado.opacidade === 1;
          emCarregamento = estado.carregando && estado.quadro < 0;
          camada.style.opacity = String(estado.opacidade);
          carregando.hidden = !estado.carregando;
          tela.hidden = estado.quadro < 0;
          if (!tela.hidden) {
            tela.style.opacity = String(estado.opacidadeQuadro ?? 1);
            if (estado.quadro !== ultimoQuadro) {
              if (ultimoQuadro >= 0) imagens[ultimoQuadro].hidden = true;
              imagens[estado.quadro].hidden = false;
              ultimoQuadro = estado.quadro;
            }
          }
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      } catch (erro) {
        clearTimeout(prazo);
        camada?.remove(); preparando = false; relogio.ativa = false; cobreMundo = emCarregamento = false; concluir(); avisar(erro.message);
      }
    }
  };
}
