import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { FalhaAuth, digest } from './auth.mjs';
import { VOCACOES } from '../public/shared/sistemas/vocacoes.mjs';
import { formasDaVocacao } from '../public/shared/tecnicas/formas.mjs';
import { privacidadeDaFicha } from './comunidade-portal.mjs';

export function entregaLocalDeEmail(pasta) {
  return async mensagem => {
    const destino = resolve(pasta, 'emails-teste');
    await mkdir(destino, { recursive: true });
    const arquivo = resolve(destino, randomBytes(16).toString('hex') + '.json');
    await writeFile(arquivo, JSON.stringify(mensagem, null, 2), { flag: 'wx', mode: 0o600 });
  };
}

export function criarContaPortal({ auth, economia, exigir, salvar, congelar, personagemSalvo, nomesLegados, definirCookie, enviarEmail, registrarCadastro, invalidarComunidade, personagemBloqueado, podeAdministrar = () => false, papeisPortal = () => [] }) {
  const enviando = new Set();
  const apagarSessao = id => {
    congelar(id);
    auth.sessoes.delete(id);
  };
  const resumo = acesso => {
    const a = acesso.conta, agora = auth.agora();
    const { saldo, vipAte, transacoes } = economia.carteira(a);
    return {
      usuario: a.usuario, criadoEm: a.criadoEm ?? null, idioma: a.idioma,
      email: a.email ?? null, emailPendente: a.emailPendente?.expira > agora ? a.emailPendente.endereco : null,
      podeEnviarEmail: Boolean(enviarEmail),
      podeAdministrar: podeAdministrar(a),
      papeisPortal: papeisPortal(a),
      maxPersonagens: auth.maxPersonagens,
      vocacoes: Object.values(VOCACOES).map(({ id, nome }) => ({ id, nome })),
      personagens: a.personagens.map(c => {
        const salvo = personagemSalvo(acesso, c), nivel = salvo.level ?? 1, vocacao = salvo.vocacao ?? 'goku';
        return {
          id: c.id, nome: salvo.name, nivel, vocacao: VOCACOES[vocacao]?.nome ?? salvo.character ?? 'Goku', privacidade: privacidadeDaFicha(c),
          anunciado: personagemBloqueado(c.id),
          formas: formasDaVocacao(vocacao).filter(f => nivel >= f.nivel).map(f => f.nome)
        };
      }),
      carteira: { saldo, vipAte, vipAtivo: vipAte > agora },
      transacoes: transacoes.slice(-100).reverse().map(t => ({
        nome: t.nome, quando: t.quando, personagem: t.personagem, moedasDelta: t.moedasDelta,
        quantidade: t.quantidade ?? null, simulada: t.simulada === true,
        compra: !['recompensa-bp', 'bazaar'].includes(t.produto)
      })),
      sessoes: auth.sessoesDaConta(a).reverse().map(([id, s]) => ({
        referencia: s.referencia, criadaEm: s.criadaEm, expira: s.expira, origem: s.origem, atual: id === acesso.id
      })),
      acessos: (a.acessos ?? []).slice(-30).reverse()
    };
  };

  async function solicitarEmail(acesso, dados, ip) {
    if (!enviarEmail) throw new FalhaAuth('emailIndisponivel', 503);
    const endereco = typeof dados.email === 'string' ? dados.email.trim().toLowerCase() : '';
    if (endereco.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(endereco)) {
      throw new FalhaAuth('emailInvalido');
    }
    await auth.reautenticar(acesso, dados.atual, ip);
    const a = acesso.conta;
    if (enviando.has(a.id) || a.emailPendente?.enviadoEm > auth.agora() - 60_000) throw new FalhaAuth('emailAguarde', 429);
    const codigo = randomBytes(16).toString('base64url');
    enviando.add(a.id);
    try {
      try { await enviarEmail({ destino: endereco, assunto: 'Verifique seu e-mail no DBZ Evolution', codigo }); }
      catch { throw new FalhaAuth('emailIndisponivel', 503); }
      auth.validarSessao(acesso);
      const enviadoEm = auth.agora();
      a.emailPendente = { endereco, hash: digest(codigo), enviadoEm, expira: enviadoEm + 30 * 60_000 };
      await salvar();
    } finally { enviando.delete(a.id); }
  }

  async function executar(rota, req, d, res, ip) {
    if (rota === 'login' || rota === 'cadastro') {
      const r = rota === 'login' ? await auth.login(d, ip, 'site') : await auth.registrar(d, ip, 'site');
      await salvar();
      definirCookie(req, res, r.token);
      if (rota === 'cadastro') registrarCadastro(r.conta.id);
      return { ok: true, chaveRecuperacao: r.chaveRecuperacao };
    }
    if (rota === 'recuperar') {
      const r = await auth.recuperar(d, ip);
      for (const id of r.sessoesRevogadas) congelar(id);
      await salvar();
      definirCookie(req, res, '', true);
      return { ok: true, chaveRecuperacao: r.chaveRecuperacao };
    }

    const acesso = exigir(req), a = acesso.conta;
    if (rota === 'conta') return resumo(acesso);
    if (rota === 'solicitar-email') {
      await solicitarEmail(acesso, d, ip);
      return { ok: true };
    }
    if (rota === 'verificar-email') {
      auth.limitar(ip, rota, a.usuario);
      const p = a.emailPendente;
      if (!p || p.expira <= auth.agora() || typeof d.codigo !== 'string' || d.codigo.length !== 22 || digest(d.codigo) !== p.hash) {
        throw new FalhaAuth('codigoEmailInvalido');
      }
      if ([...auth.contas.values()].some(outra => outra !== a && outra.email === p.endereco)) throw new FalhaAuth('emailIndisponivel', 409);
      a.email = p.endereco;
      a.emailVerificadoEm = auth.agora();
      delete a.emailPendente;
    }
    if (rota === 'criar-personagem') {
      auth.criarPersonagem(a, d, nomesLegados());
      invalidarComunidade();
    }
    if (rota === 'privacidade') {
      const c = auth.dono(a, d.id);
      if (personagemBloqueado(c.id)) throw new FalhaAuth('bloqueioBazaar', 409);
      const { perfil, online, equipamentos, medalhas = privacidadeDaFicha(c).medalhas } = d;
      if (![perfil, online, equipamentos, medalhas].every(v => typeof v === 'boolean')) throw new FalhaAuth('requisicaoInvalida');
      c.privacidadePortal = { perfil, online, equipamentos, medalhas };
      invalidarComunidade();
    }
    if (rota === 'encerrar-sessao') {
      const alvo = auth.sessoesDaConta(a).find(([, s]) => s.referencia === d.referencia);
      if (!alvo || alvo[0] === acesso.id) throw new FalhaAuth('sessaoInvalida', 404);
      apagarSessao(alvo[0]);
    }
    if (rota === 'sair') {
      apagarSessao(acesso.id);
      definirCookie(req, res, '', true);
    }
    if (rota === 'trocar-senha') {
      await auth.alterarSenha(acesso, d, ip);
      for (const [id] of auth.sessoesDaConta(a)) apagarSessao(id);
      definirCookie(req, res, auth.novaSessao(a, 'site', false, acesso.mfaAte));
    }
    await salvar();
    return { ok: true };
  }
  return executar;
}
