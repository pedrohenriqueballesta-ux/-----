export const numero = new Intl.NumberFormat('pt-BR');
export const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function el(tag, texto, classe) {
  const no = document.createElement(tag);
  if (texto != null) no.textContent = texto;
  if (classe) no.className = classe;
  return no;
}

export function link(texto, href, classe = 'text-link') {
  const no = el('a', texto, classe);
  no.href = href;
  return no;
}

export function cartao(titulo, ...conteudo) {
  const secao = el('section', null, 'account-card');
  secao.append(el('h2', titulo), ...conteudo);
  return secao;
}

export function lista(itens, vazio, descrever) {
  if (!itens?.length) return el('p', vazio);
  const ul = el('ul', null, 'icon-list');
  for (const item of itens) {
    const li = el('li');
    if (typeof item.icone === 'string' && item.icone.startsWith('/assets/')) {
      const imagem = el('img');
      imagem.src = item.icone;
      imagem.alt = '';
      imagem.width = 40;
      imagem.height = 40;
      imagem.loading = 'lazy';
      li.append(imagem);
    } else if (['sprite-cura', 'sprite-soco', 'sprite-kame', 'sprite-barrier', 'sprite-galick'].includes(item.icone)) {
      const sprite = el('span', null, 'skill-icon ' + item.icone);
      sprite.setAttribute('aria-hidden', 'true');
      li.append(sprite);
    }
    li.append(el('span', descrever(item)));
    ul.append(li);
  }
  return ul;
}

const retratos = {
  goku: '/assets/hud/vocacoes/goku.png', vegeta: '/assets/hud/vocacoes/vegeta.png',
  boo: '/assets/hud/vocacoes/profile_majin_boo.png', piccolo: '/assets/hud/vocacoes/profile_piccolo.png'
};

export function resumoPersonagem(d, anuncio = false) {
  const topo = el('section', null, 'character-summary');
  const arte = el('div', null, 'character-art');
  const imagem = el('img');
  imagem.src = retratos[d.vocacao] ?? retratos.goku;
  imagem.alt = d.vocacaoNome;
  imagem.width = 96;
  imagem.height = 96;
  arte.append(imagem);
  import('/render/hud/vocacao-retrato.mjs').then(({ spriteVocacao }) => {
    if (arte.isConnected) arte.append(spriteVocacao(d.vocacao, d.aparencia));
  }).catch(() => {});
  const texto = el('div', null, 'character-title');
  texto.append(el('p', d.vocacaoNome + ' · Nível ' + numero.format(d.nivel), 'eyebrow'),
    el('h2', d.nome),
    el('p', d.guilda ? `[${d.guilda.sigla}] ${d.guilda.nome}` : 'Sem guilda'));
  const estado = el('span', anuncio ? 'Ficha do anúncio' : d.online === null ? 'Presença privada' : d.online ? 'Online' : 'Offline', d.online ? 'presence is-online' : 'presence');
  texto.append(estado);
  const numeros = el('dl', null, 'character-numbers');
  for (const [rotulo, valor] of [['Experiência', numero.format(d.xp)], ['Forma ativa', d.transformacao ?? (d.online ? 'Base' : '—')]]) {
    numeros.append(el('dt', rotulo), el('dd', valor));
  }
  topo.append(arte, texto, numeros);
  return topo;
}

// Componentes de apresentação recebem apenas uma projeção pública da ficha.
// O Bazaar poderá reutilizá-los com uma projeção própria do anúncio.
export function detalhesPersonagem(d, linkRanking) {
  const grid = el('div', null, 'account-grid character-details');
  const esquerda = el('div', null, 'account-stack'), direita = el('div', null, 'account-stack');
  const posicoes = el('ul', null, 'icon-list');
  for (const p of d.posicoes) {
    const li = el('li');
    li.append(link(`${p.nome} · ${numero.format(p.posicao)}º`, linkRanking(p.categoria, d.nome)));
    posicoes.append(li);
  }
  esquerda.append(
    cartao('Skills', lista(d.skills, 'Nenhuma técnica disponível.', s => `${s.nome} · ${s.valor} ranks`)),
    cartao('Equipamentos', lista(d.equipamentos, d.equipamentos === null ? 'Equipamentos privados.' : 'Nenhuma peça visível.', i => i.nome)),
    cartao('Proficiência de armas', lista(d.proficiencias, 'Nenhum progresso registrado.', a => `${a.nome} · Nível ${a.nivel} · ${numero.format(a.xp)} XP`))
  );
  direita.append(
    ...(linkRanking ? [cartao('Rankings', d.posicoes.length ? posicoes : el('p', 'Nenhuma posição publicada.'))] : []),
    cartao('Medalhas', lista(d.medalhas, 'Nenhuma medalha publicada neste perfil.', m => m.nome)),
    cartao('Montarias', el('p', 'Disponível · ' + d.montarias.join(', ')), el('p', d.montaria ? 'Ativa · ' + d.montaria : 'Sem montaria ativa.')),
    ...(linkRanking ? [cartao('Mortes recentes', lista(d.mortes, 'Nenhuma morte registrada a partir desta atualização.', m => `${data.format(m.quando)} · Nível ${m.nivel}`))] : [])
  );
  grid.append(esquerda, direita);
  return grid;
}
