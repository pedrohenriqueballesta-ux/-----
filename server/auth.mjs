import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {VOCACOES} from '../public/shared/sistemas/vocacoes.mjs';
import {promisify} from 'node:util';
import {DURACAO_MFA} from './mfa-admin.mjs';
const derivar=promisify(scrypt),HASH={N:131072,r:8,p:1,maxmem:256*1024*1024};
export const AUTH_CONFIG=Object.freeze({maxPersonagens:4,sessaoMs:7*86400000,maxTentativas:12,janelaMs:10*60000});
export const digest=v=>createHash('sha256').update(String(v)).digest('hex');
const seguro=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export class FalhaAuth extends Error{constructor(code,status=400){super(code);this.code=code;this.status=status;}}
const falhar=(c,s)=>{throw new FalhaAuth(c,s);};
export function usuarioValido(v){const u=typeof v==='string'?v.normalize('NFKC').trim().toLowerCase():'';if(!/^[a-z0-9_]{3,24}$/.test(u))falhar('usuarioInvalido');return u;}
const senhaValida=v=>{if(typeof v!=='string'||v.length<10||v.length>128||Buffer.byteLength(v)>256)falhar('senhaInvalida');return v;};
const idiomas=['pt-BR','en','es'];
let trabalhos=0;const fila=[];
async function hash(v,salt){if(trabalhos>=2&&fila.length>=16)falhar('limiteTentativas',429);if(trabalhos>=2)await new Promise(ok=>fila.push(ok));else trabalhos++;try{return(await derivar(v,salt,64,HASH)).toString('hex');}finally{const proximo=fila.shift();if(proximo)proximo();else trabalhos--;}}
export class Autenticacao{
 constructor({agora=()=>Date.now(),maxPersonagens=AUTH_CONFIG.maxPersonagens}={}){this.agora=agora;this.maxPersonagens=maxPersonagens;this.contas=new Map();this.sessoes=new Map();this.tentativas=new Map();}
 limitar(ip,operacao,usuario='',{janelaMs=AUTH_CONFIG.janelaMs,maxTentativas=AUTH_CONFIG.maxTentativas}={}){
  const now=this.agora();for(const k of ['ip:'+ip+':'+operacao,...(usuario?['usuario:'+usuario+':'+operacao]:[])]){const r=this.tentativas.get(k);if(r&&now-r.inicio<janelaMs){if(r.n>=maxTentativas)falhar('limiteTentativas',429);r.n++;}else this.tentativas.set(k,{inicio:now,n:1});}
  if(this.tentativas.size>5000)for(const[k,v]of this.tentativas)if(now-v.inicio>=AUTH_CONFIG.janelaMs)this.tentativas.delete(k);
 }
 buscarUsuario(u){return[...this.contas.values()].find(a=>a.usuario===u);}
 sessao(token){if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return null;const id=digest(token),s=this.sessoes.get(id),a=s&&this.contas.get(s.contaId);if(!s||s.expira<=this.agora()||!a){this.sessoes.delete(id);return null;}if(!this.segundoFatorValido(a,s))return null;return{id,...s,conta:a,registro:s};}
 segundoFatorValido(a,s){return !this.exigirMfa?.(a)||Number.isSafeInteger(s.mfaAte)&&s.mfaAte>this.agora();}
 novaSessao(a, origem = 'jogo', registrarAcesso = true, mfaAte = null) {
  const token = randomBytes(32).toString('hex');
  const criadaEm = this.agora();
  for (const [id, s] of this.sessoes) if (s.expira <= criadaEm) this.sessoes.delete(id);
  this.sessoes.set(digest(token), {
   contaId: a.id, referencia: randomUUID(), criadaEm, origem,
   expira: mfaAte??criadaEm + AUTH_CONFIG.sessaoMs, mfaAte, selecionado: null, ativo: null
  });
  if (registrarAcesso) a.acessos = [...(Array.isArray(a.acessos) ? a.acessos : []), { criadaEm, origem }].slice(-30);
  const anteriores = this.sessoesDaConta(a);
  for (const [id] of anteriores.slice(0, Math.max(0, anteriores.length - 8))) this.sessoes.delete(id);
  return token;
 }
 sessoesDaConta(a) {
  return [...this.sessoes].filter(([, s]) => s.contaId === a.id && s.expira > this.agora());
 }
 async registrar(d,ip,origem='jogo'){this.limitar(ip,'cadastro');const usuario=usuarioValido(d.usuario),senha=senhaValida(d.senha);if(this.buscarUsuario(usuario))falhar('usuarioEmUso',409);const salt=randomBytes(16).toString('hex'),senhaHash=await hash(senha,salt);if(this.buscarUsuario(usuario))falhar('usuarioEmUso',409);const chave=randomBytes(24).toString('base64url'),a={id:randomUUID(),usuario,salt,senhaHash,recuperacaoHash:digest(chave),idioma:idiomas.includes(d.idioma)?d.idioma:'pt-BR',audio:null,criadoEm:this.agora(),tutorialCompleted:false,tutorialCompletedAt:null,tutorialStep:0,personagens:[]};this.contas.set(a.id,a);return{conta:a,token:this.novaSessao(a,origem),chaveRecuperacao:chave};}
 async login(d,ip,origem='jogo'){
  this.limitar(ip,'login',String(d.usuario||'').toLowerCase().slice(0,24));
  let usuario;try{usuario=usuarioValido(d.usuario);}catch{usuario='';}
  const a=this.buscarUsuario(usuario),senha=typeof d.senha==='string'&&Buffer.byteLength(d.senha)<=256?d.senha:'';
  const candidato=await hash(senha,a?.salt||'83d05ac470ce92333c0fd4c521df43f6');
  if(!a||!seguro(candidato,a.senhaHash))falhar('credenciaisInvalidas',401);
  let mfaAte=null;
  if(this.exigirMfa?.(a)){
   const agora=this.agora(), r=this.verificarMfa?.(a,d.otp,agora);
   if(!r?.configurado)falhar('mfaNaoConfigurado',403);
   if(r.passo===null)falhar('mfaCodigoInvalido',401);
   a.ultimoPassoMfa=r.passo;
   mfaAte=agora+DURACAO_MFA;
  }
  return{conta:a,token:this.novaSessao(a,origem,true,mfaAte)};
 }
 validarSessao(acesso) {
  if (this.sessoes.get(acesso.id) !== acesso.registro || acesso.expira <= this.agora()||!this.segundoFatorValido(acesso.conta,acesso.registro)) falhar('sessaoExpirada', 401);
 }
 async reautenticar(acesso, senha, ip) {
  const a = acesso.conta;
  this.limitar(ip, 'reautenticar', a.usuario);
  const atual = a.senhaHash;
  const candidato = await hash(typeof senha === 'string' && Buffer.byteLength(senha) <= 256 ? senha : '', a.salt);
  this.validarSessao(acesso);
  if (!seguro(candidato, atual) || !seguro(atual, a.senhaHash)) falhar('senhaAtualInvalida', 403);
  return atual;
 }
 async alterarSenha(acesso, d, ip) {
  const nova = senhaValida(d.senha);
  const anterior = await this.reautenticar(acesso, d.atual, ip);
  const salt = randomBytes(16).toString('hex');
  const senhaHash = await hash(nova, salt);
  this.validarSessao(acesso);
  if (!seguro(anterior, acesso.conta.senhaHash)) falhar('senhaAtualInvalida', 403);
  Object.assign(acesso.conta, { salt, senhaHash });
  delete acesso.conta.emailPendente;
 }
 async recuperar(d,ip){this.limitar(ip,'recuperar',String(d.usuario||'').toLowerCase().slice(0,24));const usuario=String(d.usuario||'').normalize('NFKC').trim().toLowerCase(),a=this.buscarUsuario(usuario),chave=typeof d.chave==='string'&&d.chave.length<=128?d.chave:'';if(!a||!seguro(digest(chave),a.recuperacaoHash))falhar('recuperacaoInvalida',400);const senha=senhaValida(d.senha),salt=randomBytes(16).toString('hex'),senhaHash=await hash(senha,salt);if(!seguro(digest(chave),a.recuperacaoHash))falhar('recuperacaoInvalida',400);const nova=randomBytes(24).toString('base64url');a.salt=salt;a.senhaHash=senhaHash;a.recuperacaoHash=digest(nova);delete a.emailPendente;const sessoesRevogadas=[];for(const[k,s]of this.sessoes)if(s.contaId===a.id){sessoesRevogadas.push(k);this.sessoes.delete(k);}return{conta:a,chaveRecuperacao:nova,sessoesRevogadas};}
 dono(a,id){const c=a.personagens.find(c=>c.id===id);if(!c)falhar('personagemInvalido',403);return c;}
 criarPersonagem(a,d,nomesLegados=[]){if(a.personagens.length+(this.vagasReservadas?.(a)??0)>=this.maxPersonagens)falhar('limitePersonagens');const nome=typeof d.nome==='string'?d.nome.normalize('NFKC').trim():'';if(!/^[\p{L}\p{N}][\p{L}\p{N} _-]{2,17}$/u.test(nome))falhar('nomePersonagemInvalido');const iguais=n=>String(n).toLocaleLowerCase('pt-BR')===nome.toLocaleLowerCase('pt-BR');if([...this.contas.values()].some(a=>a.personagens.some(c=>iguais(c.save.name)))||nomesLegados.some(iguais))falhar('nomePersonagemEmUso',409);const vocacao=String(d.vocacao||'goku').toLocaleLowerCase('pt-BR');const dados=Object.hasOwn(VOCACOES,vocacao)?VOCACOES[vocacao]:null;if(!dados)falhar('vocacaoInvalida');const c={id:randomUUID(),criadoEm:this.agora(),save:{name:nome,mercadoId:'c'+randomBytes(12).toString('hex'),vocacao:dados.id,character:dados.personagem,level:1}};a.personagens.push(c);return c;}
 publico(a){return{id:a.id,usuario:a.usuario,idioma:a.idioma,audio:a.audio,tutorialCompleted:a.tutorialCompleted,tutorialCompletedAt:a.tutorialCompletedAt,tutorialStep:a.tutorialStep,maxPersonagens:this.maxPersonagens,personagens:a.personagens.map(c=>({id:c.id,nome:c.save.name,nivel:c.save.level||1,vocacao:c.save.vocacao||'goku',character:c.save.character||'Goku',kills:c.save.kills||0}))};}
 // Só para teste (DBI_SKIP_LOGIN): conta "dev" com um personagem pronto, criada sob demanda. REMOVER ao desligar o atalho.
 contaDev(){let a=this.buscarUsuario('dev');const credenciais=()=>({salt:randomBytes(16).toString('hex'),senhaHash:randomBytes(64).toString('hex'),recuperacaoHash:digest(randomBytes(32).toString('hex'))});if(a&&!/^[a-f0-9]{32}$/.test(a.salt))Object.assign(a,credenciais());if(!a){a={id:randomUUID(),usuario:'dev',...credenciais(),idioma:'pt-BR',audio:null,criadoEm:this.agora(),tutorialCompleted:true,tutorialCompletedAt:this.agora(),tutorialStep:0,personagens:[]};this.contas.set(a.id,a);}if(!a.personagens.length)a.personagens.push({id:randomUUID(),criadoEm:this.agora(),save:{name:'Dev',mercadoId:'c'+randomBytes(12).toString('hex'),vocacao:'goku',character:'Goku',level:1}});return a;}
 tutorial(a,d){if(d.operacao==='rever')return{ok:true};if(d.operacao==='pular'||d.operacao==='concluir'){a.tutorialCompleted=true;a.tutorialCompletedAt??=this.agora();return{ok:true};}if(d.operacao==='etapa'&&Number.isInteger(d.etapa)&&d.etapa>=0&&d.etapa<12){if(!a.tutorialCompleted)a.tutorialStep=d.etapa;return{ok:true};}falhar('tutorialInvalido');}
 exportar(){return{versao:1,contas:structuredClone([...this.contas.values()]),sessoes:[...this.sessoes].filter(([,s])=>s.expira>this.agora()).map(([id,{contaId,expira,referencia,criadaEm,origem}])=>[id,{contaId,expira,referencia,criadaEm,origem}])};}
 restaurar(v){this.contas.clear();this.sessoes.clear();for(const a of Array.isArray(v?.contas)?v.contas:[]){if(!a||typeof a.id!=='string'||typeof a.usuario!=='string'||!/^[a-f0-9]{128}$/.test(a.senhaHash)||!/^[a-f0-9]{32}$/.test(a.salt)||!/^[a-f0-9]{64}$/.test(a.recuperacaoHash))continue;a.personagens=(Array.isArray(a.personagens)?a.personagens:[]).filter(c=>c&&typeof c.id==='string'&&c.save&&typeof c.save.name==='string');a.tutorialCompleted=a.tutorialCompleted===true;a.tutorialCompletedAt=Number.isFinite(a.tutorialCompletedAt)?a.tutorialCompletedAt:null;a.tutorialStep=Number.isInteger(a.tutorialStep)?Math.max(0,Math.min(11,a.tutorialStep)):0;a.idioma=idiomas.includes(a.idioma)?a.idioma:'pt-BR';this.contas.set(a.id,a);}for(const par of Array.isArray(v?.sessoes)?v.sessoes:[]){if(!Array.isArray(par)||!/^[a-f0-9]{64}$/.test(par[0])||!this.contas.has(par[1]?.contaId)||!(par[1].expira>this.agora()))continue;const {contaId,expira,referencia,criadaEm,origem}=par[1];this.sessoes.set(par[0],{contaId,expira,referencia:referencia||randomUUID(),criadaEm:criadaEm??expira-AUTH_CONFIG.sessaoMs,origem:origem==='site'?'site':'jogo',selecionado:null,ativo:null});}}
}
