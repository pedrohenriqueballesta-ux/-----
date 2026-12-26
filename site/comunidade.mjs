import { cartao, data, detalhesPersonagem, el, link, numero, resumoPersonagem } from './ficha-personagem.mjs';

const telas = {
  '/rankings': ['Rankings', 'ranking'],
  '/personagens': ['Personagens', 'personagens'],
  '/personagem': ['Perfil público', 'personagem'],
  '/online': ['Jogadores online', 'online']
};
const caminho = location.pathname;
const [titulo, rota] = telas[caminho];
const params = new URLSearchParams(location.search);
const filtros = document.querySelector('#filtros');
const resultados = document.querySelector('#resultado');
const resumo = document.querySelector('#resumo');
const heading = document.querySelector('#titulo');
heading.textContent = titulo;
document.title = titulo + ' — DBZ Evolution';
document.querySelector(`#navegacao a[href="${rota === 'personagem' ? '/personagens' : caminho}"]`)?.setAttribute('aria-current', 'page');

function endereco(path, opcoes = {}, base = params) {
  const busca = new URLSearchParams(base);
  for (const [chave, valor] of Object.entries(opcoes)) {
    if (valor) busca.set(chave, valor);
    else busca.delete(chave);
  }
  return path + (busca.size ? '?' + busca : '');
}

function perfil(nome, d) {
  return endereco('/personagem', { nome, demo: d.demo ? 1 : null }, new URLSearchParams());
}

function seletor(rotulo, id, valores, atual) {
  const label = el('label', rotulo, 'account-field');
  const select = el('select');
  select.name = id;
  for (const [valor, nome] of valores) {
    const option = el('option', nome);
    option.value = valor;
    option.selected = valor === atual;
    select.append(option);
  }
  label.append(select);
  return label;
}

function formulario(d) {
  if (!['ranking', 'personagens'].includes(rota)) return;
  const form = el('form', null, 'public-filters');
  form.action = caminho;
  if (d.demo) {
    const hidden = el('input');
    Object.assign(hidden, { type: 'hidden', name: 'demo', value: '1' });
    form.append(hidden);
  }
  const label = el('label', 'Nome', 'account-field');
  const nome = el('input');
  Object.assign(nome, { type: 'search', name: 'q', maxLength: 40, value: params.get('q') ?? '', placeholder: rota === 'ranking' ? 'Buscar no ranking' : 'Buscar personagem' });
  label.append(nome);
  if (rota === 'ranking') {
    form.append(
      seletor('Categoria', 'categoria', d.categorias.map(c => [c.id, c.nome + (c.indisponivel ? ' (indisponível)' : '')]), d.categoria.id),
      seletor('Vocação', 'vocacao', [['', 'Todas'], ...d.vocacoes.map(v => [v.id, v.nome])], params.get('vocacao') ?? ''),
      seletor('Servidor', 'servidor', [[d.servidor.id, d.servidor.nome]], d.servidor.id)
    );
  }
  const submit = el('button', 'Buscar', 'button gold');
  submit.type = 'submit';
  form.append(label, submit);
  filtros.replaceChildren(form);
}

function paginacao(d) {
  const nav = el('nav', null, 'pagination');
  nav.setAttribute('aria-label', 'Páginas dos resultados');
  if (d.pagina > 1) nav.append(link('← Anterior', endereco(caminho, { pagina: d.pagina - 1 }), 'button outline small'));
  nav.append(el('span', `Página ${d.pagina} de ${d.paginas}`));
  if (d.pagina < d.paginas) nav.append(link('Próxima →', endereco(caminho, { pagina: d.pagina + 1 }), 'button outline small'));
  return nav;
}

function tabela(titulos, linhas) {
  const tabela = el('table', null, 'public-table');
  const head = el('thead'), colunas = el('tr'), corpo = el('tbody');
  for (const t of titulos) {
    const th = el('th', t);
    th.scope = 'col';
    colunas.append(th);
  }
  head.append(colunas);
  for (const { cells, posicao } of linhas) {
    const tr = el('tr');
    if (posicao >= 1 && posicao <= 3) tr.dataset.podio = String(posicao);
    for (const valor of cells) {
      const td = el('td');
      td.append(valor);
      tr.append(td);
    }
    corpo.append(tr);
  }
  tabela.append(head, corpo);
  const borda = el('div', null, 'public-table-wrap');
  borda.append(tabela);
  return borda;
}

function dadosRanking(d) {
  resumo.textContent = d.categoria.criterio;
  resumo.hidden = false;
  if (d.categoria.indisponivel) return [cartao('Categoria indisponível', el('p', d.categoria.criterio))];
  if (!d.linhas.length) return [cartao('Nenhum resultado', el('p', 'Não há posições publicadas para os filtros selecionados.'))];
  const guildas = d.categoria.id === 'guildas';
  const valor = n => d.categoria.id === 'tempo' ? `${numero.format(Math.floor(n / 3600))} h ${Math.floor(n % 3600 / 60)} min` : numero.format(n);
  return [tabela(['Posição', guildas ? 'Guilda' : 'Personagem', guildas ? 'Membros elegíveis' : 'Vocação', 'Valor'], d.linhas.map(l => ({
    posicao: l.posicao,
    cells: [
      el('strong', l.posicao + 'º', 'rank-position'),
      guildas ? `[${l.sigla}] ${l.nome}` : link(l.nome, perfil(l.nome, d)),
      guildas ? numero.format(l.membros) : l.vocacaoNome,
      valor(l.valor)
    ]
  }))), paginacao(d)];
}

function dadosPersonagens(d, online = false) {
  const saida = [];
  if (online) {
    const stats = el('div', null, 'online-summary');
    const estado = el('strong', d.online ? 'Online' : 'Indisponível', d.online ? 'presence is-online' : 'presence');
    stats.append(cartao(d.servidor.nome, estado),
      cartao('Conectados agora', el('strong', numero.format(d.totalConectados), 'account-value')),
      cartao('Recorde medido', el('strong', d.recorde == null ? '—' : numero.format(d.recorde), 'account-value'),
        el('p', d.recordeEm ? data.format(d.recordeEm) : 'Ainda sem recorde registrado.')));
    const manutencoes = d.manutencoes.map(m => el('p', `${m.titulo} · ${data.format(new Date(m.inicio))} a ${data.format(new Date(m.fim))}`));
    saida.push(stats, cartao('Manutenções', ...(manutencoes.length ? manutencoes : [el('p', 'Nenhuma manutenção programada divulgada.')])));
  }
  if (d.linhas.length) {
    saida.push(tabela(['Personagem', 'Nível', 'Vocação', 'Servidor'], d.linhas.map(l => ({
      cells: [link(l.nome, perfil(l.nome, d)), numero.format(l.nivel), l.vocacaoNome, d.servidor.nome]
    }))), paginacao(d));
  } else saida.push(cartao(online ? 'Lista pública vazia' : 'Nenhum resultado', el('p', online ? 'Nenhum personagem com presença pública está conectado.' : 'Nenhum perfil público corresponde à pesquisa.')));
  return saida;
}

function demonstracao(d) {
  if (!d.demonstraDisponivel) return [];
  const aviso = el('aside', null, 'demo-note');
  const destino = rota === 'personagem' ? '/personagens' : caminho;
  aviso.append(d.demo ? 'Demonstração local · personagens de teste fora do ranking competitivo.' : 'Prévia local do portal.',
    link(d.demo ? 'Ver dados do servidor' : 'Ver demonstração', endereco(destino, { demo: d.demo ? null : 1, pagina: null, nome: null })));
  return [aviso];
}

async function consultar(atualizacao = false) {
  try {
    const r = await fetch('/api/comunidade/' + rota + '?' + params);
    if (!r.ok) {
      const falha = await r.json().catch(() => ({}));
      throw new Error(falha.error);
    }
    const d = await r.json();
    if (!atualizacao) {
      formulario(d);
      if (d.demo) for (const a of document.querySelectorAll('.header a, .footer a')) {
        const destino = new URL(a.href);
        if (Object.hasOwn(telas, destino.pathname)) {
          destino.searchParams.set('demo', '1');
          a.href = destino.href;
        }
      }
    }
    let conteudo;
    if (rota === 'ranking') conteudo = dadosRanking(d);
    else if (rota === 'personagem') {
      document.title = d.nome + ' — DBZ Evolution';
      conteudo = [resumoPersonagem(d), detalhesPersonagem(d, (categoria, q) =>
        endereco('/rankings', { categoria, q, demo: d.demo ? 1 : null }, new URLSearchParams()))];
    } else conteudo = dadosPersonagens(d, rota === 'online');
    if (!atualizacao || !resultados.contains(document.activeElement)) resultados.replaceChildren(...demonstracao(d), ...conteudo);
  } catch (e) {
    const texto = e.message === 'personagemNaoEncontrado' ? 'O perfil não existe ou está privado.'
      : e.message === 'filtroInvalido' ? 'Os filtros informados não estão disponíveis.' : 'O servidor do jogo não respondeu.';
    resultados.replaceChildren(cartao(rota === 'online' ? 'Status indisponível' : 'Consulta indisponível', el('p', texto),
      link('Voltar à consulta', rota === 'personagem' ? '/personagens' : caminho)));
  } finally {
    resultados.setAttribute('aria-busy', 'false');
  }
}

consultar();
if (rota === 'online') setInterval(() => { if (!document.hidden) consultar(true); }, 15_000);
