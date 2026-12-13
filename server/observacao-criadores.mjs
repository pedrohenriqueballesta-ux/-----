export const COMANDOS_OBSERVACAO = new Set(['observar', 'alternarVisibilidade', 'encerrarObservacao']);

export function comandoObservacao(texto) {
  if (typeof texto !== 'string') return null;
  const partes = /^\/(nc|tp|sairtp)(?:\s+(.*))?$/i.exec(texto.trim());
  if (!partes) return null;
  const comando = partes[1].toLowerCase();
  return {
    operacao: comando === 'tp' ? 'observar' : comando === 'nc' ? 'alternarVisibilidade' : 'encerrarObservacao',
    personagem: partes[2],
  };
}

const chaveNome = nome => typeof nome === 'string' ? nome.normalize('NFKC').trim().toLocaleLowerCase('pt-BR') : '';

export function observacaoPublica(p, game) {
  if (!p.observacaoCriador) return null;
  return {
    personagem: game.alvoDaObservacao(p)?.name ?? null,
    invisivel: p.observacaoCriador.invisivel,
  };
}

export function operarObservacao(game, p, { operacao, personagem }) {
  if (!p.connected || p.hp <= 0) return { ok:false, reason:'Personagem indisponível.' };
  const atual = p.observacaoCriador;
  let alvo = atual?.alvo;
  if (operacao === 'observar') {
    const nome = chaveNome(personagem);
    const encontrados = [...game.players.values()].filter(j =>
      j !== p && j.connected && !j.observacaoCriador && !j.salaTreino && chaveNome(j.name) === nome);
    if (encontrados.length !== 1) return { ok:false, reason:'Personagem online não encontrado.' };
    [alvo] = encontrados;
    game.iniciarObservacaoCriador(p, alvo);
  } else if (operacao === 'encerrarObservacao' || (atual && !atual.alvo)) {
    if (!atual) return { ok:false, reason:'O modo de observação já está desligado.' };
    p.observacaoCriador = null;
  } else if (atual) {
    atual.invisivel = !atual.invisivel;
  } else {
    game.iniciarObservacaoCriador(p);
  }
  const estado = observacaoPublica(p, game);
  const mensagem = estado?.personagem
    ? 'Observando ' + estado.personagem + (estado.invisivel ? ' · invisível.' : ' · visível.')
    : estado ? 'Modo invisível ligado.' : 'Observação encerrada.';
  return { ok:true, alvo, estado, mensagem };
}
