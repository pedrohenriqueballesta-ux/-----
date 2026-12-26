import { destinoDepoisDeEntrar, estaAutenticado } from './site.mjs';

const principal = document.getElementById('conteudo');
const caminho = location.pathname;
const abas = new Map([
  ['/minha-conta', { titulo: 'Minha conta', rotulo: 'Visão geral' }],
  ['/minha-conta/seguranca', { titulo: 'Segurança', rotulo: 'Segurança' }],
  ['/minha-conta/email', { titulo: 'Verificação de e-mail', rotulo: 'E-mail' }],
  ['/minha-conta/sessoes', { titulo: 'Sessões e acessos', rotulo: 'Sessões' }]
]);
const mensagens = {
  usuarioInvalido: 'Use de 3 a 24 letras minúsculas, números ou _.',
  senhaInvalida: 'A senha precisa ter de 10 a 128 caracteres.',
  usuarioEmUso: 'Este nome de usuário não está disponível.',
  credenciaisInvalidas: 'Usuário ou senha incorretos.',
  mfaCodigoInvalido: 'Informe um código novo do aplicativo autenticador.',
  mfaNaoConfigurado: 'A conta administrativa precisa ser cadastrada no autenticador.',
  recuperacaoInvalida: 'Não foi possível recuperar a conta com esses dados.',
  sessaoExpirada: 'Entre novamente para continuar.',
  sessaoInvalida: 'A sessão já foi encerrada ou não está disponível.',
  senhaAtualInvalida: 'A senha atual está incorreta ou foi alterada.',
  nomePersonagemInvalido: 'Use de 3 a 18 caracteres válidos para o nome.',
  nomePersonagemEmUso: 'Já existe um personagem com esse nome.',
  limitePersonagens: 'Sua conta atingiu o limite de personagens.',
  vocacaoInvalida: 'Escolha uma das vocações disponíveis.',
  limiteTentativas: 'Muitas tentativas. Aguarde antes de tentar novamente.',
  emailInvalido: 'Informe um endereço de e-mail válido.',
  emailIndisponivel: 'Não foi possível enviar ou confirmar o e-mail.',
  emailAguarde: 'Aguarde um minuto antes de solicitar outro código.',
  codigoEmailInvalido: 'O código é inválido, expirou ou já foi usado.',
  personagemInvalido: 'O personagem não está disponível para esta conta.',
  bloqueioBazaar: 'O personagem está bloqueado por um anúncio no Bazaar.',
  conexao: 'O serviço de contas está temporariamente indisponível.',
  senhasDiferentes: 'As senhas precisam ser iguais.'
};
const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const numero = new Intl.NumberFormat('pt-BR');
const dataDe = v => v ? data.format(v) : '—';
const origemDe = v => v === 'site' ? 'Portal' : 'Jogo';

function elemento(tag, texto, classe) {
  const node = document.createElement(tag);
  if (texto != null) node.textContent = texto;
  if (classe) node.className = classe;
  return node;
}

function link(texto, href, classe = 'text-link') {
  const a = elemento('a', texto, classe);
  a.href = href;
  return a;
}

function bloco(titulo, ...filhos) {
  const section = elemento('section', null, 'account-card');
  section.append(elemento('h2', titulo), ...filhos);
  return section;
}

async function api(rota, valores) {
  const response = await fetch('/api/conta/' + rota, valores === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(valores)
  });
  if (response.status === 401 && rota !== 'login' && caminho.startsWith('/minha-conta')) {
    location.replace('/entrar');
  }
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error ?? 'conexao');
  return response.json();
}

function campo(rotulo, nome, opcoes = {}) {
  const label = elemento('label', rotulo, 'account-field');
  const input = elemento('input');
  Object.assign(input, { name: nome, required: true, ...opcoes });
  label.append(input);
  return label;
}

const usuario = () => campo('Usuário', 'usuario', { autoComplete: 'username', minLength: 3, maxLength: 24 });
const senha = (rotulo, nome, nova = false) => campo(rotulo, nome, {
  type: 'password', autoComplete: nova ? 'new-password' : 'current-password', minLength: nova ? 10 : 1, maxLength: 128
});

function formulario(campos, acao, enviar) {
  const form = elemento('form', null, 'account-form');
  const button = elemento('button', acao, 'button gold');
  button.type = 'submit';
  const feedback = elemento('p', '', 'account-feedback');
  feedback.setAttribute('role', 'alert');
  form.append(...campos, button, feedback);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    const valores = Object.fromEntries(new FormData(form));
    button.disabled = true;
    feedback.textContent = '';
    try {
      if (valores.confirmacao !== undefined && valores.senha !== valores.confirmacao) throw new Error('senhasDiferentes');
      delete valores.confirmacao;
      await enviar(valores);
    } catch (error) {
      feedback.textContent = mensagens[error.message] ?? 'Não foi possível concluir. Tente novamente.';
    } finally { button.disabled = false; }
  });
  return form;
}

function pagina(titulo, contexto, conteudo, classe = '') {
  document.title = titulo + ' — DBZ Evolution';
  const heading = elemento('h1', titulo);
  heading.tabIndex = -1;
  const header = elemento('div', null, 'account-title');
  header.append(elemento('p', contexto, 'eyebrow'), heading);
  const layout = elemento('div', null, classe);
  layout.append(header, conteudo);
  principal.replaceChildren(layout);
  principal.setAttribute('aria-busy', 'false');
  return heading;
}

function mostrarChave(chave, recuperada) {
  const codigo = campo('Chave de recuperação', 'chave', { value: chave, readOnly: true });
  const continuar = link(recuperada ? 'Voltar ao login' : 'Abrir Minha Conta', recuperada ? '/entrar' : '/minha-conta', 'button gold');
  const panel = bloco('Chave de recuperação', elemento('p', 'Guarde esta chave em local seguro. Ela só é exibida agora e permite redefinir sua senha.'), codigo, continuar);
  pagina(recuperada ? 'Senha redefinida' : 'Conta criada', 'Segurança', panel, 'account-auth').focus();
}

function acesso() {
  const cadastro = caminho === '/criar-conta', recuperar = caminho === '/recuperar';
  const rota = cadastro ? 'cadastro' : recuperar ? 'recuperar' : 'login';
  const titulo = cadastro ? 'Criar conta' : recuperar ? 'Recuperar senha' : 'Entrar';
  const campos = [usuario()];
  if (recuperar) campos.push(campo('Chave de recuperação', 'chave', { autoComplete: 'off', maxLength: 128 }));
  campos.push(senha(recuperar ? 'Nova senha' : 'Senha', 'senha', cadastro || recuperar));
  if(!cadastro&&!recuperar)campos.push(campo('Código do autenticador para administradores','otp',{
    required:false,autoComplete:'one-time-code',inputMode:'numeric',pattern:'[0-9]{6}',maxLength:6
  }));
  if (cadastro || recuperar) campos.push(senha('Confirmar senha', 'confirmacao', true));
  const form = formulario(campos, recuperar ? 'Redefinir senha' : titulo, async valores => {
    const r = await api(rota, valores);
    if (r.chaveRecuperacao) mostrarChave(r.chaveRecuperacao, recuperar);
    else location.replace(destinoDepoisDeEntrar());
  });
  const panel = elemento('section', null, 'account-card');
  if (recuperar) panel.append(elemento('p', 'Use a chave que recebeu ao criar ou recuperar a conta.'));
  panel.append(form);
  const atalhos = elemento('div', null, 'account-actions');
  if (cadastro || recuperar) atalhos.append(link('Já tenho conta', '/entrar'));
  else atalhos.append(link('Criar conta', '/criar-conta'), link('Esqueci minha senha', '/recuperar'));
  panel.append(atalhos);
  pagina(titulo, 'Conta DBZ Evolution', panel, 'account-auth');
}

function lista(itens, vazio, render) {
  if (!itens.length) return elemento('p', vazio);
  const ul = elemento('ul', null, 'account-list');
  ul.append(...itens.map(item => {
    const li = elemento('li');
    li.append(...render(item));
    return li;
  }));
  return ul;
}

function historico(t, moeda) {
  const delta = Number.isFinite(t.moedasDelta) ? ` · ${t.moedasDelta > 0 ? '+' : ''}${numero.format(t.moedasDelta)} moedas` : '';
  return [
    elemento('strong', t.nome ?? 'Movimentação'),
    elemento('span', dataDe(t.quando) + (t.personagem ? ' · ' + t.personagem : '') + (moeda ? delta : '') + (t.simulada ? ' · simulação' : ''))
  ];
}

function painel(d) {
  const cards = elemento('div', null, 'account-grid');
  const perfil = elemento('div', null, 'account-stack');
  const financeiro = elemento('div', null, 'account-stack');
  const informacoes = bloco('Informações da conta', elemento('p', d.usuario), elemento('p', 'Criada em ' + dataDe(d.criadoEm)), elemento('p', 'E-mail verificado · ' + (d.email ?? 'Nenhum')));
  const atalhos = elemento('div', null, 'account-actions');
  for (const [rotulo,href] of [['Meus pedidos','/minha-conta/pedidos'],['Notificações','/notificacoes'],['Tickets','/suporte']]) {
    const a=elemento('a',rotulo,'text-link');a.href=href;atalhos.append(a);
  }
  informacoes.append(atalhos);
  if (d.podeAdministrar) {
    const gestao = elemento('a', 'Administrar mercado e guildas', 'text-link');
    gestao.href = '/operacoes/admin';
    informacoes.append(gestao);
  }
  if (d.papeisPortal?.length) {
    const central = elemento('a', 'Painel administrativo', 'text-link');
    central.href = '/admin';
    atalhos.append(central);
  }
  const vip = d.carteira.vipAtivo ? 'VIP ativo até ' + dataDe(d.carteira.vipAte)
    : d.carteira.vipAte ? 'VIP expirado em ' + dataDe(d.carteira.vipAte) : 'VIP inativo';
  const personagens = bloco(`Personagens · ${d.personagens.length}/${d.maxPersonagens}`,
    lista(d.personagens, 'Você ainda não criou um personagem.', p => {
      const opcoes = elemento('details');
      opcoes.append(elemento('summary', 'Privacidade do perfil'),
        formulario([
          campo('Perfil público e presença nos rankings', 'perfil', { type: 'checkbox', required: false, checked: p.privacidade.perfil }),
          campo('Mostrar quando estou online', 'online', { type: 'checkbox', required: false, checked: p.privacidade.online }),
          campo('Exibir meus equipamentos', 'equipamentos', { type: 'checkbox', required: false, checked: p.privacidade.equipamentos }),
          campo('Exibir toda a coleção de medalhas', 'medalhas', { type: 'checkbox', required: false, checked: p.privacidade.medalhas })
        ], 'Salvar privacidade', async d => {
          await api('privacidade', { id: p.id, perfil: Boolean(d.perfil), online: Boolean(d.online), equipamentos: Boolean(d.equipamentos), medalhas: Boolean(d.medalhas) });
          await carregar('Privacidade atualizada.');
        }));
      return [
        elemento('strong', p.nome), elemento('span', p.vocacao + ' · Nível ' + p.nivel),
        elemento('span', p.formas.length ? 'Transformações · ' + p.formas.join(', ') : 'Nenhuma transformação desbloqueada.'),
        p.anunciado ? link('Anúncio em andamento', '/bazaar/meus-anuncios') : opcoes,
        ...(p.anunciado ? [] : [link('Anunciar no Bazaar', '/bazaar/anunciar?personagem=' + encodeURIComponent(p.id))])
      ];
    }));
  if (d.personagens.length < d.maxPersonagens) {
    const label = elemento('label', 'Vocação', 'account-field');
    const select = elemento('select');
    select.name = 'vocacao';
    for (const v of d.vocacoes) {
      const option = elemento('option', v.nome);
      option.value = v.id;
      select.append(option);
    }
    label.append(select);
    personagens.append(formulario([campo('Nome do personagem', 'nome', { minLength: 3, maxLength: 18 }), label], 'Criar personagem', async d => {
      await api('criar-personagem', d);
      await carregar('Personagem criado.');
    }));
  }
  perfil.append(informacoes, personagens);
  financeiro.append(
    bloco('Carteira premium', elemento('strong', numero.format(d.carteira.saldo) + ' moedas', 'account-value'), elemento('p', vip)),
    bloco('Histórico de compras', lista(d.transacoes.filter(t => t.compra), 'Nenhuma compra registrada.', t => historico(t, false))),
    bloco('Movimentações premium', lista(d.transacoes, 'Nenhuma movimentação registrada.', t => historico(t, true)))
  );
  cards.append(perfil, financeiro);
  return cards;
}

function configuracoes(d) {
  const cards = elemento('div', null, 'account-grid');
  if (caminho === '/minha-conta/email') {
    const email = bloco('Endereço da conta', elemento('p', d.email ? 'Verificado · ' + d.email : 'Nenhum e-mail verificado.'));
    if (d.podeEnviarEmail) {
      email.append(formulario([campo('Endereço de e-mail', 'email', { type: 'email', autoComplete: 'email', maxLength: 254 }), senha('Senha atual', 'atual')],
        'Enviar código', async dados => { await api('solicitar-email', dados); await carregar('Código de verificação enviado.'); }));
    } else email.append(elemento('p', 'O envio de códigos ainda não está configurado neste servidor.'));
    cards.append(email);
    if (d.emailPendente) cards.append(bloco('Confirme o endereço', elemento('p', d.emailPendente),
      formulario([campo('Código recebido', 'codigo', { minLength: 22, maxLength: 22, autoComplete: 'one-time-code' })],
        'Verificar e-mail', async dados => { await api('verificar-email', dados); await carregar('E-mail verificado.'); })));
    return cards;
  }
  if (caminho === '/minha-conta/seguranca') {
    cards.append(bloco('Alterar senha', elemento('p', 'A nova senha encerra as outras sessões da conta.'),
      formulario([senha('Senha atual', 'atual'), senha('Nova senha', 'senha', true), senha('Confirmar nova senha', 'confirmacao', true)],
        'Salvar senha', async dados => { await api('trocar-senha', dados); await carregar('Senha atualizada.'); })),
    bloco('Recuperação de senha', elemento('p', 'Se esquecer a senha, use a chave de recuperação recebida ao criar ou recuperar a conta. Guarde essa chave em local seguro.')));
    return cards;
  }
  const sessoes = bloco('Sessões ativas', lista(d.sessoes, 'Nenhuma sessão ativa.', s => {
    const detalhes = [
      elemento('strong', origemDe(s.origem) + (s.atual ? ' · sessão atual' : '')),
      elemento('span', 'Início ' + dataDe(s.criadaEm) + ' · Expira ' + dataDe(s.expira))
    ];
    if (!s.atual) detalhes.push(formulario([], 'Encerrar sessão', async () => {
      await api('encerrar-sessao', { referencia: s.referencia });
      await carregar('Sessão encerrada.');
    }));
    return detalhes;
  }));
  cards.append(sessoes, bloco('Histórico de acessos',
    lista(d.acessos, 'Nenhum acesso registrado no histórico.', a => [elemento('strong', origemDe(a.origem)), elemento('span', dataDe(a.criadaEm))])));
  return cards;
}

async function carregar(aviso) {
  const d = await api('conta');
  const layout = elemento('div');
  const menu = elemento('div', null, 'account-toolbar');
  const nav = elemento('nav', null, 'account-actions');
  nav.setAttribute('aria-label', 'Menu da conta');
  for (const [href, aba] of abas) nav.append(link(aba.rotulo, href));
  nav.append(link('Minhas negociações', '/bazaar/meus-anuncios'));
  nav.append(link('Mercado de itens', '/mercado/minhas'),link('Gerenciar guilda','/guildas/gerenciar'));
  nav.querySelector(`a[href="${caminho}"]`)?.setAttribute('aria-current', 'page');
  menu.append(nav, formulario([], 'Sair', async () => { await api('sair', {}); location.replace('/entrar'); }));
  layout.append(menu);
  if (aviso) {
    const status = elemento('p', aviso, 'account-status');
    status.setAttribute('role', 'status');
    layout.append(status);
  }
  const geral = caminho === '/minha-conta';
  layout.append(geral ? painel(d) : configuracoes(d));
  const titulo = pagina(abas.get(caminho).titulo, geral ? 'DBZ Evolution' : 'Minha conta', layout);
  if (aviso) titulo.focus();
}

if (caminho.startsWith('/minha-conta')) {
  carregar().catch(error => {
    if (error.message === 'sessaoExpirada') return;
    pagina('Minha conta', 'DBZ Evolution', bloco('Serviço de contas', elemento('p', mensagens[error.message] ?? mensagens.conexao), link('Tentar novamente', caminho)), 'account-auth');
  });
} else if (caminho === '/entrar') {
  estaAutenticado().catch(() => false).then(autenticado => {
    if (autenticado) location.replace(destinoDepoisDeEntrar());
    else acesso();
  });
} else acesso();
