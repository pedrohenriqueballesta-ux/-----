import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';
import { criarTransporte } from '../server/operacao.mjs';

const arquivo = path => new URL(path, import.meta.url);
const rotas = new Map([
  ['/', [arquivo('./index.html'), 'text/html; charset=utf-8']],
  ['/site.css', [arquivo('./site.css'), 'text/css; charset=utf-8']],
  ['/site.mjs', [arquivo('./site.mjs'), 'text/javascript; charset=utf-8']],
  ['/explorar.mjs', [arquivo('./explorar.mjs'), 'text/javascript; charset=utf-8']],
  ['/demonstracoes.mjs', [arquivo('./demonstracoes.mjs'), 'text/javascript; charset=utf-8']],
  ['/conta.mjs', [arquivo('./conta.mjs'), 'text/javascript; charset=utf-8']],
  ['/comunidade.mjs', [arquivo('./comunidade.mjs'), 'text/javascript; charset=utf-8']],
  ['/ficha-personagem.mjs', [arquivo('./ficha-personagem.mjs'), 'text/javascript; charset=utf-8']],
  ['/bazaar.mjs', [arquivo('./bazaar.mjs'), 'text/javascript; charset=utf-8']],
  ['/operacoes.mjs', [arquivo('./operacoes.mjs'), 'text/javascript; charset=utf-8']],
  ['/central.mjs', [arquivo('./central.mjs'), 'text/javascript; charset=utf-8']],
  ['/media/logo.webp', [arquivo('./media/logo.webp'), 'image/webp']],
  ['/media/capa.webp', [arquivo('./media/capa.webp'), 'image/webp']],
  ['/media/gameplay.webp', [arquivo('./media/gameplay.webp'), 'image/webp']],
  ...['terra-montanhas','terra-deserto','terra-neve','inicial','dificil','norte','vegeta-planicies','vegeta-lava','vegeta-cratera']
    .map(id=>['/media/hunts/'+id+'.webp',[arquivo('./media/hunts/'+id+'.webp'),'image/webp']]),
  ...['goku','vegeta','boo','piccolo']
    .map(id=>['/media/vocacoes/'+id+'.webp',[arquivo('./media/vocacoes/'+id+'.webp'),'image/webp']]),
  ...['terra', 'namek', 'vegeta'].map(id => [
    `/media/${id}.webp`, [arquivo(`../public/assets/worlds/${id}.webp`), 'image/webp']
  ])
]);
const paginasConta = new Set([
  '/entrar', '/criar-conta', '/recuperar',
  '/minha-conta', '/minha-conta/seguranca', '/minha-conta/email', '/minha-conta/sessoes'
]);
const paginasPublicas = new Set(['/rankings', '/personagens', '/personagem', '/online']);
const consultasPublicas = new Set(['ranking', 'personagens', 'personagem', 'online']);
const paginasBazaar = new Set(['/bazaar', '/bazaar/proximos', '/bazaar/historico', '/bazaar/anuncio',
  '/bazaar/meus-anuncios', '/bazaar/meus-lances', '/bazaar/minhas-compras', '/bazaar/anunciar', '/bazaar/notificacoes', '/bazaar/admin']);
const comandosBazaar = new Set(['publicar', 'comprar', 'lance', 'cancelar', 'configurar', 'moderar']);
const paginasOperacoes = new Set(['/mercado','/mercado/item','/mercado/minhas','/guildas','/guildas/perfil','/guildas/recrutamento','/guildas/gerenciar','/operacoes/admin']);
const paginasCentral = new Set(['/store','/minha-conta/pedidos','/checkout-teste','/forum','/noticias','/eventos','/criadores','/suporte','/notificacoes','/admin']);
const comandos = new Set(['login', 'cadastro', 'recuperar', 'criar-personagem', 'sair', 'trocar-senha', 'solicitar-email', 'verificar-email', 'encerrar-sessao', 'privacidade']);
const cookiePortal = 'dbi_portal_session';
const pastaPublica = fileURLToPath(arquivo('../public'));
const tiposPublicos = {
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg'
};

function recursoDoJogo(path) {
  if (!/^\/(assets|art|shared|render)\//.test(path)) return null;
  let nome;
  try { nome = decodeURIComponent(path); } catch { return null; }
  if (nome.includes('\0') || nome.includes('\\') || nome.includes(':') || nome.split('/').some(p => p === '..' || p === '.')) return null;
  const destino = resolve(pastaPublica, '.' + nome), tipo = tiposPublicos[extname(destino)];
  return tipo && destino.startsWith(pastaPublica + sep) ? [destino, tipo] : null;
}

function destinoDoJogo(valor) {
  const url = new URL(valor);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('DBZ_PLAY_URL deve ser um endereço HTTP(S) sem credenciais.');
  }
  return url.href;
}

async function lerCorpo(req,limite=8192) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) return { erro: 415 };
  const partes = [];
  let bytes = 0;
  for await (const parte of req.iterator({ destroyOnReturn: false })) {
    bytes += parte.length;
    if (bytes > limite) { req.resume(); return { erro: 413 }; }
    partes.push(parte);
  }
  return { corpo: Buffer.concat(partes) };
}

export function criarServidorSite({ jogo = 'http://localhost:3000/', backend = jogo, origem, cookieJogo = 'dbi_session', segredoProxy = '' } = {}) {
  if (!['dbi_session','dbi_staging_session'].includes(cookieJogo)) throw Error('Cookie do jogo inválido.');
  const playUrl = destinoDoJogo(jogo);
  const api = new URL(destinoDoJogo(backend));
  const origemPublica = origem ? new URL(destinoDoJogo(origem)).origin : null;
  const transporte=criarTransporte({segredo:segredoProxy});
  return createServer(async (req, res) => {
    const headers = {
      'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    };
    const responder = (status, tipo, body, extra = {}) => {
      res.writeHead(status, {
        ...headers, 'Content-Type': tipo, 'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'no-cache', ...extra
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    };

    const [path, query = ''] = req.url.split('?', 2);
    const encaminhar=segredoProxy?{'X-DBZ-Proxy':segredoProxy,'X-DBZ-Client-IP':transporte.ip(req),
      'X-Forwarded-Proto':transporte.https(req)?'https':'http'}:{};
    if(path==='/healthz')return responder(200,'application/json','{"ok":true}',{'Cache-Control':'no-store'});
    if(path==='/api/status'&&req.method==='GET'){
      try{
        const sinal=await fetch(new URL('/api/health',api),{redirect:'error',signal:AbortSignal.timeout(3000)});
        if(!sinal.ok)throw Error('Status indisponível.');
        return responder(200,'application/json',await sinal.text(),{'Cache-Control':'no-store'});
      }catch{return responder(200,'application/json','{"ok":false,"pronto":false}',{'Cache-Control':'no-store'});}
    }
    if (path.startsWith('/api/comunidade/')) {
      const tipo = 'application/json; charset=utf-8';
      const priv = { 'Cache-Control': 'no-store' };
      const rota = path.slice('/api/comunidade/'.length);
      if (!consultasPublicas.has(rota)) return responder(404, tipo, '{"error":"rotaInvalida"}', priv);
      if (req.method !== 'GET') return responder(405, tipo, '{"error":"metodoInvalido"}', { ...priv, Allow: 'GET' });
      if (query.length > 512) return responder(400, tipo, '{"error":"filtroInvalido"}', priv);
      try {
        const destino = new URL('/api/portal/publico/' + rota, api);
        destino.search = query;
        const remoto = await fetch(destino, { redirect: 'error', signal: AbortSignal.timeout(4000) });
        if (!remoto.headers.get('content-type')?.startsWith('application/json') || remoto.status >= 500) throw new Error('Servidor indisponível');
        return responder(remoto.status, tipo, await remoto.text(), priv);
      } catch { return responder(502, tipo, '{"error":"conexao"}', priv); }
    }
    const ehBazaar = path === '/api/bazaar' || path.startsWith('/api/bazaar/');
    const ehOperacoes = /^\/api\/operacoes\/(mercado|guildas|gestao)(?:\/(privado|acao))?$/.exec(path);
    const ehCentral = /^\/api\/central\/(store|pedidos|forum|noticias|eventos|criadores|suporte|notificacoes|admin)(?:\/(privado|acao|anexo))?$/.exec(path);
    const webhook = path==='/api/pagamentos/mercadopago';
    if(webhook){
      if(req.method!=='POST')return responder(405,'application/json','{"error":"metodoInvalido"}');
      try{
        const {corpo,erro}=await lerCorpo(req);
        if(erro)return responder(erro,'application/json','{"error":"requisicaoInvalida"}');
        const url=new URL(path,api);url.search=query;
        const upstream=await fetch(url,{method:'POST',body:corpo,redirect:'error',signal:AbortSignal.timeout(12_000),
          headers:{...encaminhar,'Content-Type':'application/json','x-signature':req.headers['x-signature']??'','x-request-id':req.headers['x-request-id']??''}});
        return responder(upstream.status,'application/json',await upstream.text(),{'Cache-Control':'no-store'});
      }catch{return responder(502,'application/json','{"error":"conexao"}',{'Cache-Control':'no-store'});}
    }
    if (path.startsWith('/api/conta/') || ehBazaar || ehOperacoes || ehCentral) {
      const tipo = 'application/json; charset=utf-8';
      const privado = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
      const falha = (status, error, extra) => responder(status, tipo, JSON.stringify({ error }), { ...privado, ...extra });
      const operacao = ehBazaar ? path.slice('/api/bazaar'.length + 1) : path.slice('/api/conta/'.length);
      const consultaConta = operacao === 'conta' || operacao === 'sessao';
      if (!ehOperacoes && !ehCentral && (ehBazaar ? operacao && operacao !== 'privado' && !comandosBazaar.has(operacao) : !consultaConta && !comandos.has(operacao)))
        return falha(404, 'rotaInvalida');
      if ((ehBazaar||ehOperacoes||ehCentral) && query.length > 1024) return falha(400, 'requisicaoInvalida');
      const metodo = (ehCentral ? ehCentral[2]!=='acao' : ehOperacoes ? ehOperacoes[2]!=='acao' : ehBazaar ? !operacao || operacao === 'privado' : consultaConta) ? 'GET' : 'POST';
      if (req.method !== metodo) return falha(405, 'metodoInvalido', { Allow: metodo });
      const origemRequisicao = origemPublica ?? `http://${req.headers.host}`;
      if (metodo === 'POST' && req.headers.origin !== origemRequisicao) return falha(403, 'origemInvalida');
      try {
        const { corpo, erro } = metodo === 'POST' ? await lerCorpo(req,ehCentral?.[1]==='suporte'?740000:ehCentral?16000:8192) : {};
        if (erro) return falha(erro, 'requisicaoInvalida');
        const sessao = String(req.headers.cookie ?? '').split(';').map(v => v.trim())
          .find(v => v.startsWith(cookiePortal + '='))?.slice(cookiePortal.length + 1);
        const destino = new URL(ehCentral||ehOperacoes||ehBazaar ? path.replace(/\/$/, '') : '/api/portal/' + operacao, api);
        if (ehBazaar||ehOperacoes||ehCentral) destino.search = query;
        const upstream = await fetch(destino, {
          method: metodo, body: corpo, redirect: 'error', signal: AbortSignal.timeout(15000),
          headers: {
            ...encaminhar,
            ...(corpo && { 'Content-Type': 'application/json' }),
            ...(/^[a-f0-9]{64}$/.test(sessao ?? '') && { Cookie: cookieJogo + '=' + sessao })
          }
        });
        if(ehCentral?.[1]==='suporte'&&ehCentral[2]==='anexo'&&upstream.ok){
          const bytes=Buffer.from(await upstream.arrayBuffer());
          if(bytes.length>512*1024)return falha(502,'anexoInvalido');
          return responder(200,'application/octet-stream',bytes,{...privado,
            'Content-Disposition':upstream.headers.get('content-disposition')??'attachment'});
        }
        const texto = await upstream.text();
        if (!upstream.headers.get('content-type')?.startsWith('application/json') || upstream.status >= 500 && upstream.status !== 503) {
          return falha(502, 'conexao');
        }
        const token = upstream.headers.get('set-cookie')?.match(new RegExp('^'+cookieJogo+'=([a-f0-9]{64}|);'));
        if (token) {
          const atributos = upstream.headers.get('set-cookie').slice(token[0].length);
          privado['Set-Cookie'] = cookiePortal + '=' + token[1] + ';' + atributos +
            (origemRequisicao.startsWith('https:') && !/;\s*Secure(?:;|$)/i.test(atributos) ? '; Secure' : '');
        }
        return responder(upstream.status, tipo, texto, privado);
      } catch { return falha(502, 'conexao'); }
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      return responder(405, 'text/plain; charset=utf-8', 'Método não permitido.', { Allow: 'GET, HEAD' });
    }
    if (path === '/jogar') {
      return responder(302, 'text/plain; charset=utf-8', '', { Location: playUrl, 'Cache-Control': 'no-store' });
    }

    const rota = paginasConta.has(path) ? [arquivo('./conta.html'), 'text/html; charset=utf-8']
      : paginasCentral.has(path) ? [arquivo('./central.html'), 'text/html; charset=utf-8']
      : paginasBazaar.has(path) ? [arquivo('./bazaar.html'), 'text/html; charset=utf-8']
      : paginasOperacoes.has(path) ? [arquivo('./operacoes.html'), 'text/html; charset=utf-8']
      : paginasPublicas.has(path) ? [arquivo('./comunidade.html'), 'text/html; charset=utf-8']
      : rotas.get(path) ?? recursoDoJogo(path);
    if (!rota) return responder(404, 'text/plain; charset=utf-8', 'Página não encontrada.');
    try {
      const [arquivo, tipo] = rota;
      return responder(200, tipo, await readFile(arquivo), paginasConta.has(path) ? { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } : {});
    } catch (error) {
      if (['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) return responder(404, 'text/plain; charset=utf-8', 'Arquivo não encontrado.');
      console.error('Falha ao ler recurso do site:', error.code);
      return responder(500, 'text/plain; charset=utf-8', 'Recurso temporariamente indisponível.');
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.DBZ_SITE_PORT ?? 3100);
  const host = process.env.DBZ_SITE_HOST ?? '127.0.0.1';
  const site = criarServidorSite({ jogo: process.env.DBZ_PLAY_URL, backend: process.env.DBZ_GAME_API_URL,
    origem: process.env.DBZ_SITE_ORIGIN, cookieJogo:process.env.DBZ_GAME_SESSION_COOKIE,segredoProxy:process.env.DBI_PROXY_SECRET });
  site.listen(port, host, () => console.log(`Site oficial · http://${host}:${site.address().port}`));
}
