import { ORANGE_PICCOLO } from '../shared/tecnicas/formas.mjs';
import { MYSTIC_ATTACK } from '../shared/tecnicas/mystic-attack.mjs';
import { carregarMysticAttack, desenharMysticAttack } from '../render/vfx/mystic-attack.mjs';
import { MAKANKOSAPPO } from '../shared/tecnicas/makankosappo.mjs';
import { carregarMakankosappo, desenharCargaMakankosappo, desenharMakankosappo, desenharImpactoMakankosappo } from '../render/vfx/makankosappo.mjs';
import { HELLZONE, LIGHT_GRENADE, GRANADAS_PICCOLO } from '../shared/tecnicas/granadas-piccolo.mjs';
import { REGENERACAO_NAMEKUSEIJIN } from '../shared/tecnicas/regeneracao-namekuseijin.mjs';
import { carregarGranadaPiccolo, carregarRegeneracaoPiccolo, desenharCargaGranadaPiccolo, desenharVooGranadaPiccolo, desenharImpactoGranadaPiccolo, desenharRegeneracaoPiccolo } from '../render/vfx/granadas-piccolo.mjs';
import { ALTURA_PICCOLO, maosLightGrenade, colunaGranadaPiccolo, carregarPiccolo, drawPiccolo, palmaRajadaPiccolo, dedosMakankosappo, testaMakankosappoOrange, punhoMystic, colunaMystic } from '../art/personagens/piccolo/piccolo.mjs';
import { carregarEfeitosBoo, desenharCargaBoo, desenharEfeitoBoo } from '../render/vfx/majin-boo.mjs';
import { SUPERNOVA_BOO, CLONES_BOO } from '../shared/tecnicas/majin-boo.mjs';
import { ESPECIAIS_FLORESTA } from '../shared/sistemas/chefes-floresta.mjs';
import { CHUVA_RAIOS_MORTE, SUPERNOVA_TERCEIRA, DEDO_SUPERNOVA } from '../shared/sistemas/freeza-terceira.mjs';
import { SHEET_VIEWS } from '../art/sheet-views.mjs';
import { carregarSupernovaTerceira, desenharExplosaoSupernovaTerceira, EXPLOSAO_SUPERNOVA_TERCEIRA } from '../render/vfx/supernova-terceira.mjs';
import { carregarRaioDaMorte, desenharVooRaioDaMorte, desenharImpactoRaioDaMorte, IMPACTO_RAIO_MORTE } from '../render/vfx/raio-da-morte.mjs';
import { alturaBoo, carregarBoo, drawBoo, palmaRajadaBoo, pontaAntenaChocolate } from '../art/personagens/majin-boo/boo.mjs';
import { desenharEnfraquecido } from '../render/vfx/enfraquecido.mjs';
import { carregarRaioChocolate, desenharRaioChocolate, desenharChocolateAtordoado } from '../render/vfx/chocolate-beam.mjs';
import { NOVOS_ITENS } from '../shared/sistemas/catalogo-itens.mjs';
import { personagemVisivel, poseCombate, progressoDoSoco } from '../render/pose-personagem.mjs';
import {apresentarGenkiJogador,POSE_GENKI} from '../render/vfx/genki-personagem.mjs';
import {acaoDaTecnica,barraValida,tecnicaDisponivel} from '../shared/tecnicas/barra-tecnicas.mjs';
import {instalarAtalhosInterface} from './atalhos.mjs';
import {desenharNimbus,nimbusCarregada} from '../render/vfx/nimbus.mjs';
import {geometriaNimbus} from '../shared/sistemas/montarias.mjs';
import {montarEntrada,requisitarAuth} from './entrada.mjs';
import {instalarTutorial} from './tutorial.mjs';
import {instalarTrilhaSonora} from './audio.mjs';
import {PADRAO_PREFERENCIAS} from '../shared/sistemas/preferencias.mjs';
import { OBSTACLES, MERCADORES, PLANETS, HOUSES, RAIO_PORTAL, DECORACAO, DECORACAO_ESCALA, SALA_TREINO, areaPorId, idSalaTreino, lugar, portaisNoLugar } from '../shared/index.mjs';
import { AREA_DEPOT, bloqueioDePosto, lugarNoPosto, postoDesenhadoEm, postoEm } from '../shared/mundo/depot.mjs';
import { desenharMinimapaDepot, desenharPisoDepot } from '../render/mapa/depot.mjs';
import { desenharPisoArena } from '../render/mapa/arena-duelo.mjs';
import { desenharPisoTreino, desenharBonecoTreino } from '../render/mapa/sala-treino.mjs';
import { desenharFenda, marcaInvasor } from '../render/mapa/fenda-dimensional.mjs';
import { auraLuaDeSangue, desenharClimaLuaDeSangue } from '../render/mapa/lua-de-sangue.mjs';
import { FENDA } from '../shared/sistemas/fenda-dimensional-config.mjs';
import { deslocar } from '../shared/mundo/passagem.mjs';
import { frenteDaCasa, zonaSeguraDaHunt } from '../shared/nucleo/config.mjs';
import { desenharRachaduras } from '../render/vfx/safe-zone.mjs';
import { carregarKame, carregarImpactoKame, desenharKameComProfundidade } from '../render/vfx/kamehameha.mjs';
import { KAME_CELL, efeitoCargaCell, efeitoFeixeCell, feixesCell, registrarFeixeCell } from '../render/vfx/kamehameha-cell.mjs';
import { carregarGalick, desenharGalick, desenharImpactoGalick } from '../render/vfx/galick-gun.mjs';
import { origemGalick } from '../shared/tecnicas/galick-gun.mjs';
import { colunaCargaBigBang, maoBigBang } from '../shared/tecnicas/big-bang-attack.mjs';
import { avancoOrbeBigBang, carregarBigBangAttack, desenharCargaBigBang, desenharBigBang, posicaoBigBang } from '../render/vfx/big-bang-attack.mjs';
import { carregarPurificador, desenharPurificador, posicaoPurificador } from '../render/vfx/purificador.mjs';
import { carregarBigBangKame, desenharBigBangKame, posicaoBigBangKame } from '../render/vfx/bigbang-kame.mjs';
import { carregarFinalFlash, desenharFinalFlash, desenharImpactoFinalFlash, maoVisualFinalFlash } from '../render/vfx/final-flash.mjs';
import { PREDIOS_TERRA } from '../shared/mundo/terra.mjs';
import { desenharPredioTerra, desenharNpcTerra, desenharNpcEstatico } from '../render/mapa/terra.mjs';
carregarImpactoKame();
import { KAME, origemKame, ESTAGIOS_KAME, SUPER_KAME, usaSuperKame } from '../shared/tecnicas/kamehameha.mjs';
import { carregarRaiosSsj2, desenharRaiosSsj2 } from '../render/vfx/raios-ssj2.mjs';
import { desenharRaiosTransformacao } from '../render/vfx/raios-transformacao.mjs';
import { RAIOS_POR_FORMA } from '../art/raios-transformacoes.mjs';
import { FOLHAS_GOKU_SSJ2 } from '../art/personagens/goku/goku-ssj2.mjs';
import { FOLHAS_GOKU_SSJ3 } from '../art/personagens/goku/goku-ssj3.mjs';
import { FOLHAS_GOKU_BASE } from '../art/personagens/goku/goku-base.mjs';
import { FOLHAS_VEGETA_SSJ1 } from '../art/personagens/vegeta/vegeta-folhas.mjs';
import { carregarBarreira, desenharBarreira } from '../render/vfx/barreira-ki.mjs';
import { criarTransicaoTeleport } from '../render/vfx/teleporte.mjs';
import { carregarCura, desenharCura } from '../render/vfx/cura.mjs';
import { LARGURA_INDICADOR_AGGRO, carregarIndicadorAggro, desenharIndicadorAggro } from '../render/vfx/indicador-aggro.mjs';
import { FUMACA_SOCO, carregarFumacaSoco, desenharFumacaSoco } from '../render/vfx/fumaca-soco.mjs';
import { carregarAvisoConjuracao, suportaAvisoConjuracao, centroAvisoConjuracao, desenharAvisoConjuracao } from '../render/vfx/aviso-conjuracao.mjs';
import { FORJA_VFX, carregarVfxForja, desenharVfxForja, usaVfxForja } from '../render/vfx/forja.mjs';
import { carregarProjetilMob, desenharProjetilMob, desvioTiroMob } from '../render/vfx/projetil-mob.mjs';
import { carregarGenki, desenharGenki } from '../render/vfx/genki.mjs';
import { RYUKEN } from '../shared/tecnicas/ryuken.mjs';
import { ALTURA_IMPACTO_RYUKEN, punhoRyuken, carregarRyuken, desenharAuraRyuken, desenharLancamentoRyuken, desenharVooRyuken, desenharImpactoRyuken } from '../render/vfx/ryuken.mjs';
import { LUA_DE_SANGUE } from '../shared/sistemas/lua-de-sangue.mjs';
import { art, soloDe, objetoVegeta, lavaAdormecidaCamposLava, VEGETA_OBJETOS, VEGETA_OBJETOS_ESCALA, CLEARINGS, drawGroundImage, drawMarket, drawHouse, drawHouseGround, drawTree, drawRock, drawVendor, drawDecoracao, drawSombraDecoracao, drawAlien, drawSaibaman, drawGoku, drawVegeta, drawFreeza, drawPortal, drawVoador, VOADORES, ALTURA_DE_VOO, ALTURA_GOKU, drawGuerreiro, drawVeterano, ALTURA_GUERREIRO, drawLutador, LUTADORES, drawFreezaBoss, FREEZA_ALTURA } from '../art/index.mjs';
import { $, notify, mensagemChat, mensagemChatPrivada, limparChatPrivado, mensagemSistema, atualizarHud, ligarHud, alternarCaca, alternarAutoHunt, abrirDeposito, abrirPortal, abrirLojaNpc, abrirForja, abrirRestauracao, COR_DESTINO, encaixarAutoHunt, miraTrocaAtiva, resolverMiraTroca } from './hud.mjs';
import { instalarStatusPopout } from './stats-popout.mjs';
import { FUMACA_MORTE, carregarFumacaMorte, fumacaMortePronta, desenharFumacaMorte } from '../render/vfx/fumaca-morte.mjs';
import { DURACAO_FALA_LOCAL, desenharFalaLocal } from '../render/hud/fala-local.mjs';
import { MINIMAPA, zoomMinimapa, vistaMinimapa, caixaConteudoMinimapa, pontoDoMinimapa, arrastarMinimapa } from '../render/mapa/minimapa.mjs';
import { desenharCabecaMinimapa } from '../render/mapa/minimapa-cabecas.mjs';
import { desenharContato, legendaContato } from '../render/mapa/contato-dev.mjs';
import { CAMERA, clampZoom, zoomFromWheel, cameraView, retanguloDoDesenho, worldFromPointer, advancePose, mobStrikeProgress, spriteFacing } from '../render/mapa/camera.mjs';
// Especiais dos chefes da Floresta do Sudeste: folha 'Especial' durante o golpe e cor de cada projétil.
const GOLPES_ESPECIAIS_FLORESTA = new Set(Object.values(ESPECIAIS_FLORESTA).map(e => e.golpe));
// Freeza 3ª Forma: na Chuva de Raios da Morte a pose dos dois dedos (coluna do disparo) fica firme durante toda a
// sequência de raios; depois vem a recuperação. Antes de soltar, a preparação normal.
function progressoChuvaRaios(strike, time) {
  if (strike?.kind !== CHUVA_RAIOS_MORTE.golpe || time < strike.release || time >= strike.until) return undefined;
  return time < strike.fimRajada ? 0.65 : 0.9;
}
// Supernova do Freeza 3ª Forma: coluna 1 (erguendo o braço) no comecinho, coluna 2 (dedo para cima) e coluna 3 (brilho
// maior) durante a carga, coluna 4 (arremesso) na recuperação.
function progressoSupernovaTerceira(strike, time) {
  if (strike?.kind !== SUPERNOVA_TERCEIRA.golpe || time < strike.started || time >= strike.until) return undefined;
  if (time >= strike.release) return 0.9;
  const f = (time - strike.started) / (strike.release - strike.started);
  return f < 0.15 ? 0.1 : f < 0.5 ? 0.4 : 0.6;
}
// Ponta do dedo erguido no mundo, conforme a direção em que ele está virado (a folha espelha os lados esquerdos).
function dedoSupernova(pos, facing) {
  const view = SHEET_VIEWS[spriteFacing(facing)], [dx, alto] = DEDO_SUPERNOVA[view.row];
  return { x: pos.x + (view.flip ? -dx : dx), y: pos.y - alto };
}
// A bola (arte da Supernova do Freeza BOSS) com um brilho em volta; `d` = diâmetro.
function bolaSupernovaTerceira(x, y, d, time) {
  const img = art.supernova, pulso = 1 + Math.sin(time * 18) * 0.04;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, d * 0.2, x, y, d * 0.9); g.addColorStop(0, '#ffb34766'); g.addColorStop(1, '#ff3a0000');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, d * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  if (img.complete && img.naturalWidth) ctx.drawImage(img, x - d * pulso / 2, y - d * pulso / 2, d * pulso, d * pulso);
}
// Na carga, a bola nasce na ponta do dedo e cresce para cima dele.
function cargaSupernovaTerceira(m, t, time) {
  const B = SUPERNOVA_TERCEIRA.bola, pos = renderPositions.get(m.id) || m;
  const p = Math.min(1, Math.max(0, (time - t.started) / (t.until - t.started))), e = p * p * (3 - 2 * p);
  const d = B.inicial + (B.final - B.inicial) * e, dedo = dedoSupernova(pos, m.facing);
  bolaSupernovaTerceira(dedo.x, dedo.y - d * 0.45, d, time);
}
const CORES_ESPECIAIS_FLORESTA = {
  superDodonpa: { raio: 11, nucleo: '#fff0fa', meio: '#ff3fb4', borda: '#c0008a88' },
  kikoho: { raio: 15, nucleo: '#fffbe0', meio: '#ffd43a', borda: '#e0a00088' },
  dodonpaTsuru: { raio: 8, nucleo: '#ffffff', meio: '#ffe36a', borda: '#ffb00088' }
};

// O mapa e o minimapa são do jogo, não da HUD: o mapa é obrigatório; o minimapa, se existir.
const canvas = document.getElementById('world'), ctx = canvas.getContext('2d'), mini = document.getElementById('minimap'), mctx = mini?.getContext('2d');
const keys = new Set(), renderPositions = new Map(), seenEvents = new Set(), montariaTransicoes = new Map();
// Oclusão: objeto do Vegeta (árvore/cristal/vulcão) fica translúcido quando o jogador passa ATRÁS dele.
// Guarda a opacidade atual por objeto para o fade ser suave (sem piscar). id -> alpha.
const fadeObjetos = new Map();
let entrada=null,tutorial=null;
let snapshot = null, session = '', playerId = '', eventSource = null, receivedAt = 0, width = 900, height = 600, ratio = 1;
// Transporte do jogo: WebSocket é o canal preferido (estado desce e input sobe por ele);
// o SSE (eventSource) + POST ficam como reserva se o socket não abrir.
let socketJogo = null, usandoWS = false, reconexaoTimer = null, primeiroResolve = null, primeiroReject = null, prazoConexao = null;
// Predição do próprio jogador (Fase 1): posição prevista persistente que integra o input a cada
// quadro com a MESMA regra de passo do servidor (deslocar) e reconcilia suave com o estado dele.
// Null = não estamos prevendo (parado, caça automática, clique-para-andar): aí seguimos o servidor.
let preditoSelf = null;
let camera = { x: 0, y: 0, scale: 1 }, zoom = CAMERA.zoomPadrao, pointerAim = null, touchVector = { x: 0, y: 0 }, lastUI = 0, sendingInput = false;
const falasLocais = new Map();
let recebeuCenaParaVfx = false;
let floating = [], lastFrame = performance.now(), connectionError = false, miniTick = 0;
let zoomMini = 1, vistaMini = null, destinoMini = null;
let centroMini = null, arrastoMini = null, ponteiroMini = null;
const lootIcones = new Map();
const npcIcones = new Map();
const NPC_INFO = Object.freeze({
  'Bulma': { funcao: 'Corporação Cápsula', imagem: '/assets/terra/npc/bulma.png' },
  'Dr. Brief': { funcao: 'Corporação Cápsula', imagem: '/assets/terra/npc/dr_brief.png' },
  'Chef Saikan': { funcao: 'Mercado de comida', imagem: '/assets/terra/npc/chef_saikan.png' },
  'Mestre Karin': { funcao: 'Loja do Mestre Karin', imagem: null }
});
function npcPontosTerra() {
  const pontos = [];
  for (const predio of PREDIOS_TERRA) {
    if (!predio.npc) continue;
    if (predio.estaticos?.length) for (const npc of predio.estaticos) pontos.push({ ...npc, nome: npc.nome, funcao: NPC_INFO[npc.nome]?.funcao || predio.nome });
    else if (predio.npcPos) pontos.push({ x: predio.npcPos.x, y: predio.npcPos.y, nome: predio.npc, funcao: NPC_INFO[predio.npc]?.funcao || predio.nome });
    else if (predio.porta) pontos.push({ x: predio.porta.x, y: predio.porta.y, nome: predio.npc, funcao: NPC_INFO[predio.npc]?.funcao || predio.nome });
  }
  return pontos;
}
function desenharNpcMini(npc, x, y) {
  const info = NPC_INFO[npc.nome] || {}, r = 8, imgUrl = info.imagem;
  let img = imgUrl && npcIcones.get(imgUrl);
  if (imgUrl && !img) { img = new Image(); img.src = imgUrl; npcIcones.set(imgUrl, img); }
  mctx.save(); mctx.beginPath(); mctx.arc(x, y, r, 0, Math.PI * 2); mctx.fillStyle = '#123456'; mctx.fill(); mctx.strokeStyle = '#ffd45c'; mctx.lineWidth = 2; mctx.stroke();
  if (img?.complete && img.naturalWidth) { mctx.save(); mctx.beginPath(); mctx.arc(x, y, r - 1, 0, Math.PI * 2); mctx.clip(); mctx.drawImage(img, x - r, y - r, r * 2, r * 2); mctx.restore(); }
  else { mctx.fillStyle = '#fff'; mctx.font = 'bold 8px system-ui'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle'; mctx.fillText(npc.nome[0], x, y); }
  mctx.restore();
}
function desenharBalaoNpc(ctx, npc, pos) {
  if (!pos || Math.hypot(pos.x - npc.x, pos.y - npc.y) > 260) return;
  const texto = npc.funcao || 'Interação disponível';
  ctx.save(); ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  const largura = Math.min(220, ctx.measureText(texto).width + 22), altura = 24;
  const x = npc.x, y = npc.y - (npc.altura || 70) - 18;
  ctx.fillStyle = '#07152de8'; ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x - largura / 2, y - altura, largura, altura, 6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x, y + 7); ctx.lineTo(x + 6, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(texto, x, y - 5); ctx.restore();
}
// Depot: postos com outro jogador (a mesma conta do servidor, pela posição de cada um).
function postosOcupados() {
  const ocupados = new Set();
  if (snapshot?.planet === 'terra') for (const p of snapshot.players) if (p.id !== playerId && !p.observador) { const n = postoEm(p.x, p.y); if (n !== null) ocupados.add(n); }
  return ocupados;
}
function interagirNpc() {
  if (snapshot?.self?.postoDepot != null) return abrirDeposito();
  if (!snapshot?.self || snapshot.planet !== 'terra' || snapshot.area != null) return notify('Não há NPC interativo aqui.');
  const self = renderPositions.get(playerId) || snapshot.self;
  const pontos = npcPontosTerra().map(npc => ({ npc, distancia: Math.hypot(self.x - npc.x, self.y - npc.y) }))
    .sort((a, b) => a.distancia - b.distancia);
  const primeiro = pontos[0];
  if (!primeiro) return;
  // Bulma e Dr. Brief ficam próximos: exigimos chegar mais perto para escolher
  // claramente um deles, em vez de abrir a interação do NPC errado.
  const limite = pontos[1] && pontos[1].distancia - primeiro.distancia < 120 ? 120 : 260;
  const direcao = { x: primeiro.npc.x - self.x, y: primeiro.npc.y - self.y };
  const tamanho = Math.hypot(direcao.x, direcao.y) || 1;
  const frente = self.facing || { x: 0, y: 1 };
  const olhando = (frente.x * direcao.x + frente.y * direcao.y) / tamanho;
  // At very close range the player is already beside/in front of the NPC;
  // avoid rejecting the interaction because a sprite's facing vector is one
  // frame behind the movement update. At the outer edge, still require the
  // player to be looking toward the NPC.
  if (primeiro.distancia > limite || (primeiro.distancia > 120 && olhando < 0.15)) return notify('Aproxime-se da frente do NPC para interagir.');
  if (['Mestre Karin', 'Chef Saikan'].includes(primeiro.npc.nome)) return abrirLojaNpc();
  if (primeiro.npc.nome === 'Dr. Brief') return abrirForja();
  if (primeiro.npc.nome === 'Bulma') return abrirRestauracao();
  notify(`${primeiro.npc.nome}: serviços da Corporação Cápsula em breve.`);
}
const trilhaSonora=instalarTrilhaSonora({obterEstado:()=>snapshot});
const statusPopout=instalarStatusPopout({botao:document.getElementById('statsPopoutButton'),windowRef:window,obterSnapshot:()=>snapshot,avisar:notify});
let transicaoEntrada = null, mapaEmPreparo = null;
const solosJaDesenhados = new WeakSet();

function mapaProntoParaRevelar(destino = null) {
  if (!snapshot?.self || (destino && (snapshot.planet !== destino.planet || snapshot.area !== destino.area))) return false;
  const mundo = PLANETS[snapshot.planet];
  const solo = mundo.solo ? soloDe(mundo, snapshot.area) : null;
  if (!mapaEmPreparo || mapaEmPreparo.solo !== solo || mapaEmPreparo.area !== snapshot.area || mapaEmPreparo.planeta !== mundo.id) {
    const preparo = { solo, area:snapshot.area, planeta:mundo.id, decodificado:!solo, desenhado:false };
    mapaEmPreparo = preparo;
    if (solo) solo.decode().then(() => { preparo.decodificado = true; }).catch(() => {});
  }
  return mapaEmPreparo.desenhado;
}
const transicaoTeleport = criarTransicaoTeleport({
  viajar: destino => api('action', { type: 'portal', destino }),
  pronto: id => mapaProntoParaRevelar(lugar(id === SALA_TREINO.id ? idSalaTreino(playerId) : id)),
  concluir: () => { mapaEmPreparo = null; keys.clear(); touchVector = { x: 0, y: 0 }; pointerAim = null; },
  avisar: mensagem => notify(mensagem)
});
async function api(path, data = {}) {
  const res = await fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials:'same-origin',body: JSON.stringify(data) });
  if(!res.ok){
    const erro = await res.json().catch(() => ({}));
    if (erro.error === 'permissaoNegada') throw new Error('Sua conta não tem acesso a esta ferramenta.');
    if([401,403].includes(res.status))entrada?.sessaoExpirada();
    throw new Error(entrada?.t([401,403].includes(res.status)?'sessaoExpirada':'requisicaoInvalida')||'Falha de conexão.');
  }
  const resultado = await res.json();
  if (path === 'action' && resultado.ok) tutorial?.acao(data);
  return resultado;
}
function action(data) {
  if (!session || !snapshot || transicaoTeleport.ativa) return;
  if (snapshot.observacao && data.type !== 'chat') return;
  if (data.type === 'portal') {
    keys.clear(); touchVector = { x: 0, y: 0 }; pointerAim = null;
    transicaoTeleport.iniciar(data.destino);
    sendInput();
    return;
  }
  const requisicao = api('action', data);
  if (typeof data.type === 'string' && data.type.startsWith('godmode')) {
    return requisicao.catch(e => { notify(e.message); return { ok: false, reason: e.message }; });
  }
  requisicao.then(r => {
    if (data.type === 'chat' && (r.mensagem || r.reason)) notify(r.mensagem || r.reason);
  }).catch(e => notify(e.message));
}
function connected(ok) {
  // Conectado não mostra nada (sem a pílula "Servidor conectado"); só avisa se a conexão cair.
  if (!ok) { recebeuCenaParaVfx = false; floating = floating.filter(e => e.type !== 'mobDeath' && e.type !== 'punchAir'); }
  connectionError = !ok; $('connection').textContent = ok ? '' : 'Reconectando…';
  $('connection').classList.toggle('hidden', ok);
  $('connection').classList.toggle('offline', !ok);
}
function fecharTransporte(){
  if(reconexaoTimer){clearTimeout(reconexaoTimer);reconexaoTimer=null;}
  if(socketJogo){socketJogo.onopen=socketJogo.onmessage=socketJogo.onerror=socketJogo.onclose=null;try{socketJogo.close();}catch{}socketJogo=null;}
  if(eventSource){eventSource.close();eventSource=null;}
  usandoWS=false;
}
function sairDoMundo(){fecharTransporte();session='';snapshot=null;playerId='';statusPopout.atualizar(null);keys.clear();touchVector={x:0,y:0};pointerAim=null;floating=[];recebeuCenaParaVfx=false;falasLocais.clear();limparChatPrivado();renderPositions.clear();preditoSelf=null;seenEvents.clear();tutorial?.fechar();for(const d of document.querySelectorAll('dialog[open]'))if(d.id!=='welcomeDialog')d.close();trilhaSonora.atualizar();}
// Processa um snapshot recebido (texto JSON), venha do WebSocket ou do SSE.
function aplicarSnapshot(texto){
  try {
    const proximo = JSON.parse(texto);
    const mudouMapa = snapshot && (snapshot.planet !== proximo.planet || snapshot.area !== proximo.area);
    const mudouObservacao = snapshot && snapshot.observacao?.personagem !== proximo.observacao?.personagem;
    const mudouLugar = mudouMapa || mudouObservacao || (snapshot && snapshot.instancia !== proximo.instancia);
    const aceitarVfx = recebeuCenaParaVfx && snapshot && !mudouLugar && performance.now() - receivedAt < 500;
    recebeuCenaParaVfx = true;
    if (mudouLugar) {
      falasLocais.clear();
      floating = floating.filter(e => e.type !== 'mobDeath' && e.type !== 'punchAir');
    }
    if (mudouObservacao || (mudouMapa && (transicaoTeleport.ativa || proximo.observacao))) {
      renderPositions.clear(); preditoSelf = null; floating = []; pointerAim = null;
    }
    const anteriorSnapshot=snapshot;
    if (anteriorSnapshot?.clonesBoo?.length) {
      const ativos = new Set((proximo.clonesBoo || []).map(c => c.id));
      for (const c of anteriorSnapshot.clonesBoo) if (!ativos.has(c.id)) renderPositions.delete(c.id);
    }
    if(anteriorSnapshot){for(const novo of proximo.players||[]){const antigo=anteriorSnapshot.players?.find(p=>p.id===novo.id);if(antigo&&antigo.montaria!==novo.montaria&&(antigo.montaria==='rena_natalina'||novo.montaria==='rena_natalina'))montariaTransicoes.set(novo.id,{inicio:proximo.time||0,tipo:novo.montaria==='rena_natalina'?'invocar':'desinvocar'});}}
    snapshot = proximo; receivedAt = performance.now();tutorial?.atualizar(snapshot);statusPopout.atualizar(snapshot);trilhaSonora.atualizar();
    // Pré-carrega a folha do Kamehameha que o jogador vai soltar (no SSJ4, a carmesim).
    carregarKame(snapshot.self?.level || 1);
    carregarGalick(snapshot.self?.galickVersao);
    if (snapshot.players.some(p => p.vocacao === 'boo')) {
      const formas = new Set(['base', ...snapshot.players.filter(p => p.vocacao === 'boo').map(p => p.forma),
        ...(snapshot.clonesBoo || []).map(c => c.forma)]);
      for (const forma of formas) carregarBoo(forma);
      carregarRaioChocolate();
      carregarEfeitosBoo();
    }
    const nivelPiccolo=snapshot.players.reduce((nivel,p)=>p.vocacao==='piccolo' ? Math.max(nivel,p.level) : nivel,0);
    if (nivelPiccolo) {
      const formas = new Set(snapshot.players.filter(p => p.vocacao === 'piccolo').map(p => p.forma));
      for (const forma of formas) carregarPiccolo(forma);
    }
    for (const t of Object.values(GRANADAS_PICCOLO)) if (nivelPiccolo>=t.nivel) carregarGranadaPiccolo(t.id);
    if (nivelPiccolo>=REGENERACAO_NAMEKUSEIJIN.nivel) carregarRegeneracaoPiccolo();
    if (snapshot.players.some(p => p.vocacao === 'piccolo' && p.level >= MYSTIC_ATTACK.nivel)) carregarMysticAttack();
    if (snapshot.players.some(p => p.vocacao === 'piccolo' && p.level >= MAKANKOSAPPO.nivel)) carregarMakankosappo();
    if (snapshot.players.some(p => p.vocacao === 'vegeta')) {
      carregarFinalFlash();
      carregarBigBangAttack();
    }
    // A partir do SSJ4 pré-carrega também o Super Kamehameha (folhas carmesim).
    if (usaSuperKame(snapshot.players?.find(j => j.id === snapshot.selfId))) { carregarKame(ESTAGIOS_KAME.at(-1).nivel, SUPER_KAME.cor); carregarImpactoKame(SUPER_KAME.cor); }
    carregarBarreira(); carregarRaiosSsj2('frente');
    carregarCura();
    if (snapshot.self?.preferencias?.particulas !== false && !snapshot.self?.preferencias?.reduzirAnimacoes) {
      carregarVfxForja();
      carregarFumacaSoco();
      carregarFumacaMorte();
    }
    carregarGenki(); carregarRyuken(); carregarIndicadorAggro(); carregarAvisoConjuracao();
    if (snapshot.players.some(p => p.forma === 'gogeta')) carregarPurificador();
    if (snapshot.players.some(p => p.forma === 'vegito')) carregarBigBangKame();
    if (snapshot.mobs.some(m => m.type === 'cellPerfeito')) carregarGalick(KAME_CELL.versao);
    if (snapshot.mobs.some(m => m.type === 'freezaTerceira')) { carregarRaioDaMorte(); carregarSupernovaTerceira(); }
    for (const effect of snapshot.events) {
      if (seenEvents.has(effect.id)) continue;
      seenEvents.add(effect.id);
      if (effect.type === 'message') notify(effect.text);
      else if (effect.type === 'chat') {
        mensagemChat(effect.nome, effect.texto, effect.canal);
        if (effect.canal === 'local' && effect.playerId) falasLocais.set(effect.playerId, effect);
      } else if (effect.type === 'chatPrivado') mensagemChatPrivada(effect, proximo.selfId);
      else if (effect.type === 'mobDeath') {
        if (!aceitarVfx || proximo.time - effect.at > .3 || !fumacaMortePronta()) continue;
        const corpo = anteriorSnapshot.mobs.find(m => m.id === effect.mobId);
        const pos = { ...(renderPositions.get(effect.mobId) || corpo), x:effect.x, y:effect.y };
        floating.push({ ...effect, corpo, pos, observada:receivedAt });
      } else {
        if (effect.type === 'punchAir' && (!aceitarVfx || proximo.time - effect.at > .25)) continue;
        if (usaVfxForja(effect)) {
          if (snapshot.time - effect.at >= FORJA_VFX.duracao) continue;
          const faixasOcupadas = new Set(floating
            .filter(e => usaVfxForja(e) && snapshot.time - e.at < FORJA_VFX.duracao &&
              (e.targetId === effect.targetId || (Math.abs(e.x - effect.x) < 116 && Math.abs(e.y - effect.y) < 52)))
            .map(e => e.faixaVfx));
          const faixaVfx = [0, 1, 2].find(faixa => !faixasOcupadas.has(faixa)) ?? 2;
          floating.push({ ...effect, faixaVfx });
        } else floating.push(effect);
        if (effect.type === 'xp') mensagemSistema('Você ganhou ' + effect.amount.toLocaleString('pt-BR') + ' de experiência' + (effect.nome ? ' ao derrotar ' + effect.nome : '') + '.');
      }
    }
    if (seenEvents.size > 2000) { const items = [...seenEvents]; items.slice(0, 1000).forEach(id => seenEvents.delete(id)); }
    if(primeiroResolve){const r=primeiroResolve;primeiroResolve=null;primeiroReject=null;clearTimeout(prazoConexao);r();}
    if (performance.now() - lastUI > 90) { atualizarHud(snapshot, playerId); lastUI = performance.now(); }
  } catch (e) { console.error('Falha ao ler estado do jogo:', e.message); }
}
function conectarMundo(data){
 fecharTransporte();session='autenticado';playerId=data.playerId;snapshot=null;statusPopout.atualizar(null);
 return new Promise((resolve,reject)=>{
   primeiroResolve=resolve;primeiroReject=reject;
   prazoConexao=setTimeout(()=>{if(primeiroResolve){primeiroResolve=primeiroReject=null;fecharTransporte();session='';reject(new Error('conexao'));}},12000);
   iniciarTransporte();
 });
}
// Abre o WebSocket; se ele não abrir (navegador sem suporte ou falha na conexão), cai no SSE.
function iniciarTransporte(){
  if(typeof WebSocket==='undefined'){usarSSE();return;}
  let ws;
  const proto=location.protocol==='https:'?'wss:':'ws:';
  try{ws=new WebSocket(proto+'//'+location.host+'/ws');}catch{usarSSE();return;}
  socketJogo=ws;usandoWS=true;
  ws.onopen=()=>connected(true);
  ws.onmessage=ev=>aplicarSnapshot(ev.data);
  ws.onerror=()=>{};// o onclose cuida da reação
  ws.onclose=()=>{
    if(socketJogo!==ws)return;// já substituído por uma reconexão
    socketJogo=null;usandoWS=false;
    if(primeiroResolve){usarSSE();return;}// nunca chegou a receber estado: tenta a reserva
    if(session!=='autenticado')return;
    connected(false);
    reconexaoTimer=setTimeout(()=>{if(session==='autenticado')iniciarTransporte();},1200);
  };
}
// Reserva: SSE com a reconexão automática do próprio navegador (comportamento antigo).
function usarSSE(){
  if(eventSource)eventSource.close();
  eventSource=new EventSource('/api/events');usandoWS=false;
  eventSource.onopen=()=>connected(true);
  eventSource.onerror=()=>{connected(false);if(primeiroResolve){const j=primeiroReject;primeiroResolve=primeiroReject=null;clearTimeout(prazoConexao);eventSource?.close();session='';j?.(new Error('conexao'));}else entrada?.sessaoExpirada();};
  eventSource.onmessage=ev=>aplicarSnapshot(ev.data);
}
async function entrarNoMundo() {
  let conectado = false, carregado = false;
  const ok = await new Promise(resolve => {
    transicaoEntrada = criarTransicaoTeleport({
      container: document.getElementById('welcomeDialog'),
      viajar: async () => {
        const r = await requisitarAuth('entrar', {});
        entrada.atualizarConta(r.conta);
        await conectarMundo(r);
        conectado = true;
        return { ok:true };
      },
      pronto: () => {
        carregado = mapaProntoParaRevelar();
        return carregado;
      },
      concluir: () => resolve(conectado && carregado),
      avisar: () => {},
    });
    transicaoEntrada.iniciar('entrada');
  });
  transicaoEntrada = null;
  mapaEmPreparo = null;
  if (!ok) sairDoMundo();
  else setTimeout(() => tutorial?.iniciar(), 0);
  return ok;
}

function inputVector() {
  if (transicaoTeleport.ativa || snapshot?.observacao) return { x: 0, y: 0 };
  let x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + touchVector.x;
  let y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0) + touchVector.y;
  const length = Math.hypot(x, y); if (length > 1) { x /= length; y /= length; }
  return { x, y, ...(pointerAim ? { aimX: pointerAim.x, aimY: pointerAim.y } : {}) };
}
// Evento de UI pra telemetria (ex.: abriu a loja). Vai pelo WebSocket; sem socket, só ignora.
function enviarTele(tipo) {
  if (usandoWS && socketJogo && socketJogo.readyState === 1) {
    try { socketJogo.send(JSON.stringify({ t: 'tele', tipo })); } catch {}
  }
}
function sendInput() {
  if (!session || !snapshot) return;
  const payload = inputVector();
  // Canal preferido: manda pelo WebSocket (instantâneo, sem round-trip de requisição).
  if (usandoWS && socketJogo && socketJogo.readyState === 1) {
    try { socketJogo.send(JSON.stringify({ t: 'input', ...payload })); } catch {}
    return;
  }
  // Reserva (SSE): input por POST. A trava evita empilhar requisições quando a rede atrasa.
  if (sendingInput || connectionError) return;
  sendingInput = true;
  api('input', payload).catch(() => {}).finally(() => { sendingInput = false; });
}
setInterval(sendInput, 70);
instalarAtalhosInterface({
 ativo:()=>Boolean(session&&snapshot?.self&&!document.querySelector('#welcomeDialog[open],#tutorialDialog[open]')),
 bloqueado:()=>transicaoTeleport.ativa,abrirMenu:menu=>document.querySelector('[data-menu="'+menu+'"]')?.click(),
 caca:alternarCaca,painelCaca:alternarAutoHunt,montaria:()=>action({type:'montaria',valor:snapshot.self.montaria?null:(snapshot.self.montariaPreferida||'nimbus')}),interagir:interagirNpc,
 soltarTeclas:()=>{keys.clear();touchVector={x:0,y:0};sendInput();}
});
document.addEventListener('keydown', e => {
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if (transicaoTeleport.ativa) { e.preventDefault(); return; }
  // Mochila e Auto Hunt são painéis não modais: não pausam movimento ou técnicas.
  if (e.target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) || document.querySelector('dialog[open]:not(.mochila):not(.auto-hunt-panel):not(.bestiario)')) return;
  const key = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(key)) e.preventDefault();
  keys.add(key); sendInput(); if (e.repeat) return;
  if (/^[1-8]$/.test(key)) {const id=barraValida(snapshot?.self?.barraTecnicas,snapshot?.self?.hotkeysConsumiveis,snapshot?.self?.seedSelected)[Number(key)-1];if(tecnicaDisponivel(id,snapshot?.self)){const uso=acaoDaTecnica(id,snapshot.self);if(uso)action(uso);}}
  else if (key === ' ') action({type:'skill',skill:'basic'});
  else if (key === 'shift') action({type:'skill',skill:'dash'});
  else if (key === 't') action({ type: 'transform' });
  else if (key === 'f') action({ type: 'food' });
  else if (key === 'q') action({ type: 'usarConsumivelHotkey',slot:8 });
  else if (key === 'r') action({ type: 'usarConsumivelHotkey',slot:7 });
});
document.addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); sendInput(); });
window.addEventListener('blur', () => { keys.clear(); touchVector = { x: 0, y: 0 }; sendInput(); });
window.addEventListener('pagehide', () => {
  if (session) fetch('/api/save', { method: 'POST', credentials:'same-origin',keepalive:true }).catch(() => {});
});
function setZoom(value) {
  zoom = clampZoom(value);
  $('zoomOut').disabled = zoom <= CAMERA.zoomMinimo;
  $('zoomIn').disabled = zoom >= CAMERA.zoomMaximo;
  // Do not keep an aim point derived from the old camera scale.
  pointerAim = null;
}
canvas.addEventListener('wheel', event => {
  event.preventDefault();
  setZoom(zoomFromWheel(zoom, event.deltaY, event.deltaMode));
}, { passive: false });
function redesenharMini() {
  if (!snapshot || !mctx) return;
  const mundo = PLANETS[snapshot.planet] || PLANETS.namek;
  drawMinimap(mundo, mundo.solo ? areaPorId(snapshot.area) : null);
}
function ajustarHudMinimapa() {
  if (!mini) return;
  const w = Math.max(1, mini.clientWidth), h = Math.max(1, mini.clientHeight);
  if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  redesenharMini(); encaixarAutoHunt();
}
mini?.closest('.hud-mapa')?.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); });
function alterarZoomMini(delta, modo = 0) {
  if (arrastoMini) return;
  zoomMini = zoomMinimapa(zoomMini, delta, modo);
  // Rótulo cosmético: 0% no mais afastado, 50% no zoom padrão (1) e 100% no máximo. As duas metades
  // são mapeadas em separado para o padrão cair sempre em 50%, sem refletir a proporção real do zoom
  // (pedido do Pedro, 27/11: "o padrão tem que ser algo tipo 50% pra não ficar estranho").
  const pctZoom = zoomMini <= 1
    ? (zoomMini - MINIMAPA.zoomMinimo) / (1 - MINIMAPA.zoomMinimo) * 50
    : 50 + (zoomMini - 1) / (MINIMAPA.zoomMaximo - 1) * 50;
  $('minimapZoomLabel').textContent = 'Zoom ' + Math.round(pctZoom) + '%';
  redesenharMini();
}
mini?.addEventListener('wheel', e => {
  e.preventDefault(); e.stopPropagation();
  alterarZoomMini(e.deltaY, e.deltaMode);
}, { passive: false });
mini?.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !snapshot || snapshot.self?.hp <= 0 || transicaoTeleport.ativa ||
      !vistaMini || vistaMini.planet !== snapshot.planet || vistaMini.area !== snapshot.area) return;
  if (arrastoMini || e.isPrimary === false) return;
  arrastoMini = { id: e.pointerId, x: e.clientX, y: e.clientY, vista: { ...vistaMini },
    caixa: { width: mini.clientWidth, height: mini.clientHeight }, moveu: false };
  mini.setPointerCapture(e.pointerId); e.preventDefault();
});
mini?.addEventListener('pointermove', e => {
  if (!arrastoMini || arrastoMini.id !== e.pointerId || transicaoTeleport.ativa ||
      arrastoMini.vista.planet !== snapshot?.planet || arrastoMini.vista.area !== snapshot?.area) return;
  const dx = e.clientX - arrastoMini.x, dy = e.clientY - arrastoMini.y;
  if (!arrastoMini.moveu && Math.hypot(dx, dy) < 4) return;
  arrastoMini.moveu = true; mini.classList.add('arrastando');
  ponteiroMini = null;
  const mundo = PLANETS[snapshot.planet], limite = areaPorId(snapshot.area) || { x: 0, y: 0, w: mundo.w, h: mundo.h };
  centroMini = { ...arrastarMinimapa(arrastoMini.vista, dx, dy, arrastoMini.caixa, limite), planet: snapshot.planet, area: snapshot.area };
  e.preventDefault(); redesenharMini();
});
mini?.addEventListener('pointermove', e => {
  if (arrastoMini?.moveu || transicaoTeleport.ativa) return;
  ponteiroMini = { x: e.clientX, y: e.clientY }; redesenharMini();
});
mini?.addEventListener('pointerleave', () => { ponteiroMini = null; redesenharMini(); });
function terminarArrastoMini(e) {
  if (!arrastoMini || arrastoMini.id !== e.pointerId) return;
  const gesto = arrastoMini; arrastoMini = null; mini.classList.remove('arrastando');
  if (mini.hasPointerCapture(e.pointerId)) mini.releasePointerCapture(e.pointerId);
  if (e.type !== 'pointerup' || gesto.moveu || !snapshot || transicaoTeleport.ativa || snapshot.self?.hp <= 0 ||
      gesto.vista.planet !== snapshot.planet || gesto.vista.area !== snapshot.area) return;
  // Use the exact canvas content box and the view captured at pointerdown.
  // `vistaMini` can change while the pointer is held (for example when a
  // server snapshot recenters the map), which previously made a simple click
  // resolve to a different world coordinate than the one shown under the
  // cursor.  Keeping the same view for the whole gesture also makes the
  // mapping independent of CSS borders/retina backing-store dimensions.
  const caixa = caixaConteudoMinimapa(mini.getBoundingClientRect(), mini);
  const ponto = pontoDoMinimapa(e.clientX, e.clientY, caixa, gesto.vista);
  if (!ponto) return;
  e.preventDefault(); keys.clear(); touchVector = { x: 0, y: 0 }; pointerAim = null;
  canvas.focus({ preventScroll: true }); sendInput();
  action({ type: 'moveTo', ...ponto });
  destinoMini = { ...ponto, planet: snapshot.planet, area: snapshot.area, em: performance.now() };
  redesenharMini();
}
for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture']) mini?.addEventListener(tipo, terminarArrastoMini);
$('minimapCenter').onclick = () => { centroMini = null; redesenharMini(); };
$('minimapZoomOut').onclick = () => alterarZoomMini(120);
$('minimapZoomIn').onclick = () => alterarZoomMini(-120);
if (mini) new ResizeObserver(ajustarHudMinimapa).observe(mini.closest('.hud-mapa'));
ajustarHudMinimapa();
$('zoomOut').onclick = () => setZoom(zoom / 1.2);
$('zoomIn').onclick = () => setZoom(zoom * 1.2);
const toWorld = event => worldFromPointer(event.clientX, event.clientY, canvas.getBoundingClientRect(), camera);
let mouseMundo = null;   // camada de contato (dev): posição do mouse no mundo
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') pointerAim = mouseMundo = toWorld(e); });
canvas.addEventListener('pointerleave', () => { mouseMundo = null; });
canvas.addEventListener('pointerdown', e => {
  if (transicaoTeleport.ativa) return;
  if (!snapshot) return; canvas.focus(); const point = toWorld(e);
  // Safe Trade: com a mira ativa, o clique escolhe o personagem da troca (e não anda nem mira em mob).
  if (miraTrocaAtiva()) { resolverMiraTroca(snapshot.players.find(p => p.id !== playerId && !p.observador && Math.hypot(p.x - point.x, p.y - point.y) < 34)); return; }
  const targets = [...snapshot.mobs, ...snapshot.players.filter(p => p.id !== playerId && !p.observador)];
  const target = targets.find(t => Math.hypot(t.x - point.x, t.y - point.y) < (grande(t) ? 45 : 30));
  if (target) return action({ type: 'target', id: target.id });
  // No Depot, clicar no baú, na bancada ou no espaço leva para dentro daquele lugar; no próprio lugar, abre o depósito.
  const posto = snapshot.planet === 'terra' ? postoDesenhadoEm(point.x, point.y) : null;
  if (posto && posto.n === snapshot.self?.postoDepot) return abrirDeposito();
  action({ type: 'moveTo', ...(posto ? lugarNoPosto(posto) : { x: point.x, y: point.y }) });
});
ligarHud({action,api,snapshot:()=>snapshot,tele:enviarTele,soltarTeclas:()=>{keys.clear();sendInput();},sairConta:()=>entrada?.sair(),selecionarPersonagem:()=>entrada?.voltar(),reverTutorial:()=>tutorial?.iniciar(true)});

let joystickPointer = null;
const joystick = $('joystick'), knob = $('joystickKnob');
function joystickMove(e) {
  if (transicaoTeleport.ativa) return;
  const r = joystick.getBoundingClientRect(), dx = e.clientX - r.left - 50, dy = e.clientY - r.top - 50, d = Math.max(35, Math.hypot(dx, dy));
  touchVector = { x: dx / d, y: dy / d }; knob.style.transform = 'translate(' + touchVector.x * 28 + 'px,' + touchVector.y * 28 + 'px)';
  pointerAim = null; sendInput();
}
joystick.onpointerdown = e => { e.preventDefault(); joystickPointer = e.pointerId; joystick.setPointerCapture(e.pointerId); joystickMove(e); };
joystick.onpointermove = e => { if (e.pointerId === joystickPointer) joystickMove(e); };
const releaseJoystick = () => { joystickPointer = null; touchVector = { x: 0, y: 0 }; knob.style.transform = ''; sendInput(); };
joystick.onpointerup = releaseJoystick; joystick.onpointercancel = releaseJoystick;

// Sprites simples de reserva, usados enquanto as artes carregam.
function sprite(draw, w = 24, h = 32) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; }
const gokuSprite = (gold = false, back = false) => sprite(c => {
  c.fillStyle = '#20232b'; c.fillRect(6, 19, 14, 9);
  c.fillStyle = '#ed8437'; c.fillRect(7, 15, 12, 10); c.fillRect(7, 24, 5, 6); c.fillRect(14, 24, 5, 6);
  c.fillStyle = '#154e7c'; c.fillRect(7, 22, 12, 3); c.fillRect(7, 29, 5, 3); c.fillRect(14, 29, 5, 3); c.fillRect(5, 17, 3, 5); c.fillRect(19, 17, 3, 5);
  c.fillStyle = '#e9ae78'; c.fillRect(4, 15, 3, 6); c.fillRect(20, 15, 3, 6); c.fillRect(9, 7, 9, 8);
  c.fillStyle = gold ? '#f1da66' : '#141d26'; c.beginPath(); c.moveTo(5, 9); c.lineTo(1, 4); c.lineTo(9, 5); c.lineTo(8, 0); c.lineTo(13, 4); c.lineTo(17, 0); c.lineTo(18, 5); c.lineTo(23, 3); c.lineTo(20, 10); c.lineTo(17, 12); c.lineTo(15, 7); c.lineTo(12, 11); c.lineTo(10, 8); c.lineTo(7, 11); c.closePath(); c.fill();
  if (!back) { c.fillStyle = '#fff3d0'; c.fillRect(10, 11, 2, 1); c.fillRect(15, 11, 2, 1); c.fillStyle = '#24313c'; c.fillRect(11, 11, 1, 1); c.fillRect(15, 11, 1, 1); c.fillStyle = '#bd7449'; c.fillRect(12, 14, 3, 1); }
  else { c.fillStyle = '#f4e4b4'; c.fillRect(10, 17, 7, 5); c.fillStyle = '#374337'; c.fillRect(12, 18, 3, 3); }
});
const sprites = { goku: gokuSprite(), gokuBack: gokuSprite(false, true), ssj: gokuSprite(true), ssjBack: gokuSprite(true, true),
  melee: sprite(c => { c.fillStyle = '#376a43'; c.fillRect(7, 16, 12, 11); c.fillRect(5, 25, 5, 5); c.fillRect(16, 25, 5, 5); c.fillStyle = '#78a65c'; c.fillRect(6, 5, 14, 14); c.fillRect(2, 8, 4, 5); c.fillRect(20, 8, 4, 5); c.fillRect(3, 18, 4, 8); c.fillRect(20, 18, 4, 8); c.fillStyle = '#9cc878'; c.fillRect(9, 4, 8, 5); c.fillStyle = '#e8c7b0'; c.fillRect(8, 11, 4, 3); c.fillRect(15, 11, 4, 3); c.fillStyle = '#8d333b'; c.fillRect(10, 12, 2, 1); c.fillRect(15, 12, 2, 1); }),
  ranged: sprite(c => { c.fillStyle = '#40374e'; c.fillRect(7, 17, 13, 11); c.fillRect(6, 26, 5, 5); c.fillRect(16, 26, 5, 5); c.fillStyle = '#ac9bbb'; c.fillRect(7, 4, 12, 13); c.fillRect(3, 18, 4, 8); c.fillRect(20, 18, 4, 8); c.fillStyle = '#6d456a'; c.fillRect(9, 2, 8, 6); c.fillRect(8, 17, 10, 5); c.fillStyle = '#e8d5c5'; c.fillRect(9, 10, 8, 3); c.fillStyle = '#ba5c65'; c.fillRect(11, 10, 2, 2); c.fillRect(15, 10, 2, 2); }),
  tree: sprite(c => { c.fillStyle = '#5a4936'; c.fillRect(13, 15, 5, 17); c.fillStyle = '#173f35'; c.fillRect(5, 12, 25, 10); c.fillRect(2, 7, 27, 10); c.fillStyle = '#2b6349'; c.fillRect(5, 3, 23, 12); c.fillRect(2, 6, 28, 8); c.fillStyle = '#3d7853'; c.fillRect(9, 0, 15, 8); c.fillRect(5, 4, 8, 4); c.fillStyle = '#638758'; c.fillRect(10, 2, 5, 3); }, 32, 34),
  rock: sprite(c => { c.fillStyle = '#3c4140'; c.fillRect(2, 9, 27, 13); c.fillStyle = '#747971'; c.beginPath(); c.moveTo(0, 13); c.lineTo(7, 4); c.lineTo(23, 2); c.lineTo(32, 12); c.lineTo(27, 24); c.lineTo(7, 24); c.closePath(); c.fill(); c.fillStyle = '#96998a'; c.fillRect(7, 7, 13, 3); c.fillRect(5, 11, 4, 3); c.fillStyle = '#555f56'; c.fillRect(18, 16, 11, 6); }, 32, 26)
};
function resize() {
  const r = canvas.getBoundingClientRect(); width = r.width; height = r.height; ratio = 1;
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); ctx.imageSmoothingEnabled = false;
}
new ResizeObserver(resize).observe(canvas);
function screenPosition(entity, dt) {
  const p = advancePose(renderPositions.get(entity.id), entity, dt, entity.id === playerId);
  renderPositions.set(entity.id, p); return p;
}
function shadow(x, y, size = 16) { if(snapshot?.self?.preferencias?.qualidade==='economica')return; ctx.fillStyle = '#15291e66'; ctx.beginPath(); ctx.ellipse(x, y + 4, size, size * 0.35, 0, 0, Math.PI * 2); ctx.fill(); }
// Placa de nome e vida sobre o personagem (modelo da HUD): texto forte com contorno e barra arredondada.
function placa(x, y, texto, hp, max, cor, largura = 52) {
  ctx.save(); ctx.font = 'bold 13px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3; ctx.strokeStyle = '#000c'; ctx.strokeText(texto, x, y); ctx.fillStyle = '#fff'; ctx.fillText(texto, x, y);
  if(snapshot?.self?.preferencias?.barrasVida===false){ctx.restore();return;}
  ctx.fillStyle = '#060b18d9'; ctx.beginPath(); ctx.roundRect(x - largura / 2 - 2, y + 4, largura + 4, 9, 4); ctx.fill();
  ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(x - largura / 2, y + 6, Math.max(0, largura * hp / max), 5, 3); ctx.fill();
  ctx.restore();
}
const desenhistasJogador = { goku: drawGoku, vegeta: drawVegeta, boo: drawBoo, piccolo: drawPiccolo };

function drawPlayer(p, pos, time, somenteCorpo = false) {
  const transicaoRena=montariaTransicoes.get(p.id);
  if(transicaoRena&&time-transicaoRena.inicio>.65)montariaTransicoes.delete(p.id);
  if(transicaoRena&&time-transicaoRena.inicio<=.65)p={...p,renaTransition:transicaoRena};
  p = apresentarGenkiJogador(p,snapshot.genkiCharges || [],time);
  if (!somenteCorpo) shadow(pos.x, pos.y, 20);
  const opcoesNimbus={flutuar:!snapshot.self?.preferencias?.reduzirAnimacoes};
  const origemMontaria={...pos};
  const usaCamadasRena=p.montaria==='rena_natalina'&&!p.moving&&!p.renaTransition;
  const montado=somenteCorpo?(p.montaria&&!p.dead&&nimbusCarregada()?geometriaNimbus(p,pos,time,opcoesNimbus):null):desenharNimbus(ctx,usaCamadasRena?{...p,renaCamadas:true,renaCamada:'back'}:p,pos,time,opcoesNimbus);
  if(montado){pos=montado.personagem;p={...p,moving:false};}
  const back = p.facing.y < -0.3;
  const image = p.transformed ? (back ? sprites.ssjBack : sprites.ssj) : back ? sprites.gokuBack : sprites.goku;
  const bob = p.moving ? Math.sin(time * 15) * 1.4 : 0;
  // Sem círculo dourado em volta do Super Saiyajin (pedido do Pedro, 11/11/2026), como já foi feito com a Kaioken.
  p = { ...p, ...poseCombate(p, snapshot, time, floating) };
  if (p.bigBang) p.facing = p.bigBang.direction;
  const strikeProgress = progressoDoSoco(p.socoStarted, time);
  const hit = floating.some(e => e.targetId === p.id && e.type === 'damage' && time - e.at >= 0 && time - e.at < 0.12);
  const desenhar = desenhistasJogador[p.vocacao] ?? drawGoku;
  if (p.dashing && !somenteCorpo) { ctx.globalAlpha = 0.3; desenhar(ctx, p, { ...pos, x: pos.x - p.facing.x * 23, y: pos.y - p.facing.y * 23 }, time, strikeProgress); ctx.globalAlpha = 1; }
  // Camada de trás dos raios do Super Saiyajin 2 (passam por trás do corpo).
  // Altura do Goku desenhado na forma (com o cabelo): os raios encaixam no corpo do SSJ2 e do SSJ3.
  const moldeRaios = p.vocacao === 'vegeta' ? FOLHAS_VEGETA_SSJ1 : p.forma === 'ssj3' ? FOLHAS_GOKU_SSJ3 : FOLHAS_GOKU_SSJ2;
  const alturaBase = p.vocacao === 'vegeta' ? FOLHAS_VEGETA_SSJ1.parado[0].referenceHeight : FOLHAS_GOKU_BASE.andar[0].referenceHeight;
  const alturaSsj2 = 70 * moldeRaios.parado[0].referenceHeight / alturaBase;
  if (!somenteCorpo) desenharRaiosSsj2(ctx, p, pos, time, alturaSsj2, 'atras');
  // Atrás da silhueta para manter o rosto legível em qualquer pose.
  if (!somenteCorpo) desenharRaiosTransformacao(ctx, p, pos, time, p.vocacao === 'boo' ? alturaBoo(p.forma) : p.vocacao === 'piccolo' ? ALTURA_PICCOLO : 70, RAIOS_POR_FORMA);
  ctx.save(); if (hit) ctx.filter = 'brightness(1.7) saturate(.6)';
  const mystic = !somenteCorpo && !p.dead && p.charge?.mysticAttack ? p.charge : null;
  const punho = mystic && punhoMystic(pos,mystic.direction,colunaMystic(time-mystic.started),p.forma);
  const atras = mystic && mystic.direction.y < -.3;
  if (atras) desenharMysticAttack(ctx,mystic,time,punho,false,p.forma);
  const desenhouPersonagem = desenhar(ctx, p, pos, time, strikeProgress);
  if (mystic) desenharMysticAttack(ctx,mystic,time,punho,atras,p.forma);
  if (!desenhouPersonagem && !['boo', 'piccolo'].includes(p.vocacao)) ctx.drawImage(image, Math.round(pos.x - 21), Math.round(pos.y - 49 + bob), 42, 56);
  ctx.restore();
  if (!somenteCorpo && usaCamadasRena && !p.dead) {
    desenharNimbus(ctx,{...p,renaCamadas:true,renaCamada:'front'},origemMontaria,time,opcoesNimbus);
  }
  // Aura envolve o corpo; a recomposição do Kame não cria uma segunda cópia.
  if (!somenteCorpo) desenharCura(ctx, p, pos, time);
  desenharBarreira(ctx, p, pos, time);
  // Selo do Rei Piccolo BOSS: redemoinho verde em volta de quem está paralisado.
  if (!somenteCorpo && p.selado && !p.dead) {
    ctx.save(); ctx.strokeStyle = '#5dff8acc'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const r = 24 + i * 7, a = time * (5 - i) + i * 2; ctx.beginPath(); ctx.ellipse(pos.x, pos.y - 28 + i * 6, r, r * 0.45, 0, a, a + Math.PI * 1.3); ctx.stroke(); }
    ctx.restore();
  }
  // Super Saiyajin 2: camada da frente dos raios (atravessando o corpo), na altura do Goku SSJ2 desenhado.
  desenharRaiosSsj2(ctx, p, pos, time, alturaSsj2, 'frente');
  if (somenteCorpo) return;
  placa(pos.x, pos.y - 86, p.name + ' • Nv. ' + p.level, p.hp, p.maxHp, p.id === playerId ? '#3ccf55' : '#5fb6ff');
  if (p.enfraquecidoAte) desenharEnfraquecido(ctx, pos.x - 37, pos.y - 86, p.enfraquecidoAte, time);
  if (p.defesaQuebradaAte) desenharEnfraquecido(ctx, pos.x + 37, pos.y - 86, p.defesaQuebradaAte, time, 'quebra');
  if (p.id === playerId) { ctx.fillStyle = '#f9d3a4'; ctx.beginPath(); ctx.moveTo(pos.x - 4, pos.y + 13); ctx.lineTo(pos.x + 4, pos.y + 13); ctx.lineTo(pos.x, pos.y + 18); ctx.fill(); }
}
// Chefe e subchefe são desenhados grandes; o subchefe usa a sentinela ampliada (arte provisória).
const grande = m => m.type === 'boss' || m.type === 'subboss' || m.type === 'oozaruSuper' || m.type === 'oozaruDourado' || m.type === 'freezaBoss';
// `fantasma`: o mob translúcido e roxo em cima da Fenda Dimensional (sem sombra, alvo nem placa).
function drawMob(m, pos, time, fantasma = false, corpoCongelado = false) {
  if (m.type === 'bonecoTreino') {
    const atingido = floating.some(e => e.targetId===m.id && e.type==='damage' && time>=e.at && time-e.at<.15);
    desenharBonecoTreino(ctx,pos.x,pos.y,snapshot.self?.targetId===m.id,atingido);
    return;
  }
  const boss = grande(m), size = boss ? 76 : 40, h = boss ? 100 : 53;
  if (!fantasma && !corpoCongelado) shadow(pos.x, pos.y, boss ? 35 : 17);
  if (m.luaDeSangue && !corpoCongelado && !fantasma) auraLuaDeSangue(ctx, pos.x, pos.y, time, m.raioContato || 40);
  if (m.fenda && !corpoCongelado) marcaInvasor(ctx, pos.x, pos.y, time, boss || m.fenda === 'guardiao', m.fenda !== true, m.fenda === 'guardiao' ? FENDA.guardiao.raio : 0);
  const hit = floating.some(e => e.targetId === m.id && e.type === 'damage' && time - e.at >= 0 && time - e.at < 0.12);
  const phase = ((Number(m.id.replace(/\D/g, '')) || 0) % 16) / 16;
  const attackProgress = progressoChuvaRaios(m.strike, time) ?? progressoSupernovaTerceira(m.strike, time) ?? mobStrikeProgress(m.strike, time);
  const facing = attackProgress !== null ? m.strike.direction : pos.facing;
  if (m.transicao && !corpoCongelado) auraFreeza(pos.x, pos.y, (time - m.transicao.started) / (m.transicao.until - m.transicao.started), time);
  ctx.save();
  if (fantasma) { ctx.globalAlpha = .5 + .12 * Math.sin(time * 3); ctx.filter = 'grayscale(1) sepia(1) hue-rotate(225deg) saturate(3.5) brightness(1.15)'; }
  else if (hit && !corpoCongelado) ctx.filter = 'brightness(1.7) saturate(.6)';
  // Contornos brilhantes no corpo (Fenda e Lua de Sangue) usam a sombra do canvas, não `filter: drop-shadow`: o filtro
  // custava ~70× mais por mob e, com a hunt cheia, levava a placa de vídeo a 97% num PC de sócio (23/12/2026).
  // A sombra tem uma cor só (o drop-shadow tinha fio claro + brilho). Cores e desfoques PROVISÓRIOS.
  // Influenciado da Fenda (etapa 2): contorno roxo brilhante no próprio corpo, visível mesmo com o bando amontoado.
  else if (m.fenda === 'influenciado') { ctx.shadowColor = '#a540ff'; ctx.shadowBlur = 10; }
  // Guardião da Fenda (etapa 3): maior, com contorno roxo (antes dourado + roxo).
  else if (m.fenda === 'guardiao') { ctx.shadowColor = '#9b30ff'; ctx.shadowBlur = 14; }
  // Lua de Sangue (etapa 2): contorno vermelho brilhante no corpo; com a Fenda, o vermelho vence (a marca roxa no chão fica).
  if (m.luaDeSangue && !fantasma && !corpoCongelado && !hit) { ctx.shadowColor = '#ff1a00'; ctx.shadowBlur = 12; }
  const escalaCorpo = m.fenda === 'guardiao' ? FENDA.guardiao.escala : 1;
  if (escalaCorpo !== 1) {
    ctx.translate(pos.x, pos.y); ctx.scale(escalaCorpo, escalaCorpo); ctx.translate(-pos.x, -pos.y);
  }
  // Pássaro e Inseto de Namek voam (art/voadores.mjs); se a folha não carregar, usam o Saibaman e a sentinela.
  const corpoACorpo = ['melee', 'passaro', 'guerreiro'].includes(m.type), voa = m.type in VOADORES;
  const desenharMarca = !fantasma && !corpoCongelado && snapshot.self?.alvoAtacadoId === m.id ? pes => {
    ctx.save();
    ctx.filter = 'none'; ctx.shadowBlur = 0;
    desenharIndicadorAggro(ctx, pes, LARGURA_INDICADOR_AGGRO / escalaCorpo, snapshot.self.preferencias?.reduzirAnimacoes ? 0 : time);
    ctx.restore();
  } : null;
  const voadorDesenhado = voa && drawVoador(ctx, m.type, pos.x, pos.y, time, facing, phase, attackProgress, desenharMarca);
  if (!voadorDesenhado) desenharMarca?.({ x:Math.round(pos.x), y:Math.round(pos.y) + 6 });
  const drawn = voadorDesenhado
    || (m.type === 'guerreiro' && drawGuerreiro(ctx, pos.x, pos.y, m.moving, facing, phase, attackProgress, pos.travelled, time))
    || (m.type === 'freezaBoss' && drawFreezaBoss(ctx, m.forma || 'pe', pos.x, pos.y, m.moving, facing, phase, attackProgress, pos.travelled, time))
    || (m.type in LUTADORES && drawLutador(ctx, m.type, pos.x, pos.y, m.moving, facing, phase, attackProgress, pos.travelled, m.strike?.kind === 'shot' || (m.strike?.kind === 'absorcao' && 'Absorcao') || (m.strike?.kind === 'cauda' && 'Cauda') || (m.strike?.kind === 'kameCell' && 'Kame') || (m.strike?.kind === 'regeneracao' && 'Regeneracao') || (m.strike?.kind === 'rajadasBrancas' && 'Rajadas') || (m.strike?.kind === 'deathBall' && 'Deathball') || ((GOLPES_ESPECIAIS_FLORESTA.has(m.strike?.kind) || m.strike?.kind === CHUVA_RAIOS_MORTE.golpe) && 'Especial') || (m.strike?.kind === SUPERNOVA_TERCEIRA.golpe && 'Supernova'), time))
    || (m.type === 'veterano' && drawVeterano(ctx, pos.x, pos.y, m.moving, facing, phase, attackProgress, pos.travelled, m.strike?.kind === 'shot', time)) || (m.type === 'boss'
    ? drawFreeza(ctx, pos.x, pos.y, size + 8, h + 5, time, m.moving, facing, phase, attackProgress, pos.travelled)
    : corpoACorpo
      ? drawSaibaman(ctx, pos.x, pos.y, size + 8, h + 5, time, m.moving, facing, phase, attackProgress, pos.travelled)
      : drawAlien(ctx, pos.x, pos.y, size + 8, h + 5, time, m.moving, facing, phase, attackProgress, pos.travelled));
  if (!drawn) ctx.drawImage(m.type === 'boss' ? art.freezaBoss : corpoACorpo ? sprites.melee : sprites.ranged, Math.round(pos.x - size / 2), Math.round(pos.y - h + 8 + (m.moving ? Math.sin(time * 14) : 0)), size, h);
  ctx.restore();
  if (fantasma || corpoCongelado) return;
  const topo = topoDoMob(m) * (m.fenda === 'guardiao' ? FENDA.guardiao.escala : 1);
  placa(pos.x, pos.y - topo - 16, m.name + (m.level ? ' • Nv. ' + m.level : ''), m.hp, m.maxHp, boss || m.fenda === 'guardiao' ? '#ff7a2a' : '#e2342a', boss || m.fenda === 'guardiao' ? 76 : 52);
  desenharChocolateAtordoado(ctx, { x: pos.x, y: pos.y - topo - 39 }, m.chocolate, time);
  if (m.enfraquecidoAte) desenharEnfraquecido(ctx, pos.x - (boss || m.fenda === 'guardiao' ? 38 : 26) - 11, pos.y - topo - 16, m.enfraquecidoAte, time);
  if (m.defesaQuebradaAte) desenharEnfraquecido(ctx, pos.x + (boss || m.fenda === 'guardiao' ? 38 : 26) + 11, pos.y - topo - 16, m.defesaQuebradaAte, time, 'quebra');
}
// Alvo de uma técnica na tela: mob ou, no duelo, o outro jogador.
const alvoNaTela = id => snapshot.mobs.find(m => m.id === id) || snapshot.players.find(p => p.id === id);
function topoDoMob(m) {
  if (m.type in VOADORES) return ALTURA_GOKU * VOADORES[m.type].proporcao + ALTURA_DE_VOO;
  if (['guerreiro', 'veterano'].includes(m.type)) return ALTURA_GUERREIRO + 4;
  if (m.type in LUTADORES) return LUTADORES[m.type].altura + 4;
  if (m.type === 'freezaBoss') return (FREEZA_ALTURA[m.forma] || FREEZA_ALTURA.pe) + 6;
  return grande(m) ? 100 : 53;
}
// Freeza entrando na nave: aura roxa que cresce em volta dele (o clarão e a onda vêm pelo evento freezaNave).
function auraFreeza(x, y, p, time) {
  p = Math.max(0, Math.min(1, p)); const r = 40 + p * 70 + Math.sin(time * 20) * 4;
  ctx.save(); const g = ctx.createRadialGradient(x, y - 40, 4, x, y - 40, r);
  g.addColorStop(0, '#ffffffcc'); g.addColorStop(0.35, '#e7a0ffaa'); g.addColorStop(1, '#8a2be200');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 40, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// Oozaru Dourado: boca na altura da cabeça, um pouco à frente na direção em que ele olha.
const norm2 = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
function bocaOozaru(m) {
  const pos = renderPositions.get(m.id) || m, f = norm2(m.facing?.x || 0, m.facing?.y || 1);
  return { x: pos.x + f.x * 34, y: pos.y - 128 + f.y * 18 };
}
// Bola negra do Oozaru Dourado (Pedro, 06/11: no lugar do laser). Sai da boca no fim da carga e voa até o centro do
// corpo do alvo (a mira o acompanha); diâmetro = metade da Supernova. Miolo preto, borda roxo-avermelhada, pulsando.
const CENTRO_DO_ALVO = 35;   // altura do meio do corpo do personagem acima dos pés (Goku = 70)
function bolaNegra(m, t, time) {
  if (time < t.lanca) return;
  // Cell Semiperfeito: a bola sai da ponta da cauda, acima da cabeça, e é um pouco menor.
  const cauda = m.type === 'cellSemiperfeito', pm = renderPositions.get(m.id) || m;
  const p = Math.min(1, (time - t.lanca) / (t.until - t.lanca)), b = cauda ? { x: pm.x, y: pm.y - 110 } : bocaOozaru(m), d = NOVA.final / (cauda ? 2.6 : 2);
  const x = b.x + (t.tx - b.x) * p, y = b.y + (t.ty - CENTRO_DO_ALVO - b.y) * p, r = d / 2 * (0.7 + 0.3 * Math.min(1, p * 4)) * (1 + Math.sin(time * 26) * 0.05);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 1.9); g.addColorStop(0, '#ff3aa0aa'); g.addColorStop(0.5, '#9a1a8a55'); g.addColorStop(1, '#3a003a00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const n = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  n.addColorStop(0, '#3a0a40'); n.addColorStop(0.7, '#0b020d'); n.addColorStop(1, '#2a0630');
  ctx.fillStyle = n; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff5ad0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#c0186aaa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 0.7, time * 8, time * 8 + 2.2); ctx.stroke();
}
// Bola de energia negra carregando na boca durante a mira (cresce até o disparo), à frente da boca.
function cargaLaser(m, t, time) {
  if (time >= t.lanca) return;
  const b = bocaOozaru(m), p = Math.min(1, Math.max(0, (time - t.started) / (t.lanca - t.started)));
  const r = 30 + p * 55 + Math.sin(time * 30) * 4;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, r); g.addColorStop(0, '#d94cff99'); g.addColorStop(0.5, '#7a0a8a55'); g.addColorStop(1, '#3a003a00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// Rachadura deixada pela pancada: imagem achatada no chão, do tamanho da área do golpe; some em 2,2 s.
function rachadura(e, age) {
  const img = art.rachadura; if (!img.complete || !img.naturalWidth || age > 2.2) return;
  const w = e.radius * 2.3, h = w * img.naturalHeight / img.naturalWidth, aparece = Math.min(1, age / 0.06);
  ctx.save(); ctx.globalAlpha = aparece * (age > 1.5 ? (2.2 - age) / 0.7 : 1);
  ctx.drawImage(img, e.x - w / 2, e.y - h / 2, w, h); ctx.restore();
}
// Supernova: a bola cresce acima da mão do Freeza durante a carga e voa até o ponto marcado no chão (o dano é lá).
const NOVA = { inicial: 26, final: 125 };   // diâmetro em unidades do mundo (final ≈ 3× a bola da folha antiga; ajustável)
function bolaSupernova(m, t, time) {
  const pos = renderPositions.get(m.id) || m, mao = { x: pos.x + 6, y: pos.y - FREEZA_ALTURA.nave - 30 };
  let x, y, d;
  if (time < t.lanca) {
    const p = Math.max(0, (time - t.started) / (t.lanca - t.started)), e = p * p * (3 - 2 * p);
    d = NOVA.inicial + (NOVA.final - NOVA.inicial) * e; x = mao.x; y = mao.y - d * 0.45;
  } else {
    const p = Math.min(1, (time - t.lanca) / (t.until - t.lanca)); d = NOVA.final;
    x = mao.x + (t.x - mao.x) * p; y = (mao.y - d * 0.45) + (t.y - 20 - (mao.y - d * 0.45)) * p - Math.sin(p * Math.PI) * 60;
  }
  const img = art.supernova, pulso = 1 + Math.sin(time * 18) * 0.04;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, d * 0.2, x, y, d * 0.9); g.addColorStop(0, '#ffb34766'); g.addColorStop(1, '#ff3a0000');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, d * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  if (img.complete && img.naturalWidth) ctx.drawImage(img, x - d * pulso / 2, y - d * pulso / 2, d * pulso, d * pulso);
}
function telegraphs(time) {
  for (const m of snapshot.mobs) {
    const t = m.telegraph; if (!t) continue;
    if (suportaAvisoConjuracao(t.kind) && Number.isFinite(t.until - t.started) && t.until > t.started) {
      if (time < t.started || time >= t.until) continue;
      const alvo = t.kind === 'bolaNegra' && (snapshot.players.find(p => p.id === t.alvoId) || snapshot.clonesBoo?.find(p => p.id === t.alvoId));
      const centro = centroAvisoConjuracao(t, alvo, alvo && renderPositions.get(alvo.id));
      if (desenharAvisoConjuracao(ctx, t, centro, time, snapshot.self?.preferencias?.reduzirAnimacoes)) continue;
    }
    if (t.kind === 'supernova') {   // área no chão que vai se enchendo de vermelho até o impacto
      const p = Math.min(1, Math.max(0, (time - t.started) / (t.until - t.started)));
      ctx.fillStyle = '#ff4a1a30'; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.radius, t.radius * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a2a55'; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.radius * p, t.radius * 0.6 * p, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.radius, t.radius * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      continue;
    }
    if (t.kind === 'bolaNegra') {   // marca no chão onde a bola vai cair (acompanha o personagem)
      const p = Math.min(1, Math.max(0, (time - t.started) / (t.until - t.started)));
      ctx.fillStyle = '#5a0a6a30'; ctx.beginPath(); ctx.ellipse(t.tx, t.ty, t.radius, t.radius * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a02a9a55'; ctx.beginPath(); ctx.ellipse(t.tx, t.ty, t.radius * p, t.radius * 0.6 * p, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e07aff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(t.tx, t.ty, t.radius, t.radius * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      continue;
    }
    if (t.kind === 'selo') {   // Rei Piccolo BOSS: o selo vai fechando em volta dele; quem ficar dentro é paralisado
      const p = Math.min(1, Math.max(0, (time - t.started) / (t.until - t.started)));
      ctx.fillStyle = '#1fd06a22'; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.radius, t.radius * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3cff8a44'; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.radius * p, t.radius * 0.6 * p, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time * 40;
      ctx.beginPath(); ctx.ellipse(t.x, t.y, t.radius, t.radius * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      continue;
    }
    if (t.kind === 'shot' && t.beam) { ctx.strokeStyle = '#e06cff90'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(t.x, t.y - 30); ctx.lineTo(t.x + t.dx * 520, t.y - 30 + t.dy * 520); ctx.stroke(); ctx.setLineDash([]); continue; }
    const progress = Math.min(1, Math.max(0, (time - t.started) / (t.until - t.started)));
    // Projéteis TARGET não exibem linha de mira, pois não são desviáveis.
    if (t.kind === 'shot') continue;
    else { ctx.fillStyle = '#a9423340'; ctx.beginPath(); ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d6745460'; ctx.beginPath(); ctx.arc(t.x, t.y, t.radius * progress, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#f3b089'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2); ctx.stroke(); }
  }
}
function effects(time) {
  floating = floating.filter(e => time - e.at < (e.type === 'punchAir' ? e.atraso + FUMACA_SOCO.duracao : usaVfxForja(e) ? FORJA_VFX.duracao : e.type === 'pancada' ? 2.3 : 1.5));
  const gritos = new Map(floating.filter(e => e.type === 'skillShout' && e.at <= time).map(e => [e.playerId, e.id]));
  for (const e of floating) {
    const age = time - e.at; if (age < 0) continue;
    const pref=snapshot?.self?.preferencias||PADRAO_PREFERENCIAS;
    if (e.type === 'skillShout') {
      if (!pref.gritosTecnicas || gritos.get(e.playerId) !== e.id || e.planet !== snapshot.planet || e.area !== snapshot.area) continue;
      const pos = renderPositions.get(e.playerId) || e;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1.5 - age) * 2.5);
      ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffab43'; ctx.strokeStyle = '#2b1508'; ctx.lineWidth = 4;
      const y = pos.y - 112 - age * 12;
      ctx.strokeText(e.text, pos.x, y); ctx.fillText(e.text, pos.x, y);
      ctx.restore();
      continue;
    }
    // Números na tela (19/12/2026): dano recebido (golpe em mim), dano causado (o resto) e cura, cada um com sua opção.
    if(e.type==='damage'&&(e.targetId===playerId?!pref.danoRecebido:!pref.danoCausado))continue;
    if(e.type==='heal'&&!pref.numerosCura)continue;
    if(!['damage','heal','level','xp','forja'].includes(e.type)&&(!pref.particulas||pref.reduzirAnimacoes))continue;
    if (e.type === 'freezaNave' && age < 1.4) {   // clarão roxo e onda de energia pelo chão
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age / 1.4);
      ctx.strokeStyle = '#d78bff'; ctx.lineWidth = 10 * (1 - age / 1.4) + 2; ctx.beginPath(); ctx.ellipse(e.x, e.y, 40 + age * 380, (40 + age * 380) * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      if (age > 1.0) { ctx.globalAlpha = (1.4 - age) / 0.4 * 0.8; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(e.x, e.y - 50, 140, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    } else if (e.type === 'bolaNegra' && age < 0.7) {   // a bola negra explode no alvo
      const p = age / 0.7; ctx.save(); ctx.globalAlpha = 1 - p;
      const r = e.radius * (0.5 + p * 0.8), g = ctx.createRadialGradient(e.x, e.y - 30, 6, e.x, e.y - 30, r);
      g.addColorStop(0, '#0b020d'); g.addColorStop(0.45, '#5a0a6acc'); g.addColorStop(0.8, '#ff3aa066'); g.addColorStop(1, '#ff3aa000');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y - 30, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (e.type === 'pancada' && age < 0.7) {   // punhos no chão: onda de poeira e rachadura em volta
      const p = age / 0.7; ctx.save(); ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = '#d9b37a'; ctx.lineWidth = 8 * (1 - p) + 2; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.radius * (0.4 + p * 0.7), e.radius * (0.4 + p * 0.7) * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();   // a rachadura entra como imagem (pedido do Pedro, 06/11), quando a arte chegar
    } else if (e.type === 'supernova' && age < 0.9) {   // explosão da Supernova no ponto marcado
      const p = age / 0.9; ctx.save(); ctx.globalAlpha = 1 - p; ctx.globalCompositeOperation = 'lighter';
      const r = e.radius * (0.6 + p * 0.7), g = ctx.createRadialGradient(e.x, e.y - 20, 10, e.x, e.y - 20, r);
      g.addColorStop(0, '#fffbe0'); g.addColorStop(0.35, '#ffb347'); g.addColorStop(0.75, '#ff3d1a'); g.addColorStop(1, '#ff000000');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y - 20, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (e.type === 'xp') {   // XP do abate (16/12/2026): azul-bebê, mesmo tamanho do dano, acima dele
      ctx.globalAlpha = Math.max(0, 1 - age / 1.5); ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#9fd8ff'; ctx.strokeStyle = '#102236'; ctx.lineWidth = 3;
      const text = '+' + e.amount.toLocaleString('pt-BR') + ' XP', y = e.y - 58 - age * 25;
      ctx.strokeText(text, e.x, y); ctx.fillText(text, e.x, y); ctx.globalAlpha = 1;
    } else if (e.type === 'forja') {   // Forja (16/12/2026): efeito do tier que disparou, acima do número de dano
      const pos = renderPositions.get(e.targetId) ?? { x:e.x, y:e.y + 20 };
      if (usaVfxForja(e) && pref.particulas && !pref.reduzirAnimacoes && desenharVfxForja(ctx, e, pos, age)) continue;
      ctx.globalAlpha = Math.max(0, 1 - age / 1.5); ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = { arma: '#ff9a3d', peito: '#8fe3ff', cabeca: '#d9a6ff', selo: '#5dff8a' }[e.efeito] ?? '#ffd45a'; ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 3;
      const y = pos.y - 96 - age * 25;
      ctx.strokeText(e.texto, pos.x, y); ctx.fillText(e.texto, pos.x, y); ctx.globalAlpha = 1;
    } else if (['damage', 'heal', 'level'].includes(e.type)) {
      ctx.globalAlpha = Math.max(0, 1 - age / 1.5); ctx.font = e.type === 'level' ? 'bold 18px monospace' : e.fatal ? 'bold 22px monospace' : e.critico ? 'bold 18px monospace' : 'bold 14px monospace';   // golpe fatal da Forja: número maior e vermelho ctx.textAlign = 'center';
      ctx.fillStyle = e.fatal ? '#ff3b30' : e.critico ? '#ff9a3c' : e.roubo === 'vida' ? '#ffe14d' : e.roubo === 'ki' ? '#2f5bff' : e.type === 'damage' ? '#ffe2b0' : e.type === 'level' ? '#f3d76d' : '#b7ec9d'; ctx.strokeStyle = '#182522'; ctx.lineWidth = 3;
      const text = e.type === 'damage' ? '-' + e.amount : e.type === 'level' ? 'NÍVEL ' + e.level : e.text;
      ctx.strokeText(text, e.x, e.y - 40 - age * 25); ctx.fillText(text, e.x, e.y - 40 - age * 25); ctx.globalAlpha = 1;
    }
  }
}
// Marcadores do minimapa com contorno preto e borda branca: aparecem em qualquer fundo
// (areia, mata, água, terra vermelha). O jogador usa magenta, cor que o mapa não tem e que
// não se confunde com os mobs (vermelho/laranja); outros jogadores, azul-claro e menores.
function miniMarker(x, y, r, color) {
  mctx.beginPath(); mctx.arc(x, y, r + 2, 0, Math.PI * 2); mctx.fillStyle = '#000'; mctx.fill();
  mctx.beginPath(); mctx.arc(x, y, r + 1, 0, Math.PI * 2); mctx.fillStyle = '#fff'; mctx.fill();
  mctx.beginPath(); mctx.arc(x, y, r, 0, Math.PI * 2); mctx.fillStyle = color; mctx.fill();
}
// Jogador: anel pulsando (chama o olho numa olhada rápida), seta para onde está virado e o marcador.
function drawMiniSelf(x, y, facing, personagem) {
  const pulse = (performance.now() / 1100) % 1;
  mctx.beginPath(); mctx.arc(x, y, 6 + pulse * 9, 0, Math.PI * 2);
  mctx.strokeStyle = `rgba(255, 43, 214, ${0.9 * (1 - pulse)})`; mctx.lineWidth = 2.5; mctx.stroke();
  const a = Math.atan2(facing?.y || 1, facing?.x || 0), tip = (d, da) => [x + Math.cos(a + da) * d, y + Math.sin(a + da) * d];
  mctx.beginPath(); mctx.moveTo(...tip(11, 0)); mctx.lineTo(...tip(6, 0.75)); mctx.lineTo(...tip(6, -0.75)); mctx.closePath();
  mctx.fillStyle = '#fff'; mctx.fill(); mctx.strokeStyle = '#000'; mctx.lineWidth = 1.5; mctx.stroke();
  if (!desenharCabecaMinimapa(mctx, personagem, x, y, 16, true)) miniMarker(x, y, 4, '#ff2bd6');
}
// Chefe: halo dourado pulsando, para achar de longe, e a bolinha dourada com o mesmo contorno dos outros marcadores.
function drawMiniChefe(x, y) {
  const pulse = (performance.now() / 1300) % 1;
  mctx.beginPath(); mctx.arc(x, y, 7 + pulse * 9, 0, Math.PI * 2);
  mctx.strokeStyle = `rgba(255, 205, 60, ${0.85 * (1 - pulse)})`; mctx.lineWidth = 2; mctx.stroke();
  miniMarker(x, y, 6, '#ffc83a');
}
function drawMiniPortal(x, y) {
  const image = art.nuvemTeleport;
  if (!image?.complete || !image.naturalWidth) { miniMarker(x, y, 3, '#62c7ff'); return; }
  const frame = Math.floor(performance.now() / 100) % 16;
  mctx.save(); mctx.imageSmoothingEnabled = true; mctx.imageSmoothingQuality = 'high';
  mctx.drawImage(image, frame % 4 * 443, Math.floor(frame / 4) * 221, 443, 221, x - 8, y - 5, 16, 10);
  mctx.restore();
}
function drawMiniTooltip(texto, x, y, mapW, mapH) {
  mctx.save(); mctx.font = 'bold 10px system-ui, -apple-system, sans-serif'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
  const maxW = Math.max(30, Math.min(150, mapW - 8)); let label = String(texto || '');
  while (label.length > 3 && mctx.measureText(label).width > maxW - 12) label = label.slice(0, -2) + '…';
  const w = Math.min(maxW, mctx.measureText(label).width + 12), h = 18;
  const bx = Math.max(4, Math.min(mapW - w - 4, x - w / 2)), by = Math.max(2, Math.min(mapH - h - 2, y - h - 7));
  mctx.fillStyle = '#07101eee'; mctx.strokeStyle = '#f4cf6a'; mctx.lineWidth = 1;
  mctx.beginPath(); mctx.roundRect(bx, by, w, h, 4); mctx.fill(); mctx.stroke();
  mctx.fillStyle = '#fff'; mctx.fillText(label, bx + w / 2, by + h / 2, maxW - 8); mctx.restore();
}
// Minimapa da região em volta do jogador (decisão do Pedro, 29/10): mostra um pedaço do mundo
// centrado nele, preso às bordas do mapa; mobs, outros jogadores e o que a câmera vê, no mesmo recorte.
function drawMinimap(world = PLANETS.namek, area = null) {
  if (!mctx) return; // sem minimapa na página
  const mapW = mini.width, mapH = mini.height, self = snapshot.players.find(p => p.id === playerId);
  // Preso à área fechada, como a câmera: o minimapa mostra só onde dá para ir.
  if (centroMini && (centroMini.planet !== snapshot.planet || centroMini.area !== snapshot.area)) centroMini = null;
  const vista = vistaMinimapa(world, area, centroMini || self, mapW, mapH, zoomMini);
  vistaMini = { ...vista, planet: snapshot.planet, area: snapshot.area };
  const { x: ox, y: oy, w: vw, h: vh } = vista;
  const sx = mapW / vw, sy = mapH / vh, X = x => (x - ox) * sx, Y = y => (y - oy) * sy;
  mctx.fillStyle = world.fundo || '#4f8a3a'; mctx.fillRect(0, 0, mapW, mapH);
  const solo = world.solo && soloDe(world, snapshot.area);
  if (solo?.complete && solo.naturalWidth) {
    const r = solo.rect || { x: 0, y: 0, w: world.w, h: world.h };
    const kx = solo.naturalWidth / r.w, ky = solo.naturalHeight / r.h;
    mctx.imageSmoothingEnabled = true;
    mctx.drawImage(solo, (ox - r.x) * kx, (oy - r.y) * ky, vw * kx, vh * ky, 0, 0, mapW, mapH);
    const adormecida = lavaAdormecidaDosCampos(world);
    if (adormecida?.complete && adormecida.naturalWidth) { const a = adormecida.rect;
      mctx.drawImage(adormecida, (a.x - ox) * sx, (a.y - oy) * sy, a.w * sx, a.h * sy); }
  }
  if (world.id === 'terra') desenharMinimapaDepot(mctx, X, Y, sx, sy, postosOcupados(), snapshot.self?.postoDepot);
  const hoveraveis = [];
  for (const o of portaisAqui()) { const x = X(o.x), y = Y(o.y); drawMiniPortal(x, y); hoveraveis.push({ x, y, raio: 9, texto: destinosDoPortal(o) }); }
  for (const mob of snapshot.mobs) {
    if (mob.chefe) continue;   // chefes vêm depois, por cima, em dourado
    const x = X(mob.x), y = Y(mob.y);
    if (!desenharCabecaMinimapa(mctx, mob, x, y, grande(mob) ? 15 : 13)) miniMarker(x, y, grande(mob) ? 4 : 3, grande(mob) ? '#ff9369' : '#d96049');
    hoveraveis.push({ x, y, raio: 7, texto: mob.name || 'Criatura' });
  }
  // Chefe vivo vira bolinha dourada por cima dos mobs (pedido do Pedro, 16/12/2026): nas hunts grandes ele se
  // perdia entre as cabecinhas. Só chefe vivo vem no snapshot, então morto ou ainda não sorteado não aparece.
  for (const mob of snapshot.mobs) if (mob.chefe) {
    const x = X(mob.x), y = Y(mob.y); drawMiniChefe(x, y);
    hoveraveis.push({ x, y, raio: 9, texto: mob.name || 'Chefe' });
  }
  for (const p of snapshot.players) if (p.id !== playerId) {
    const x = X(p.x), y = Y(p.y);
    if (!desenharCabecaMinimapa(mctx, p, x, y, 14, true)) miniMarker(x, y, 2.5, '#5fd8ff');
    hoveraveis.push({ x, y, raio: 7, texto: p.name || 'Jogador' });
  }
  if (snapshot.planet === 'terra' && snapshot.area == null) for (const npc of npcPontosTerra()) {
    const x = X(npc.x), y = Y(npc.y); desenharNpcMini(npc, x, y);
    hoveraveis.push({ x, y, raio: 10, texto: `${npc.nome} · ${npc.funcao}` });
  }
  if (snapshot.planet === 'terra' && snapshot.area == null) {
    hoveraveis.push({ x: X((AREA_DEPOT.x0 + AREA_DEPOT.x1) / 2), y: Y((AREA_DEPOT.y0 + AREA_DEPOT.y1) / 2), raio: 26, texto: AREA_DEPOT.nome });
  }
  mctx.strokeStyle = '#fff0c488'; mctx.lineWidth = 1; mctx.strokeRect(X(camera.x), Y(camera.y), width / camera.scale * sx, height / camera.scale * sy);
  if (self) {
    const x = X(self.x), y = Y(self.y); drawMiniSelf(x, y, self.facing, self);
    hoveraveis.push({ x, y, raio: 7, texto: self.name || 'Você' });
  }
  if (ponteiroMini) {
    const caixa = caixaConteudoMinimapa(mini.getBoundingClientRect(), mini);
    if (caixa?.width > 0 && caixa?.height > 0) {
      const px = (ponteiroMini.x - caixa.left) / caixa.width * mapW, py = (ponteiroMini.y - caixa.top) / caixa.height * mapH;
      const alvo = hoveraveis.map(o => ({ ...o, distancia: Math.hypot(o.x - px, o.y - py) }))
        .filter(o => o.distancia <= o.raio).sort((a, b) => a.distancia - b.distancia)[0];
      if (alvo) drawMiniTooltip(alvo.texto, alvo.x, alvo.y, mapW, mapH);
    }
  }
  if (destinoMini && destinoMini.planet === snapshot.planet && destinoMini.area === snapshot.area) {
    const idade = (performance.now() - destinoMini.em) / 1000;
    if (idade < 1.2) {
      mctx.save(); mctx.globalAlpha = 1 - idade / 1.2; mctx.strokeStyle = '#7dff9e'; mctx.lineWidth = 2;
      mctx.beginPath(); mctx.arc(X(destinoMini.x), Y(destinoMini.y), 5 + idade * 12, 0, Math.PI * 2); mctx.stroke(); mctx.restore();
    } else destinoMini = null;
  }
}
// Portais do lugar onde o jogador está. Cor e texto pelo destino: portal de uma hunt leva a cor dela;
// portal com vários destinos (saída de hunt) e o caminho Terra ↔ Vila ficam azuis.
const portaisAqui = () => portaisNoLugar(snapshot.planet,snapshot.area,snapshot.self?.salaTreino?.retorno ?? snapshot.self?.salaSelo?.retorno);
const corDoPortal = o => o.destinos.length === 1 ? COR_DESTINO[o.destinos[0]] : COR_DESTINO.saida;
function textoDoPortal(o) {
  if (o.destinos[0] === SALA_TREINO.id) return SALA_TREINO.name;
  if (o.planet === SALA_TREINO.planet) return 'Saída · ' + lugar(o.destinos[0]).name;
  if (o.planet === 'terra') return 'Planetas';
  if (o.destinos.length > 1) return 'Saída';
  const d = lugar(o.destinos[0]);
  const nome = d.planet !== snapshot.planet ? PLANETS[d.planet].name : d.name;
  if (!d.nivel) return nome;
  const separador = o.area === 'terra-hub' ? '\n' : ' · ';
  return nome + separador + 'Nv. ' + d.nivel[0] + '–' + d.nivel[1];
}
function destinosDoPortal(o) {
  return o.destinos.map(id => {
    if (id === 'terra') return 'Terra';
    const d = lugar(id), nome = d.planet !== snapshot.planet ? PLANETS[d.planet].name : d.name;
    return (id === SALA_TREINO.id ? d.name : nome) + (d.nivel ? ' · Nv. ' + d.nivel[0] + '–' + d.nivel[1] : '');
  }).join(' / ');
}
// Encostar no portal abre a janela de destinos uma vez; só abre de novo depois de sair do círculo
// (quem chega por um portal aparece fora dele, e fechar a janela não faz ela voltar parada ali).
// Com a caça automática ligada não abre: passar por cima da saída perseguindo um mob não é querer sair.
let portalEncostado = null;
function verificarPortal(pos) {
  if (transicaoTeleport.ativa) return;
  const o = portaisAqui().find(o => Math.hypot(o.x - pos.x, o.y - pos.y) <= RAIO_PORTAL);
  if (o && o.id !== portalEncostado && !snapshot.self?.autoHunt && !document.querySelector('dialog[open]:not(.mochila):not(.auto-hunt-panel):not(.bestiario)')) { keys.clear(); touchVector = { x: 0, y: 0 }; sendInput(); abrirPortal(o); }
  portalEncostado = o ? o.id : null;
}

// Ordem de desenho de um personagem: pela posição dos pés, mas quem pisa à frente da curva da base
// de uma casa (nas laterais a base sobe) vai na frente dela, mesmo acima da linha da base.
// Vulcão: a profundidade dele é o ponto mais baixo do pé, mas quem está ao lado, abaixo da borda da encosta naquela
// coluna, está na frente (relato do Pedro, 05/11: "entrando debaixo do vulcão").
function frenteDoVulcao(o, x, escala) {
  const f = o.frente, i = Math.round((x / escala - f.x0) / f.passo);
  return i >= 0 && i < f.y.length && f.y[i] != null ? f.y[i] * escala : null;
}
function profundidade(pos, casas, escala = 1, vulcoes = []) {
  let y = pos.y;
  for (const o of vulcoes) if (pos.y < o.y * escala) { const f = frenteDoVulcao(o, pos.x, escala); if (f !== null && pos.y >= f) y = Math.max(y, o.y * escala + 0.01); }
  for (const c of casas) if (pos.y < c.y) { const f = frenteDaCasa(c, pos.x); if (f !== null && pos.y >= f) y = Math.max(y, c.y + 0.01); }
  return y;
}
// Lua de Sangue (etapa 1, 22/12/2026): fora dela a lava dos Campos de Lava fica adormecida (crosta escura) e os vulcões
// apagados. A lava adormecida é uma camada por cima do solo (recorte de 3322×2575 px a partir de 4870,1925 no solo de 8192),
// carregada só quando se está na hunt.
const LAVA_ADORMECIDA = { x: 4870, y: 1925, w: 3322, h: 2575 };
// Contador da Lua de Sangue ao lado do logo (22/12/2026): aparece em qualquer lugar enquanto a Lua vale para o jogador
// (item Lua Cheia ou a de todos) e some quando ela acaba. Só mexe no texto quando o segundo muda.
const timerLua = document.getElementById('luaDeSangueTimer'), textoTimerLua = timerLua?.querySelector('strong');
let segundoTimerLua = -1;
function atualizarTimerLua(restanteMs) {
  if (!timerLua) return;
  const s = Math.max(0, Math.ceil(restanteMs / 1000));
  if (s === segundoTimerLua) return; segundoTimerLua = s;
  timerLua.hidden = s <= 0; if (s <= 0) return;
  textoTimerLua.textContent = Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
const camposDeLavaAdormecidos = () => snapshot?.planet === 'vegeta' && snapshot.area === LUA_DE_SANGUE.area && !(snapshot.self?.luaDeSangue > 0);
function lavaAdormecidaDosCampos(world) {
  if (world.id !== 'vegeta' || !camposDeLavaAdormecidos()) return null;
  const img = lavaAdormecidaCamposLava(), k = world.escala / VEGETA_OBJETOS_ESCALA, a = LAVA_ADORMECIDA;
  if (!img.rect) img.rect = { x: a.x * k, y: a.y * k, w: a.w * k, h: a.h * k };
  return img;
}
// Recorte do solo do Vegeta desenhado de novo no mesmo lugar (px do solo de 8192 → mundo).
function drawObjetoVegeta(o, escala, alpha = 1) {
  const img = objetoVegeta(o.tipo === 'vulcao' && camposDeLavaAdormecidos() ? o.id + '-apagado' : o.id); if (!img.complete || !img.naturalWidth) return;
  const k = escala / VEGETA_OBJETOS_ESCALA, [x, y, w, h] = o.img;
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.drawImage(img, x * k, y * k, w * k, h * k);
  if (alpha < 1) ctx.globalAlpha = 1;
}
// Sempre cobre os inimigos; a direção decide a profundidade em relação ao lançador.
function desenharKameSobreInimigos(efeito, tempo, lancador, pos) {
  const recompor = lancador && pos ? () => drawPlayer(lancador, pos, tempo, true) : null;
  desenharKameComProfundidade(ctx, efeito, tempo, recompor);
}
function frame(now) {
  const transicao = transicaoEntrada || transicaoTeleport;
  const preparo = mapaEmPreparo;
  const desenharDestinoCoberto = transicao.cobreMundo && transicao.podeDesenharDestino
    && preparo?.decodificado && !preparo.desenhado
    && (!preparo.solo || solosJaDesenhados.has(preparo.solo) || transicao.emCarregamento);
  if (transicao.cobreMundo && !desenharDestinoCoberto) {
    requestAnimationFrame(frame);
    return;
  }
  const fps=snapshot?.self?.preferencias?.fps||60;
  if(now-lastFrame<1000/fps-.5){requestAnimationFrame(frame);return;}
  const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height); ctx.imageSmoothingEnabled = false;
  if (!snapshot) {
    ctx.fillStyle = '#2f4a3b'; ctx.fillRect(0, 0, width, height); ctx.fillStyle = '#9db78f'; ctx.font = '14px monospace'; ctx.textAlign = 'center'; ctx.fillText('PREPARANDO O MUNDO', width / 2, height / 2); requestAnimationFrame(frame); return;
  }
  const time = snapshot.time + Math.min(0.2, (now - receivedAt) / 1000);
  // Planeta de hunt tem solo desenhado, áreas, casas, mercador e decoração; a Terra (lobby) é um gramado.
  const world = PLANETS[snapshot.planet] || PLANETS.namek, comSolo = Boolean(world.solo), aquiNoPlaneta = o => o.planet === world.id;
  const prediosTerra = world.id === 'terra' ? PREDIOS_TERRA : [];
  const casas = HOUSES.filter(aquiNoPlaneta), mercadores = MERCADORES.filter(m => aquiNoPlaneta(m) && !m.predio);
  const vulcoesAqui = world.id === 'vegeta' ? VEGETA_OBJETOS.filter(o => o.tipo === 'vulcao') : [];
  const self = snapshot.players.find(p => p.id === playerId);
  const clonesBoo = snapshot.clonesBoo || [], efeitosBoo = snapshot.efeitosBoo || [];
  for (const entity of [...snapshot.players, ...snapshot.mobs, ...clonesBoo]) {
    if (entity.id === playerId) {
      const iv = inputVector();
      // Só prevemos quando o movimento é do próprio input (WASD/toque) e o servidor não está no
      // comando (dash, carga de ki, morte, clique-para-andar e caça automática mandam iv = 0).
      const prevendo = !entity.dead && !entity.dashing && !entity.charge && (iv.x || iv.y);
      if (prevendo) {
        const vel = snapshot.self?.velocidadeMovimento || 175, bloqueado = bloqueioDePosto(postosOcupados());
        if (!preditoSelf) preditoSelf = { x: entity.x, y: entity.y };
        // Integra a predição a partir dela mesma (contínua) com a regra de passo do servidor.
        [preditoSelf.x, preditoSelf.y] = deslocar(snapshot.planet, preditoSelf.x, preditoSelf.y, iv.x, iv.y, vel * dt, 15, snapshot.self?.area, false, bloqueado);
        // Reconcilia com o servidor extrapolado para "agora" (a posição dele é de alguns ms atrás).
        const el = Math.min(0.2, (now - receivedAt) / 1000);
        const [sx, sy] = deslocar(snapshot.planet, entity.x, entity.y, iv.x, iv.y, vel * el, 15, snapshot.self?.area, false, bloqueado);
        if (Math.hypot(sx - preditoSelf.x, sy - preditoSelf.y) > 150) { preditoSelf.x = sx; preditoSelf.y = sy; } // correção dura: teleporte, empurrão, portal
        else { const k = Math.min(1, dt * 8); preditoSelf.x += (sx - preditoSelf.x) * k; preditoSelf.y += (sy - preditoSelf.y) * k; }
        screenPosition({ ...entity, x: preditoSelf.x, y: preditoSelf.y }, dt);
      } else {
        // Parou de prever: deixa a posição do servidor voltar a mandar (sem salto, pois com o input
        // chegando rápido a posição dele fica coladinha de onde a predição parou).
        preditoSelf = null;
        screenPosition(entity, dt);
      }
    } else screenPosition(entity, dt);
  }
  const position = self ? renderPositions.get(self.id) : { x: world.w / 2, y: world.h / 2 };
  if (self && !self.dead && !snapshot.observacao) verificarPortal(position);
  const area = comSolo ? areaPorId(snapshot.area) : null;   // usada pelo minimapa
  // Câmera centralizada que para onde o desenho do mapa acaba (Pedro, 02/12/2026).
  camera = cameraView(position, width, height, zoom, retanguloDoDesenho(world, snapshot.area));
  ctx.fillStyle = world.fundo || '#10161c'; ctx.fillRect(0, 0, width, height);
  ctx.save(); ctx.scale(camera.scale, camera.scale); ctx.translate(-camera.x, -camera.y);
  // Decoração perto da tela (sombra no chão agora; o objeto entra na ordem de profundidade abaixo).
  const decoVisivel = comSolo ? DECORACAO.filter(d => d.planet === world.id && d.x > camera.x - 300 && d.x < camera.x + width / camera.scale + 300
    && d.y > camera.y - 100 && d.y < camera.y + height / camera.scale + 400) : [];
  const soloAtual = comSolo ? soloDe(world, snapshot.area) : null;
  if (comSolo) {
    if (drawGroundImage(ctx, soloAtual, world, camera, width, height)) {
      solosJaDesenhados.add(soloAtual);
      const adormecida = lavaAdormecidaDosCampos(world); if (adormecida) drawGroundImage(ctx, adormecida, world, camera, width, height);
      for (const c of casas) drawHouseGround(ctx, c);
      for (const m of mercadores) drawMarket(ctx, m);
    }
    else { ctx.fillStyle = world.fundo; ctx.fillRect(0, 0, world.w, world.h); } // solo ainda carregando
    const segura = zonaSeguraDaHunt(snapshot.area);
    if (segura) desenharRachaduras(ctx, segura, snapshot.area);
    if (world.id === 'terra') desenharPisoDepot(ctx, { x: camera.x, y: camera.y, w: width / camera.scale, h: height / camera.scale }, postosOcupados(), snapshot.self?.postoDepot);
    for (const o of portaisAqui()) drawPortal(ctx, o, time, corDoPortal(o), textoDoPortal(o), RAIO_PORTAL);
    if (snapshot.self?.fenda) desenharFenda(ctx, snapshot.self.fenda.x, snapshot.self.fenda.y, time);
    for (const d of decoVisivel) drawSombraDecoracao(ctx, d, DECORACAO_ESCALA);
    telegraphs(time);
    // Carga da bola negra: só um brilho ATRÁS do Oozaru (a bola negra já está na boca no desenho da folha) — a cabeça fica
    // à mostra durante toda a carga (Pedro, 06/11).
    for (const m of snapshot.mobs) if (m.telegraph?.kind === 'bolaNegra' && m.type !== 'cellSemiperfeito') cargaLaser(m, m.telegraph, time);
    // Rachadura da pancada no chão (imagem do Pedro), por baixo de todo mundo, sumindo aos poucos.
    for (const e of floating) if (e.type === 'pancada' && time >= e.at) rachadura(e, time - e.at);
    for (const l of snapshot.loot) {
      shadow(l.x, l.y, 7);
      const item = NOVOS_ITENS[l.item];
      let icone = lootIcones.get(l.item);
      if (item && !icone) {
        icone = new Image(); icone.src = item.icone; lootIcones.set(l.item, icone);
      }
      const y = l.y + Math.sin(time * 3) * 2;
      if (icone?.complete && icone.naturalWidth) {
        ctx.drawImage(icone, l.x - 8, y - 13, 16, 16);
      } else {
        ctx.fillStyle = l.item.startsWith('seed') ? '#a4cf72' : l.item === 'cristal-azul' ? '#83d2d3' : '#d7c8a3';
        ctx.fillRect(l.x - 5, y - 6, 10, 9);
        ctx.fillStyle = '#edf3c1'; ctx.fillRect(l.x - 2, l.y - 8, 4, 3);
      }
    }
  } else {
    if (areaPorId(snapshot.area)?.pvp) desenharPisoArena(ctx,world);
    else if (world.id === SALA_TREINO.planet) desenharPisoTreino(ctx,world,areaPorId(snapshot.area)?.name);
    else {
      ctx.fillStyle = '#5a8f3c'; ctx.fillRect(0, 0, world.w, world.h);
      ctx.strokeStyle = '#3c6428'; ctx.lineWidth = 12; ctx.strokeRect(0, 0, world.w, world.h);
    }
    for (const o of portaisAqui()) drawPortal(ctx, o, time, corDoPortal(o), textoDoPortal(o), RAIO_PORTAL);
    if (snapshot.self?.fenda) desenharFenda(ctx, snapshot.self.fenda.x, snapshot.self.fenda.y, time);
  }
  // Efeitos entram na mesma ordem de profundidade dos personagens e das casas.
  // Uma habilidade presa ao jogador usa os pés dele; projéteis e impactos usam
  // a própria posição. Assim, uma casa à frente também oculta a animação.
  const efeitosHabilidades = [];
  const adicionarEfeito = (pos, draw, camada = .02, extensaoAcima = 0) => {
    if (pos) efeitosHabilidades.push({ y: profundidade(pos, casas, world.escala, vulcoesAqui) + camada, draw, extensaoAcima });
  };
  const pref = snapshot.self?.preferencias || PADRAO_PREFERENCIAS;
  if (pref.particulas && !pref.reduzirAnimacoes) for (const morte of floating) {
    if (morte.type !== 'mobDeath') continue;
    const idade = (now - morte.observada) / 1000;
    if (idade < 0 || idade >= FUMACA_MORTE.duracao) continue;
    const mob = morte.corpo || { type:morte.mobTipo, forma:morte.forma, fenda:morte.fenda };
    const escala = mob.fenda === 'guardiao' ? FENDA.guardiao.escala : 1;
    const topo = topoDoMob(mob) * escala;
    const altura = topo - (mob.type in VOADORES ? ALTURA_DE_VOO * escala : 0);
    adicionarEfeito(morte.pos, () => {
      if (morte.corpo && idade < FUMACA_MORTE.ocultarCorpoEm) {
        ctx.save();
        ctx.globalAlpha *= Math.min(1, (FUMACA_MORTE.ocultarCorpoEm - idade) / .12);
        drawMob(morte.corpo, morte.pos, morte.at, false, true);
        ctx.restore();
      }
      desenharFumacaMorte(ctx, morte.pos, topo, altura, idade);
    }, .03, topo + altura);
  }
  if (pref.particulas && !pref.reduzirAnimacoes) for (const e of floating) {
    if (e.type !== 'punchAir') continue;
    const idade = time - e.at - e.atraso;
    if (idade < 0 || idade >= FUMACA_SOCO.duracao) continue;
    const altura = e.vocacao === 'boo' ? alturaBoo(e.forma) : e.vocacao === 'piccolo' ? ALTURA_PICCOLO : ALTURA_GOKU;
    adicionarEfeito(e, () => desenharFumacaSoco(ctx, e, altura, idade), e.dy < -.3 ? -.02 : .03, altura * 2);
  }
  const posicaoComMontaria = (p, pos, direcao, instante = time) => {
    const montado = p?.montaria && !p.dead && nimbusCarregada()
      ? geometriaNimbus({ ...p, facing: direcao }, pos, instante, { flutuar: !snapshot.self?.preferencias?.reduzirAnimacoes }) : null;
    return montado?.personagem || pos;
  };
  const posicaoMaoGalick = (p, pos, direcao, ateContato, instante) =>
    origemGalick(posicaoComMontaria(p, pos, direcao, instante), direcao, ateContato);
  const camadaGalick = direcao => direcao.y > .0001 ? .02 : -.02;
  for (const efeito of efeitosBoo) {
    if (efeito.tipo === SUPERNOVA_BOO.id) desenharEfeitoBoo(ctx, efeito, time);
    else adicionarEfeito(efeito, () => desenharEfeitoBoo(ctx, efeito, time), .04);
  }
  for (const p of snapshot.players) if (p.charge?.booTecnica) {
    const pos = renderPositions.get(p.id) || p;
    const local = p.charge.booTecnica === CLONES_BOO.id ? p.charge.origem : pos;
    adicionarEfeito(local, () => desenharCargaBoo(ctx, p.charge, pos, time), p.charge.booTecnica === CLONES_BOO.id ? 66 : .04);
  }
  for (const p of snapshot.players) {
    if (p.dead || !p.charge) continue;
    const carga=p.charge, pos=renderPositions.get(p.id) || p;
    if (carga.makankosappo && p.forma === ORANGE_PICCOLO) {
      const idade = time-carga.started;
      if (idade >= .12 && idade < MAKANKOSAPPO.carga-.14) {
        const corpo = posicaoComMontaria(p,pos,carga.direction);
        const testa = testaMakankosappoOrange(corpo,carga.direction);
        adicionarEfeito(pos,()=>desenharCargaMakankosappo(ctx,testa,idade),carga.direction.y<-.18 ? -.02 : .03);
      }
    } else if (carga.regeneracaoNamekuseijin) {
      adicionarEfeito(pos,()=>desenharRegeneracaoPiccolo(ctx,carga,time,posicaoComMontaria(p,pos,carga.direction)),.03);
    } else if (carga.granadaPiccolo) {
      const mao=carga.granadaPiccolo===LIGHT_GRENADE.id;
      const corpo=posicaoComMontaria(p,pos,carga.direction);
      const origem=mao ? maosLightGrenade(corpo,carga.direction,colunaGranadaPiccolo(carga,time),p.forma) : corpo;
      adicionarEfeito(pos,()=>desenharCargaGranadaPiccolo(ctx,carga,time,origem),mao && carga.direction.y<-.18 ? -.02 : .03);
    }
  }
  for (const e of snapshot.events || []) if (e.type==='granadaPiccoloImpacto') {
    if (time<e.at || time-e.at>=16*GRANADAS_PICCOLO[e.tecnica].impactoQuadro) continue;
    if (!snapshot.players.some(p=>p.id===e.playerId && !p.dead)) continue;
    adicionarEfeito({x:e.x,y:e.ordemY},()=>desenharImpactoGranadaPiccolo(ctx,e,time),.04);
  }
  for (const p of snapshot.players) if (p.charge && !p.charge.granadaPiccolo && !p.charge.booTecnica && !p.charge.chocolateBeam && !p.charge.booKi && !p.charge.booSoco && !p.charge.purificador && !p.charge.bigBangKame && !p.charge.piccoloBasico && !p.charge.makankosappo && !p.charge.mysticAttack && !p.charge.regeneracaoNamekuseijin) {
    const pos = renderPositions.get(p.id) || p;
    adicionarEfeito(pos, () => {
      const alvo = alvoNaTela(p.charge.targetId);
      if (p.charge.bigBangAttack) {
        const direcao = p.charge.direction;
        const coluna = colunaCargaBigBang(time, p.charge);
        const mao = maoBigBang(posicaoComMontaria(p, pos, direcao), direcao, coluna);
        const folga = avancoOrbeBigBang(direcao, coluna);
        desenharCargaBigBang(ctx, p.charge, time, { x: mao.x + folga.x, y: mao.y - mao.altura + folga.y });
      } else if (p.charge.finalFlash) {
        const origem = posicaoComMontaria(p, pos, p.charge.direction);
        const mao = maoVisualFinalFlash(origem, p.charge.direction, true);
        desenharFinalFlash(ctx, { ...p.charge, carga: true }, time, mao);
      } else if (p.charge.galick) {
        const origem = posicaoMaoGalick(p, pos, p.charge.direction);
        desenharGalick(ctx, { ...p.charge, ...origem, carga: true }, time);
      } else {
        const origem = origemKame(pos, p.charge.direction, alvo);
        desenharKameSobreInimigos({ ...p.charge, ...origem }, Math.min(Math.max(time, p.charge.started), p.charge.started + KAME.primeiroFeixe * KAME.quadro - .001), p, pos);
      }
    }, p.charge.galick || p.charge.finalFlash || p.charge.bigBangAttack ? camadaGalick(p.charge.direction) : .02);
  }
  for (const k of snapshot.kamehamehas || []) {
    const dono = snapshot.players.find(p => p.id === k.owner);
    const pos = renderPositions.get(k.owner);
    if (k.makankosappo) {
      const origem = posicaoComMontaria(dono, k.emissor, k.direction, k.started);
      const dedos = dedosMakankosappo(origem,k.direction,k.emissor.forma ?? dono?.forma);
      adicionarEfeito({ x:k.x, y:Math.min(k.y,k.fim?.y ?? k.y) }, () => desenharMakankosappo(ctx,k,time,dedos),.02);
      if (k.impacto) adicionarEfeito({ x:k.impacto.x, y:k.impacto.ordemY }, () => desenharImpactoMakankosappo(ctx,k.impacto,time),.04);
      continue;
    }
    if (k.finalFlash) {
      const origem = posicaoComMontaria(dono, k.emissor, k.direction, k.started);
      const mao = maoVisualFinalFlash(origem, k.direction);
      // A ponta e a explosão usam a mesma âncora interpolada e são desenhadas sobre o alvo.
      const pesAlvo = renderPositions.get(k.targetId) || k.impacto?.pesAlvo || k.pesAlvoPrevisto;
      adicionarEfeito(pesAlvo || pos || k, () => desenharFinalFlash(ctx, k, time, mao, pesAlvo));
      if (k.impacto) {
        adicionarEfeito(pesAlvo, () => desenharImpactoFinalFlash(ctx, k.impacto, time, pesAlvo), .03);
      }
      continue;
    }
    if (k.galick) {
      const emissor = k.emissor ?? pos;
      const mao = k.impacto ? posicaoMaoGalick(dono, k, k.direction, 0, k.impacto.started)
        : emissor && dono ? posicaoMaoGalick(dono, emissor, k.direction,
          Math.hypot(k.x - (k.emissor ?? dono).x, k.y - (k.emissor ?? dono).y), k.emissor ? k.started : time) : k;
      const posAlvo = renderPositions.get(k.targetId);
      const pesAlvo = k.impacto?.pesAlvo || posAlvo || k.pesAlvoPrevisto;
      adicionarEfeito(k.impacto ? pesAlvo || k : emissor || k, () => desenharGalick(ctx, k, time, mao, pesAlvo), camadaGalick(k.direction));
      if (k.impacto) adicionarEfeito(posAlvo || pesAlvo || k.impacto, () => desenharImpactoGalick(ctx, k.impacto, time, k.versao, pesAlvo), .03);
      continue;
    }
    adicionarEfeito(k.emissor ?? pos ?? k, () => {
      const alvo = alvoNaTela(k.targetId);
      const origem = pos && !k.emissor && !k.impacto ? origemKame(pos, k.direction, alvo) : null;
      desenharKameSobreInimigos(origem ? { ...k, ...origem } : k, time, dono, pos);
    });
  }
  // Kamehameha do Cell Perfeito com a arte do Galick Gun do Vegeta (Pedro, 18/12/2026): carga, raio e impacto.
  for (const m of snapshot.mobs) if (m.type === 'cellPerfeito' && m.telegraph?.kame) {
    const pes = renderPositions.get(m.id) || m, carga = efeitoCargaCell(pes, m.telegraph);
    adicionarEfeito(pes, () => desenharGalick(ctx, carga, time), camadaGalick(carga.direction));
  }
  for (const s of snapshot.projectiles || []) if (s.visual === 'kameCell') registrarFeixeCell(s);
  for (const f of feixesCell(time)) {
    const feixe = efeitoFeixeCell(f, renderPositions.get(f.alvoId), time); if (!feixe) continue;
    const { efeito, mao, pesAlvo } = feixe;
    adicionarEfeito(efeito.impacto ? pesAlvo : f.emissor, () => desenharGalick(ctx, efeito, time, mao, pesAlvo), camadaGalick(efeito.direction));
    if (efeito.impacto) adicionarEfeito(pesAlvo, () => desenharImpactoGalick(ctx, efeito.impacto, time, efeito.versao, pesAlvo), .03);
  }
  for (const g of snapshot.genkiCharges || []) {
    const dono = snapshot.players.find(p => p.id === g.owner);
    const referencia = renderPositions.get(g.owner) || g;
    adicionarEfeito(referencia, () => {
      let pos = referencia;
      if (dono?.montaria?.startsWith('nimbus') && !dono.dead && nimbusCarregada())
        pos = geometriaNimbus({ ...dono, facing: g.direction }, pos, time, { flutuar: !snapshot.self?.preferencias?.reduzirAnimacoes }).personagem;
      desenharGenki(ctx, 'carga', g, time, { ...pos, alturaCanalizacao: dono && !dono.transformed ? POSE_GENKI.alturaCanalizacao : 62 });
    });
  }
  for (const j of snapshot.players) if (j.ryuken) {
    const pos = renderPositions.get(j.id) || j;
    const corpo = posicaoComMontaria(j, pos, j.ryuken.direction);
    adicionarEfeito(pos, () => { desenharAuraRyuken(ctx, j, corpo, time); desenharLancamentoRyuken(ctx, j, corpo, time); });
  }
  for (const s of snapshot.projectiles) {
    if (s.kind==='granadaPiccolo') {
      const dono=snapshot.players.find(p=>p.id===s.owner);
      if (!dono || dono.dead) continue;
      const direcao=s.direcaoLancamento;
      const avanco=Math.min(s.restante,s.speed*Math.max(0,Math.min(.07,(now-receivedAt)/1000)));
      const pos={x:s.x+s.dx*avanco,y:s.y+s.dy*avanco};
      const corpo=posicaoComMontaria({...dono,montaria:s.montaria},s.emissor,direcao,s.started);
      const radial=s.tecnica===HELLZONE.id;
      const inicio=radial ? {x:corpo.x+s.dx*28,y:corpo.y-37+(s.dy<0 ? 0 : s.dy*18)} : maosLightGrenade(corpo,direcao,3,s.emissor.forma ?? dono?.forma);
      const fator=1-Math.min(1,Math.max(0,time-s.started)/(radial ? .13 : .20));
      const visual={x:pos.x+(inicio.x-s.emissor.x)*fator,y:pos.y-36+(inicio.y-s.emissor.y+36)*fator};
      adicionarEfeito(pos,()=>desenharVooGranadaPiccolo(ctx,s,time,visual),s.dy<-.18 ? -.02 : .03);
      continue;
    }
    if (s.kind === 'chocolateBeam') {
      const dono = snapshot.players.find(p => p.id === s.owner), alvo = alvoNaTela(s.targetId);
      if (!dono || dono.dead || !alvo) continue;
      const centro = renderPositions.get(alvo.id) || alvo;
      const pose = posicaoComMontaria(dono, s.origem, s.direction, s.started);
      const origem = pontaAntenaChocolate(pose, s.direction, s.forma, time - s.started);
      const destino = {x:centro.x,y:centro.y - topoDoMob(alvo) * .52,pes:centro,raio:alvo.raioContato ?? 19};
      adicionarEfeito(centro, () => desenharRaioChocolate(ctx, { ...s, snapshotEm: snapshot.time }, time, origem, destino));
      continue;
    }
    if (s.kind === 'purificador') {
      const pos = posicaoPurificador(s, (now - receivedAt) / 1000);
      // No impacto, o efeito acompanha o mob (se ainda vivo) e se centraliza no corpo dele.
      const mob = s.impactoEm !== undefined && alvoNaTela(s.alvoId);
      const pes = s.impactoEm === undefined ? pos : (mob && renderPositions.get(mob.id)) || s.pesAlvo;
      const altura = s.impactoEm === undefined ? 60 : topoDoMob(mob || { type: s.alvoTipo, forma: s.alvoForma });
      adicionarEfeito(pes, () => desenharPurificador(ctx, s, time, pes, altura), .03);
      continue;
    }
    if (s.kind === 'bigBangKame') {
      const pos = posicaoBigBangKame(s, (now - receivedAt) / 1000);
      // No impacto, o anel fica nos pés do mob (se ainda vivo, acompanha) e a explosão no meio do corpo dele.
      const mob = s.impactoEm !== undefined && alvoNaTela(s.alvoId);
      const pes = s.impactoEm === undefined ? pos : (mob && renderPositions.get(mob.id)) || s.pesAlvo;
      const altura = s.impactoEm === undefined ? 60 : topoDoMob(mob || { type: s.alvoTipo, forma: s.alvoForma });
      adicionarEfeito(pes, () => desenharBigBangKame(ctx, s, time, pes, altura), .03);
      continue;
    }
    if (s.kind === 'bigBangAttack') {
      const pos = posicaoBigBang(s, (now - receivedAt) / 1000);
      const profundidade = s.impactoEm === undefined ? s : s.pesAlvo;
      adicionarEfeito(profundidade, () => desenharBigBang(ctx, s, time, pos), .03);
      continue;
    }
    if (s.kind === 'ryuken') {
      const alvo = alvoNaTela(s.targetId);
      const contato = RYUKEN.colisao + Math.max(0,(alvo?.raioContato ?? 22)-22);
      const falta = alvo ? Math.hypot(alvo.x-s.x,alvo.y-RYUKEN.alturaAlvo-s.y)-contato : 0;
      const passo = Math.min(Math.max(0,falta),s.speed*Math.max(0,Math.min(.07,(now-receivedAt)/1000)));
      const pos = {x:s.x+s.dx*passo,y:s.y+s.dy*passo};
      const dono = snapshot.players.find(p => p.id===s.owner);
      const emissor = s.emissor;
      const corpo = emissor && posicaoComMontaria({...dono,montaria:emissor.montaria},emissor,emissor.direcao,s.started);
      const punho = corpo && punhoRyuken(corpo,emissor.direcao,emissor.forma);
      adicionarEfeito(pos,()=>desenharVooRyuken(ctx,s,time,pos,punho));
      continue;
    }
    const px = s.x + s.dx * s.speed * Math.min(0.07, (now - receivedAt) / 1000), py = s.y + s.dy * s.speed * Math.min(0.07, (now - receivedAt) / 1000);
    const alvo = s.kind === 'mobKiTarget' ? renderPositions.get(s.alvoId) : null;
    const distancia = alvo ? Math.hypot(alvo.x - s.x, alvo.y - s.y) : Infinity;
    const avanco = Math.min(s.speed * Math.min(.07, (now - receivedAt) / 1000), distancia);
    const pos = s.kind === 'mobKiTarget' ? { x: s.x + s.dx * avanco, y: s.y + s.dy * avanco } : { x: px, y: py };
    adicionarEfeito(pos, () => {
      // Chefes da Floresta do Sudeste (04/12/2026): Super Dodonpa (rosa), Kikoho (amarelo, maior) e Dodonpa do Tsuru
      // (amarelo, fino e rápido). Projéteis target, como os dos Androides.
      // Raio da Morte do Freeza 3ª Forma: arte do Pedro (09/12/2026), da ponta dos dedos ao peito do alvo.
      if (s.visual === CHUVA_RAIOS_MORTE.visual) { desenharVooRaioDaMorte(ctx, s, time, pos); return; }
      // Supernova do Freeza 3ª Forma: a bola sai de cima do dedo e desce até o peito do alvo enquanto voa.
      if (s.visual === SUPERNOVA_TERCEIRA.visual) {
        const d = SUPERNOVA_TERCEIRA.bola.final, f = Math.min(1, Math.max(0, (time - s.started) / Math.max(1e-3, (s.chegaEm ?? s.started + 1) - s.started)));
        const alto = DEDO_SUPERNOVA[2][1] + d * 0.45, fim = 32;
        bolaSupernovaTerceira(pos.x, pos.y - (alto + (fim - alto) * f), d, time); return;
      }
      const cores = CORES_ESPECIAIS_FLORESTA[s.visual];
      if (cores) {
        const x = pos.x, y = pos.y - 36, r = cores.raio * (1 + .12 * Math.sin(now / 60));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
        g.addColorStop(0, cores.nucleo); g.addColorStop(.3, cores.meio); g.addColorStop(.65, cores.borda); g.addColorStop(1, '#0000');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return;
      }
      // Saga dos Androides: rajada branca do C17 Infernal e Shocking Death Ball do Super C17 (projéteis target).
      if (s.visual === 'rajadaBranca' || s.visual === 'deathBall') {
        const bola = s.visual === 'deathBall', x = pos.x, y = pos.y - (bola ? 40 : 34), r = bola ? 17 : 9, pulso = 1 + .12 * Math.sin(now / 70);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4 * pulso);
        g.addColorStop(0, bola ? '#fff2f2' : '#ffffff'); g.addColorStop(.3, bola ? '#ff2a3c' : '#e6f4ff'); g.addColorStop(.65, bola ? '#b0002088' : '#9fd6ff66'); g.addColorStop(1, '#0000');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4 * pulso, 0, Math.PI * 2); ctx.fill();
        if (bola) { ctx.strokeStyle = '#ff6a7acc'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = now / 160 + i * 2.1; ctx.beginPath(); ctx.arc(x, y, r * (1.1 + .25 * i), a, a + 1.3); ctx.stroke(); } }
        ctx.restore(); return;
      }
      // Kamehameha do Cell: o raio com a arte do Goku é desenhado à parte (feixesCell), das mãos dele até o alvo.
      if (s.visual === 'kameCell' || s.kind === 'kameCell') { registrarFeixeCell(s); return; }
      let posVfx = pos;
      const emissor = s.emissorPiccolo ?? s.emissorBoo;
      if (emissor && time - s.started < .20) {
        const d = { x: s.dx, y: s.dy };
        const dono = snapshot.players.find(p => p.id === s.owner);
        const origem = posicaoComMontaria(dono, emissor, d, s.started);
        const palma = s.emissorPiccolo ? palmaRajadaPiccolo(origem, d, emissor.forma ?? dono?.forma) : palmaRajadaBoo(origem, d, emissor.forma);
        const fase = 1 - Math.max(0, time - s.started) / .20;
        if (palma) posVfx = { x: pos.x + (palma.x - emissor.x) * fase,
          y: pos.y + (palma.y + 28 - emissor.y) * fase };
      }
      // Mob alto (Cell Perfeito): o tiro comum sai da mão da folha de Ki, não da cintura.
      if (s.kind === 'mobKiTarget' && !s.visual) {
        const desvio = desvioTiroMob(snapshot.mobs.find(m => m.id === s.owner)?.type, s, time);
        if (desvio) posVfx = { x: posVfx.x + desvio.x, y: posVfx.y + desvio.y };
      }
      if ((s.kind === 'ki' || s.kind === 'mobKiTarget') && desenharProjetilMob(ctx, s, posVfx, time, camera.scale)) return;
      if (s.kind === 'deathbeam') { ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#d65cffaa'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(px - s.dx * 70, py - 30 - s.dy * 70); ctx.lineTo(px, py - 30); ctx.stroke(); ctx.strokeStyle = '#fff3ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px - s.dx * 70, py - 30 - s.dy * 70); ctx.lineTo(px, py - 30); ctx.stroke(); ctx.restore(); return; }
      if (s.kind === 'genki') desenharGenki(ctx, 'voo', s, time, pos);
      else { ctx.strokeStyle = s.ownerType === 'player' ? '#b7edff' : '#f3ba8d'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - s.dx * 12, py - s.dy * 12); ctx.lineTo(px, py); ctx.stroke(); ctx.lineCap = 'butt'; }
    });
  }
  for (const g of snapshot.genkiExplosions || []) adicionarEfeito(g, () => desenharGenki(ctx, 'explosao', g, time));
  // Explosão da Supernova do Freeza 3ª Forma: arte do Pedro (10/12/2026), no ponto onde a bola acertou.
  for (const e of snapshot.events || []) if (e.type === 'impactoSupernovaTerceira' && time >= e.at && time - e.at < EXPLOSAO_SUPERNOVA_TERCEIRA.duracao)
    adicionarEfeito(e, () => desenharExplosaoSupernovaTerceira(ctx, e, time, e), .05);
  for (const e of snapshot.events || []) if (e.type === 'impactoRaioMorte' && time >= e.at && time - e.at < IMPACTO_RAIO_MORTE.duracao) {
    const mob = snapshot.mobs.find(m => m.id === e.alvoId), pes = renderPositions.get(e.alvoId) || e;
    adicionarEfeito(pes, () => desenharImpactoRaioDaMorte(ctx, e, time, pes, mob ? topoDoMob(mob) : 70), .03);
  }
  for (const e of snapshot.ryukenExplosoes || []) adicionarEfeito(e, () => desenharImpactoRyuken(ctx, e, time), -.02, ALTURA_IMPACTO_RYUKEN);
  // Oclusão dos objetos do Vegeta: o jogador está ATRÁS do objeto quando o objeto desenha por cima dele
  // (base do objeto mais pra baixo que a profundidade do jogador) E os pés do jogador caem dentro da
  // silhueta do recorte. Nesse caso o objeto fica translúcido (fade suave) para o personagem aparecer.
  const spSelf = self && !self.dead ? renderPositions.get(self.id) : null;
  const pDepthSelf = spSelf ? profundidade(spSelf, casas, world.escala, vulcoesAqui) : -Infinity;
  const kObjVegeta = world.escala / VEGETA_OBJETOS_ESCALA;
  const objOcluindoJogador = o => {
    if (!spSelf || o.y * world.escala <= pDepthSelf) return false;
    const [ix, iy, iw, ih] = o.img, l = ix * kObjVegeta, t = iy * kObjVegeta;
    return spSelf.x >= l && spSelf.x <= l + iw * kObjVegeta && spSelf.y >= t && spSelf.y <= t + ih * kObjVegeta;
  };
  const alphaObjetoVegeta = o => {
    const alvo = objOcluindoJogador(o) ? 0.4 : 1, atual = fadeObjetos.get(o.id) ?? 1;
    const a = atual + (alvo - atual) * Math.min(1, dt * 12); // ~0,1s para transicionar
    fadeObjetos.set(o.id, a); return a;
  };
  const drawables = [
    ...(comSolo ? OBSTACLES.filter(aquiNoPlaneta).map(o => ({ y: o.y, draw: () => { if (o.type === 'tree') { shadow(o.x, o.y, o.r); if (!drawTree(ctx, o)) ctx.drawImage(sprites.tree, o.x - 61, o.y - 116, 122, 130); } else if (!drawRock(ctx, o)) { shadow(o.x, o.y, o.r); ctx.drawImage(sprites.rock, o.x - o.r, o.y - o.r * 1.15, o.r * 2, o.r * 1.7); } } })) : []),
    ...mercadores.map(m => ({ y: m.y, draw: () => drawVendor(ctx, m) })),
    // Árvores, arbustos e pedras: só os que estão perto da tela entram na ordem de profundidade.
    ...(comSolo ? decoVisivel.map(d => ({ y: d.y, draw: () => drawDecoracao(ctx, d, DECORACAO_ESCALA) })) : []),
    // Árvores e cristais do Vegeta (recortados do solo): entram pela base, como as casas.
    ...(world.id === 'vegeta' ? VEGETA_OBJETOS.map(o => ({ y: o.y * world.escala, draw: () => drawObjetoVegeta(o, world.escala, alphaObjetoVegeta(o)) })) : []),
    // Casas entram na ordem de profundidade pela base: quem está acima da base passa por trás.
    ...casas.map(c => ({ y: c.y, draw: () => drawHouse(ctx, c) })),
    ...prediosTerra.map(p => ({ y: p.y, draw: () => { desenharPredioTerra(ctx, p, renderPositions.get(self?.id)); for (const e of p.estaticos || []) desenharNpcEstatico(ctx, e); if (p.npcPos) desenharNpcTerra(ctx, p, time, renderPositions.get(self?.id)); } })),
    ...snapshot.players.filter(personagemVisivel).map(p => ({ y: profundidade(renderPositions.get(p.id), casas, world.escala, vulcoesAqui), draw: () => drawPlayer(p, renderPositions.get(p.id), time) })),
    ...snapshot.mobs.map(m => ({ y: profundidade(renderPositions.get(m.id), casas, world.escala, vulcoesAqui), draw: () => drawMob(m, renderPositions.get(m.id), time) })),
    // Fenda Dimensional: o mob que virou fenda flutua translúcido em cima dela.
    ...(snapshot.self?.fenda ? [{ y: snapshot.self.fenda.y, draw: () => { const f = snapshot.self.fenda; drawMob({ id: 'fenda', type: f.type, hp: 1, maxHp: 1, moving: false, strike: null }, { x: f.x, y: f.y - 8 + Math.sin(time * 2) * 3, facing: { x: 0, y: 1 }, travelled: 0 }, time, true); } }] : []),
    ...clonesBoo.filter(c => time > c.revealAt).map(c => {
      const pos = renderPositions.get(c.id) || c;
      return { y: profundidade(pos, casas, world.escala, vulcoesAqui), draw: () => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (time - c.revealAt) / (c.activeAt - c.revealAt));
        const decorrido = time - (c.strikeStarted ?? -Infinity);
        drawBoo(ctx, c, pos, time, decorrido >= 0 && decorrido < .36 ? decorrido / .36 : null);
        if (time >= c.activeAt) placa(pos.x, pos.y - 83, 'Clone do Boo', c.hp, c.maxHp, '#bb95ff');
        ctx.restore();
      } };
    }),
    ...efeitosHabilidades
  ].sort((a, b) => a.y - b.y);
  for (const d of drawables) if (d.y > camera.y - 150 && d.y < camera.y + height / camera.scale + Math.max(350,d.extensaoAcima ?? 0)) d.draw();
  if (world.id === 'terra') for (const npc of npcPontosTerra()) desenharBalaoNpc(ctx, npc, position);
  for (const m of snapshot.mobs) if (m.telegraph?.kind === 'supernova') bolaSupernova(m, m.telegraph, time);
  for (const m of snapshot.mobs) if (m.telegraph?.supernovaTerceira) cargaSupernovaTerceira(m, m.telegraph, time);
  for (const m of snapshot.mobs) if (m.telegraph?.kind === 'bolaNegra') bolaNegra(m, m.telegraph, time);
  effects(time);
  const contato = { planet: world.id, area: snapshot.area ?? null, camera, largura: width, altura: height, eu: self && position, mouse: mouseMundo };
  desenharContato(ctx, contato);
  const guia = tutorial?.alvoMapa();
  ctx.restore();
  // Lua de Sangue: tom vermelho, bordas escuras, brasas e cinzas só nos Campos de Lava com o evento ativo.
  atualizarTimerLua(snapshot.self?.luaDeSangue > 0 ? snapshot.self.luaDeSangue - (now - receivedAt) : 0);
  desenharClimaLuaDeSangue(ctx, { ativa: snapshot.planet === 'vegeta' && snapshot.area === LUA_DE_SANGUE.area && snapshot.self?.luaDeSangue > 0, largura: width, altura: height, camera, dt, tempo: now / 1000 });
  for (const [id, fala] of falasLocais) {
    const jogador = snapshot.players.find(p => p.id === id && !p.invisivel && !p.observador);
    const idade = time - fala.at;
    if (!jogador || idade >= DURACAO_FALA_LOCAL) {
      falasLocais.delete(id);
      continue;
    }
    const pos = renderPositions.get(id) || jogador;
    const pe = posicaoComMontaria(jogador, pos, pos.facing);
    const x = (pe.x - camera.x) * camera.scale, y = (pe.y - 120 - camera.y) * camera.scale;
    if (idade >= 0 && x >= 0 && x <= width && y >= 0 && y <= height) desenharFalaLocal(ctx, fala, x, y, width);
  }
  legendaContato(ctx, contato);
  if (guia) {
    const x = (guia.x - camera.x) * camera.scale, y = (guia.y - camera.y) * camera.scale;
    const sx = Math.max(27, Math.min(width - 27, x)), sy = Math.max(90, Math.min(height - 135, y - 48));
    ctx.save();ctx.translate(sx,sy);ctx.rotate(x===sx&&y-48===sy ? Math.PI/2 : Math.atan2(y-sy,x-sx));
    ctx.font='bold 29px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#ffd064';ctx.strokeStyle='#251704';ctx.lineWidth=5;
    ctx.strokeText(guia.texto,0,0);ctx.fillText(guia.texto,0,0);ctx.restore();
  }
  if (desenharDestinoCoberto || ++miniTick % 4 === 0) drawMinimap(world, area);
  if (desenharDestinoCoberto && preparo.solo === soloAtual && preparo.planeta === world.id && preparo.area === snapshot.area)
    preparo.desenhado = true;
  requestAnimationFrame(frame);
}
carregarProjetilMob();
resize(); requestAnimationFrame(frame);
entrada=montarEntrada({entrarNoMundo,sairDoMundo,ajustarAudio:p=>trilhaSonora.configurar(p),preferenciasAudio:()=>trilhaSonora.preferencias});
tutorial=instalarTutorial({entrada,liberarTeclas:()=>{keys.clear();touchVector={x:0,y:0};sendInput();}});
window.addEventListener('pageshow',e=>{if(e.persisted)entrada.voltar();});
