import { cartao, data, detalhesPersonagem, el, link, lista, numero, resumoPersonagem } from './ficha-personagem.mjs';
import { entrarNoBazaar, estaAutenticado } from './site.mjs';

const raiz = '/bazaar', tela = location.pathname.slice(raiz.length);
const q = new URLSearchParams(location.search);
const corpo = document.querySelector('#bazaar-conteudo'), navegacao = document.querySelector('#bazaar-menu');
const titulos = new Map([
  ['', 'Vendas e leilões'], ['/proximos', 'Próximos leilões'], ['/historico', 'Histórico'], ['/anuncio', 'Detalhes do anúncio'],
  ['/meus-anuncios', 'Meus anúncios'], ['/meus-lances', 'Meus lances'], ['/minhas-compras', 'Minhas compras'],
  ['/anunciar', 'Anunciar personagem'], ['/notificacoes', 'Notificações'], ['/admin', 'Administração']
]);
const modalidades = { direta: 'Venda direta', leilao: 'Leilão', misto: 'Leilão com compra imediata' };
const situacoes = { ativo: 'Ativo', agendado: 'Agendado', vendido: 'Vendido', expirado: 'Encerrado sem lance', cancelado: 'Cancelado', impedido: 'Encerrado com devolução' };
const mensagem = {
  sessaoExpirada: 'Entre na sua conta para continuar.', bazaarPausado: 'O Bazaar está pausado.',
  anuncioMudou: 'O anúncio mudou. Recarregue a página e confira seus valores.', previaBazaarMudou: 'O personagem ou as taxas mudaram. Confira uma nova prévia.',
  compraPropria: 'A própria conta não pode comprar ou dar lance nesse anúncio.', vagaBazaar: 'A conta precisa de uma vaga de personagem livre.',
  saldoBazaar: 'Saldo premium insuficiente.', limiteCarteiraBazaar: 'A carteira não comporta o valor reservado ou recebido.',
  contaBazaarInapta: 'A conta precisa estar habilitada e ter e-mail verificado.', personagemBazaarInapto: 'Este personagem não pode ser negociado.',
  nivelBazaar: 'O personagem não atingiu o nível mínimo.', carenciaBazaar: 'O personagem está em carência após a compra.',
  limiteBazaar: 'O personagem já está anunciado ou a conta atingiu seu limite de anúncios.',
  personagemEmJogo: 'Encerre a sessão do personagem no jogo para publicar.',
  vinculoGuilda: 'Resolva o vínculo, convite ou pedido da guilda antes de anunciar.',
  vinculoMercado: 'Cancele as ofertas do personagem e retire seus créditos do mercado de itens.',
  vinculoEvento: 'Conclua a participação em eventos e resgate as recompensas pendentes.',
  bloqueioBazaar: 'O servidor encontrou um bloqueio incompatível com a negociação.',
  cancelamentoBazaar: 'O vendedor pode cancelar o anúncio antes do primeiro lance.',
  lanceBazaar: 'O lance não atende ao incremento ou às condições atuais.',
  senhaAtualInvalida: 'A senha atual está incorreta.', dadosBazaar: 'Confira datas, valores e limites.',
  persistenciaBazaar: 'A operação não foi gravada. Tente novamente.',
  permissaoNegada: 'Esta página exige permissão administrativa.', anuncioNaoEncontrado: 'Anúncio não encontrado.',
  limiteTentativas: 'Aguarde antes de tentar novamente.', conexao: 'O serviço do Bazaar está indisponível.'
};
const moedas = n => numero.format(n) + ' moedas';
const titulo = titulos.get(tela);
document.querySelector('#bazaar-titulo').textContent = titulo;
document.title = titulo + ' — DBZ Evolution';
for (const [id, texto] of titulos) if (!['/anuncio', '/admin'].includes(id)) {
  const a = link(texto, raiz + id);
  if (id === tela) a.setAttribute('aria-current', 'page');
  navegacao.append(a);
}

async function api(rota = '', dados) {
  const r = await fetch('/api/bazaar' + rota, dados === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados)
  });
  const json = await r.json().catch(() => ({}));
  if (r.status === 401 && json.error === 'sessaoExpirada' && ['/lance', '/comprar'].includes(rota)) {
    location.assign(entrarNoBazaar());
  }
  if (!r.ok) throw new Error(json.error ?? 'conexao');
  return json;
}

function campo(rotulo, nome, opcoes = {}) {
  const label = el('label', rotulo, 'account-field');
  const input = el('input');
  Object.assign(input, { name: nome, ...opcoes });
  label.append(input);
  return label;
}

function selecao(rotulo, nome, opcoes, atual = '') {
  const label = el('label', rotulo, 'account-field'), select = el('select');
  select.name = nome;
  for (const [v, texto] of opcoes) {
    const option = el('option', texto);
    option.value = v;
    option.selected = v === atual;
    select.append(option);
  }
  label.append(select);
  return label;
}

function form(campos, texto, enviar) {
  const f = el('form', null, 'account-form');
  const btn = el('button', texto, 'button gold');
  btn.type = 'submit';
  const status = el('p', '', 'account-feedback');
  status.role = 'alert';
  f.append(...campos, btn, status);
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (btn.disabled) return;
    btn.disabled = true;
    status.textContent = '';
    try { await enviar(Object.fromEntries(new FormData(f))); }
    catch (e) { status.textContent = mensagem[e.message] ?? mensagem.conexao; }
    finally { btn.disabled = false; }
  });
  return f;
}

// Um reenvio dos mesmos campos após falha de conexão usa a mesma chave.
function transacao(rota, valoresFixos = {}) {
  let json, chave;
  return async dados => {
    const valores = { ...valoresFixos, ...dados };
    const nova = JSON.stringify(valores);
    if (nova !== json) { json = nova; chave = crypto.randomUUID(); }
    return api('/' + rota, { ...valores, chave });
  };
}

function urlAnuncio(id) { return raiz + '/anuncio?id=' + encodeURIComponent(id); }

function bannerDemo() {
  return el('p', 'Demonstração local · contas de teste e moedas simuladas.', 'demo-note');
}

function prazo(a) {
  const n = el('p');
  if (!['ativo', 'agendado'].includes(a.situacao)) return n;
  const alvo = a.situacao === 'agendado' ? a.inicio : a.fim;
  n.dataset.prazo = String(alvo);
  n.dataset.inicio = a.situacao === 'agendado' ? 'Início em ' : 'Restam ';
  return n;
}

function atualizarPrazos() {
  for (const n of document.querySelectorAll('[data-prazo]')) {
    const minutos = Math.max(0, Math.ceil((Number(n.dataset.prazo) - Date.now()) / 60000));
    n.textContent = n.dataset.inicio + Math.floor(minutos / 60) + ' h ' + minutos % 60 + ' min';
  }
}

function tabela(anuncios, acao) {
  if (!anuncios.length) return cartao('Nenhum anúncio', el('p', 'Nenhum resultado para esta consulta.'));
  const grid = el('div', null, 'vault-list');
  for (const a of anuncios) {
    const f = a.ficha, preco = a.valorFinal ?? a.atual ?? a.inicial;
    const detalhes = el('div', null, 'vault-entry-info');
    detalhes.append(link(f.nome, urlAnuncio(a.id)), el('p', f.vocacaoNome + ' · Nível ' + f.nivel));
    const p = el('div');
    p.append(el('strong', moedas(preco), 'account-value'), el('p', modalidades[a.modalidade]));
    const situacao = el('div');
    situacao.append(el('strong', situacoes[a.situacao]), el('p', (a.situacao === 'agendado' ? 'Início ' : 'Fim ') +
      data.format(a.situacao === 'agendado' ? a.inicio : a.fim)), prazo(a));
    const row = el('article', null, 'vault-entry account-card');
    row.append(detalhes, p, situacao);
    if (acao) for (const item of acao(a)) row.append(item);
    grid.append(row);
  }
  return grid;
}

function pesquisa() {
  const f = el('form', null, 'public-filters bazaar-filters');
  f.action = location.pathname;
  const n = (rotulo, nome) => campo(rotulo, nome, { type: 'number', min: 0, value: q.get(nome) ?? '' });
  const t = (rotulo, nome) => campo(rotulo, nome, { value: q.get(nome) ?? '', maxLength: 40 });
  f.append(t('Nome', 'q'), selecao('Vocação', 'vocacao', [['', 'Todas'], ['goku', 'Goku'], ['vegeta', 'Vegeta'], ['boo', 'Majin Boo'], ['piccolo', 'Piccolo']], q.get('vocacao')),
    selecao('Modalidade', 'modalidade', [['', 'Todas'], ...Object.entries(modalidades)], q.get('modalidade')),
    selecao('Ordenar', 'ordem', [['recente', 'Mais recentes'], ['nivel', 'Maior nível'], ['menor', 'Menor preço'], ['maior', 'Maior preço'], ['fim', 'Encerramento próximo']], q.get('ordem')),
    n('Nível mínimo', 'nivelMin'), n('Nível máximo', 'nivelMax'), n('Preço mínimo', 'precoMin'), n('Preço máximo', 'precoMax'));
  const mais = el('details', null, 'bazaar-avancado');
  mais.append(el('summary', 'Mais filtros'));
  const campos = el('div', null, 'public-filters');
  campos.append(t('Skill treinada', 'skill'), t('Proficiência', 'arma'), t('Transformação', 'forma'), t('Medalha', 'medalha'),
    n('Até quantas horas', 'horas'), selecao('Servidor', 'servidor', [['principal', 'DBZ Evolution']], q.get('servidor')));
  mais.append(campos);
  f.append(mais, el('button', 'Buscar', 'button gold'));
  // CSP bloqueia submissão nativa; os filtros são navegação GET.
  f.addEventListener('submit', e => {
    e.preventDefault();
    const params = new URLSearchParams([...new FormData(f)].filter(([, valor]) => valor !== ''));
    location.assign(location.pathname + '?' + params);
  });
  return f;
}

function ficha(c) {
  const extra = el('div', null, 'account-grid');
  extra.append(
    cartao('Inventário incluído', lista(c.inventario, 'Mochila vazia.', i => i.quantidade + ' × ' + i.nome),
      ...(c.deposito?.length ? [el('h3', 'Depósito do Depot'), lista(c.deposito, '', i => i.quantidade + ' × ' + i.nome)] : []),
      ...(c.entregas.length ? [el('h3', 'Entregas do personagem'), lista(c.entregas, '', i => i.quantidade + ' × ' + i.nome)] : [])),
    cartao('Progressão e atributos', el('p', `Vida ${c.atributos.vida} · Ki ${c.atributos.ki} · Ataque ${c.atributos.ataque} · Defesa ${c.atributos.defesa}`),
      el('p', `Treinamento ${c.progresso.treino} · Bestiário ${c.progresso.bestiario} · Bosstiário ${c.progresso.bosstiario}`),
      el('p', 'Transformações · ' + (c.formas.join(', ') || 'Nenhuma desbloqueada')),
      el('p', 'Zeni incluído · ' + numero.format(c.zeni)),
      el('p', c.criadoEm ? 'Criação · ' + data.format(c.criadoEm) : 'Data de criação indisponível.')),
    cartao('Missões com progresso', lista(c.missoes, 'Nenhum progresso registrado.', m => (m.nome || 'Missão') + ' · ' + m.estado)),
    cartao('Recursos da conta', el('p', 'Saldo premium, VIP, skins da conta, Passe de Batalha, recompensas diárias, fichas de evento e credenciais permanecem com o vendedor.'))
  );
  return [resumoPersonagem(c, true), detalhesPersonagem(c), extra];
}

function confirmar(texto, rotulo, acao) {
  const dialog = el('dialog', null, 'bazaar-dialog');
  const cancelar = el('button', 'Voltar', 'button outline');
  cancelar.type = 'button';
  cancelar.onclick = () => dialog.close();
  dialog.append(el('h2', rotulo), el('p', texto), form([], 'Confirmar', async () => {
    await acao();
    dialog.close();
  }), cancelar);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

function anuncio(a, autenticado) {
  const b = cartao(modalidades[a.modalidade], el('p', situacoes[a.situacao]),
    el('p', 'Preço inicial · ' + moedas(a.inicial)),
    el('p', 'Lance atual · ' + (a.atual == null ? 'Sem lances' : moedas(a.atual))),
    el('p', 'Início ' + data.format(a.inicio) + ' · Fim ' + data.format(a.fim)), prazo(a));
  if (a.valorFinal != null) b.append(el('p', 'Valor final · ' + moedas(a.valorFinal)));
  if (a.situacao === 'ativo' && !autenticado) {
    b.append(link('Entrar na conta', entrarNoBazaar(), 'button gold'));
  } else if (a.situacao === 'ativo') {
    if (a.modalidade !== 'direta') {
      const enviar = transacao('lance', { id: a.id, revisao: a.revisao });
      b.append(form([campo('Próximo lance', 'valor', { type: 'number', value: a.proximo, min: a.proximo, required: true })], 'Revisar lance', async d => {
        confirmar('Reserva imediata de ' + moedas(Number(d.valor)) + '.', 'Confirmar lance', async () => {
          await enviar({ valor: Number(d.valor) });
          location.reload();
        });
      }));
    }
    if (a.compraImediata != null) {
      const enviar = transacao('comprar', { id: a.id, revisao: a.revisao, valor: a.compraImediata });
      const comprar = el('button', 'Comprar por ' + moedas(a.compraImediata), 'button gold');
      comprar.onclick = () => confirmar('O personagem será transferido para sua conta por ' + moedas(a.compraImediata) + '.', 'Confirmar compra', async () => {
        await enviar({});
        location.assign(raiz + '/minhas-compras');
      });
      b.append(comprar);
    }
  }
  const lances = cartao('Histórico de lances', lista(a.lances, 'Nenhum lance registrado.', l => data.format(l.quando) + ' · ' + moedas(l.valor)));
  lances.classList.add('vault-note');
  return [b, ...ficha(a.ficha), lances];
}

function anunciar(d) {
  const escolhido = q.get('personagem');
  const opcoes = el('div', null, 'account-actions');
  for (const c of d.opcoes) opcoes.append(link(c.nome + ' · Nível ' + c.nivel, raiz + '/anunciar?personagem=' + c.id, 'button outline small'));
  const painel = cartao('Escolher personagem', opcoes);
  if (!d.opcoes.length) painel.append(el('p', 'Crie um personagem em Minha Conta.'));
  if (!d.previa) return [painel];
  const c = d.opcoes.find(c => c.id === escolhido);
  if (c.impedimento) return [painel, cartao('Personagem indisponível', el('p', mensagem[c.impedimento] ?? mensagem.personagemBazaarInapto))];
  const cfg = d.config, revisao = el('div', null, 'vault-note');
  const campos = [
    selecao('Modalidade', 'modalidade', Object.entries(modalidades)),
    campo('Preço inicial ou fixo', 'valor', { type: 'number', min: 1, required: true }),
    campo('Compra imediata para leilão misto', 'compraImediata', { type: 'number', min: 1 }),
    campo('Duração em horas', 'horas', { type: 'number', min: cfg.horasMin, max: cfg.horasMax, value: cfg.horasMin, required: true }),
    campo('Agendar início', 'inicio', { type: 'datetime-local' })
  ];
  const envio = form(campos, 'Revisar anúncio', async v => {
    const valor = Number(v.valor), taxa = Math.floor(valor * cfg.comissaoBps / 10000);
    const dados = { personagem: escolhido, modalidade: v.modalidade, valor, horas: Number(v.horas),
      taxaEsperada: cfg.taxa, comissaoEsperada: cfg.comissaoBps, fotoVersao: d.fotoVersao,
      ...(v.compraImediata && v.modalidade === 'misto' && { compraImediata: Number(v.compraImediata) }),
      ...(v.inicio && { inicio: new Date(v.inicio).getTime() })
    };
    const publicar = transacao('publicar', dados);
    const taxaCompra = Math.floor((dados.compraImediata ?? 0) * cfg.comissaoBps / 10000);
    revisao.replaceChildren(cartao('Confirmar publicação',
      el('p', `Bruto ${moedas(valor)} · Comissão ${moedas(taxa)} · Líquido ${moedas(valor - taxa)}. Taxa de anúncio ${moedas(cfg.taxa)} cobrada na publicação.`),
      ...(dados.compraImediata ? [el('p', `Na compra imediata · Bruto ${moedas(dados.compraImediata)} · Comissão ${moedas(taxaCompra)} · Líquido ${moedas(dados.compraImediata - taxaCompra)}`)] : []),
      el('p', `${modalidades[v.modalidade]} · ${v.horas} h · ${dados.inicio ? data.format(dados.inicio) : 'Início imediato'}` +
        (dados.compraImediata ? ' · Compra imediata ' + moedas(dados.compraImediata) : '')),
      form([campo('Senha atual', 'senha', { type: 'password', autoComplete: 'current-password', required: true })], 'Publicar e bloquear personagem', async s => {
        const r = await publicar(s);
        location.assign(urlAnuncio(r.id));
      })));
    revisao.scrollIntoView({ block: 'start' });
  });
  envio.addEventListener('input', () => revisao.replaceChildren());
  return [painel, cartao('Condições de venda', el('p', 'Taxa de publicação · ' + moedas(cfg.taxa) + ' · Comissão · ' + numero.format(cfg.comissaoBps / 100) + '%.'),
    envio), revisao, el('h2', 'Prévia pública'), ...ficha(d.previa)];
}

const tiposNotificacao = { publicado: 'Anúncio publicado', lanceRecebido: 'Novo lance recebido', lanceFeito: 'Lance registrado',
  lanceSuperado: 'Lance superado', reservaDevolvida: 'Reserva devolvida', encerrando: 'Leilão próximo do encerramento', vendido: 'Personagem vendido',
  comprado: 'Compra concluída', expirado: 'Anúncio encerrado', cancelado: 'Anúncio cancelado', impedido: 'Negociação impedida' };

function administracao(d) {
  if (!d.administrativo) throw new Error('permissaoNegada');
  const labels = { taxa: 'Taxa de anúncio', comissaoBps: 'Comissão em pontos-base', incremento: 'Incremento mínimo',
    horasMin: 'Prazo mínimo em horas', horasMax: 'Prazo máximo em horas', nivelMin: 'Nível mínimo',
    limite: 'Limite de anúncios', carenciaHoras: 'Carência após transferência em horas' };
  const campos = Object.entries(labels).map(([k, label]) => campo(label, k, { type: 'number', min: 0, value: d.config[k], required: true }));
  const boolean = (k, label) => selecao(label, k, [['true', 'Sim'], ['false', 'Não']], String(d.config[k]));
  const salvar = transacao('configurar');
  const senha = () => campo('Senha atual', 'senha', { type: 'password', autoComplete: 'current-password', required: true });
  return [
    cartao('Configuração', el('p', `${d.administrativo.ativos} ativos · ${d.administrativo.total} registrados · ${moedas(d.administrativo.taxas)} em taxas`),
      form([boolean('habilitado', 'Habilitado'), boolean('suspenso', 'Suspenso'), ...campos, senha()], 'Salvar configuração', async v => {
        const config = Object.fromEntries(Object.keys(labels).map(k => [k, Number(v[k])]));
        await salvar({ config: { ...config, habilitado: v.habilitado === 'true', suspenso: v.suspenso === 'true' }, senha: v.senha });
        location.reload();
      })),
    tabela(d.administrativo.negociacoes, a => {
      const inspecionar = el('details');
      inspecionar.append(el('summary', 'Investigação'), el('p', 'Vendedor ' + a.vendedor),
        el('p', 'Comprador ou líder ' + (a.comprador ?? '—')), lista(a.eventos, 'Sem eventos.', e => data.format(e.quando) + ' · ' + e.tipo + ' · ' + e.conta + (e.valor ? ' · ' + moedas(e.valor) : '')));
      const retorno = [inspecionar];
      if (['ativo', 'agendado'].includes(a.situacao)) {
        const moderar = transacao('moderar', { id: a.id, revisao: a.revisao });
        retorno.push(form([campo('Motivo', 'motivo', { required: true, maxLength: 200 }), senha()], 'Cancelar e devolver reserva', async d => {
          await moderar(d); location.reload();
        }));
      }
      return retorno;
    }),
    cartao('Auditoria administrativa', lista(d.administrativo.auditoria, 'Nenhuma ação registrada.', e => data.format(e.quando) + ' · ' + e.tipo + ' · ' + e.por + (e.motivo ? ' · ' + e.motivo : '')))
  ];
}

async function iniciar() {
  let partes;
  if (['', '/proximos', '/historico'].includes(tela)) {
    const params = new URLSearchParams(q);
    params.set('vista', tela === '/proximos' ? 'proximos' : tela === '/historico' ? 'historico' : 'ativos');
    const d = await api('?' + params);
    const paginacao = el('nav', null, 'pagination');
    const url = n => { const p = new URLSearchParams(q); p.set('pagina', n); return location.pathname + '?' + p; };
    if (d.pagina > 1) paginacao.append(link('Anterior', url(d.pagina - 1)));
    paginacao.append(el('span', `Página ${d.pagina} de ${d.paginas}`));
    if (d.pagina < d.paginas) paginacao.append(link('Próxima', url(d.pagina + 1)));
    partes = [...(d.demonstracao ? [bannerDemo()] : []), ...(d.habilitado ? [] : [el('p', 'Bazaar pausado.', 'demo-note')]),
      pesquisa(), tabela(d.linhas), paginacao];
  } else if (tela === '/anuncio') {
    const [dados, autenticado] = await Promise.all([
      api('?id=' + encodeURIComponent(q.get('id') ?? '')),
      estaAutenticado()
    ]);
    partes = anuncio(dados, autenticado);
  } else {
    const d = await api('/privado' + (q.get('personagem') ? '?personagem=' + encodeURIComponent(q.get('personagem')) : ''));
    if (d.podeAdministrar) navegacao.append(link('Administração', raiz + '/admin'));
    if (tela === '/anunciar') partes = anunciar(d);
    else if (tela === '/admin') partes = administracao(d);
    else if (tela === '/notificacoes') partes = [cartao('Últimas notificações', lista(d.notificacoes, 'Nenhuma notificação.', n =>
      data.format(n.quando) + ' · ' + (tiposNotificacao[n.tipo] ?? n.tipo) + ' · ' + n.personagem +
      (n.valor ? ' · ' + moedas(n.valor) : '') + (n.liquido != null ? ' · Recebido ' + moedas(n.liquido) + ' · Taxa ' + moedas(n.taxa) : '')))];
    else partes = [cartao('Carteira premium', el('p', 'Disponível · ' + moedas(d.saldo) + ' · Reservado · ' + moedas(d.reservado))),
      tabela(tela === '/minhas-compras' ? d.compras : tela === '/meus-lances' ? d.lances : d.anuncios, a => {
        if (tela !== '/meus-anuncios' || !['ativo', 'agendado'].includes(a.situacao) || a.atual !== null) return [];
        const b = el('button', 'Cancelar anúncio', 'button outline small'), cancelar = transacao('cancelar', { id: a.id, revisao: a.revisao });
        b.onclick = () => confirmar('O personagem voltará a ficar disponível. A taxa de publicação permanece registrada.', 'Cancelar anúncio', async () => { await cancelar({}); location.reload(); });
        return [b];
      })];
  }
  corpo.replaceChildren(...partes);
  atualizarPrazos();
}

iniciar().catch(e => corpo.replaceChildren(cartao('Consulta do Bazaar', el('p', mensagem[e.message] ?? mensagem.conexao),
  ...(e.message === 'sessaoExpirada' ? [link('Entrar', entrarNoBazaar())] : [])))).finally(() => corpo.setAttribute('aria-busy', 'false'));
if (tela === '/anuncio') window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
setInterval(atualizarPrazos, 15_000);
