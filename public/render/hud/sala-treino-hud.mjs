import { el, botao } from './hud-elementos.mjs';

export function instalarSalaTreinoHud(api, avisar) {
  const painel = el('aside',null,'hud-sala-treino');
  painel.hidden = true;
  painel.setAttribute('aria-label','Sala de Treino');
  const dano = el('span'), tecnica = el('span');
  const acoes = el('div',null,'sala-treino-acoes');
  for (const [recurso,rotulo] of [['ki','Restaurar Ki'],['hp','Simular HP baixo'],['medicoes','Zerar medições']]) {
    acoes.append(botao(rotulo,async()=>{
      try {
        const resultado = await api({type:'salaTreinoRecursos',recurso});
        if (!resultado.ok) avisar(resultado.reason || 'Ação indisponível na Sala de Treino.');
      } catch (erro) { avisar(erro.message); }
    }));
  }
  painel.append(el('strong','Sala de Treino'),dano,tecnica,acoes,el('small','Mire nos bonecos. Portal de saída ao sul.'));
  document.querySelector('main.jogo').append(painel);
  const numero = valor => valor.toLocaleString(document.documentElement.lang || 'pt-BR',{maximumFractionDigits:1});
  const atualizarTexto = (no,texto) => { if (no.textContent !== texto) no.textContent = texto; };
  return sala => {
    painel.hidden = !sala;
    if (!sala) return;
    const media = sala.acertos ? sala.danoTotal / sala.acertos : 0;
    atualizarTexto(dano,`Último golpe ${numero(sala.ultimoDano)} · Média ${numero(media)} por acerto · Total ${numero(sala.danoTotal)}`);
    const ultima = sala.tecnica;
    atualizarTexto(tecnica,ultima ? `${ultima.nome} · ${numero(ultima.ki)} Ki · ${ultima.recarga > 0 ? 'Pronta em ' + numero(ultima.recarga) + ' s' : 'Pronta'}` : 'Use uma técnica para medir o custo de Ki e a recarga.');
  };
}
