import { custoTreinado, fatorFormaTreinada, fatorTreinamento } from '../tecnicas/treinamento-config.mjs';
import { podeRedistribuir } from '../tecnicas/treinamento.mjs';
import { registrarAbateChefeRaro } from '../sistemas/progresso-chefes-raros.mjs';
import { registrarAbateCacador } from '../sistemas/progresso-cacador.mjs';
import { registrarAbateBestiario } from '../sistemas/progresso-bestiario.mjs';
import { aceitarTask, chefesTaskPendentes, objetivoTaskCumprido, registrarAbateTask, registrarChefeDaTask } from '../sistemas/tasks-hunt.mjs';
import {registrarAtividadePasse} from '../sistemas/battle-pass.mjs';
import {bonusDaily,resumoDaily} from '../sistemas/daily-reward.mjs';
import { acaoPrey, bonusPrey, estadoPrey, garantirPrey, passarTempoPrey } from '../sistemas/prey.mjs';
import { PREY } from '../sistemas/prey-config.mjs';
import { aplicarCabeca, chanceEfeito, EFEITOS_FORJA } from '../sistemas/forja-efeitos.mjs';
import {bonusBoss, lootElegivelBoss, spawnElegivelBoss} from '../sistemas/bosstiario.mjs';
import { CONSUMIVEIS_LOOT, RECUPERACAO_POCAO } from '../tecnicas/consumiveis-loot.mjs';
import {consumivelValido,acaoConsumivel,escolherComidaAutomatica,comidaValida} from '../tecnicas/consumiveis-hotkeys.mjs';
import {registrar as analisar, resumo as resumoHunt, novaSessao, registrarEncontro, registrarFenda} from '../sistemas/hunt-analyzer.mjs';
import {preferenciasValidas} from '../sistemas/preferencias.mjs';
import {perfilPersonagem} from '../sistemas/perfil.mjs';
import {listarMissoes,resgatarMissao,aceitarMissao} from '../sistemas/missoes.mjs';
import {registrarAbateAndroides,chefeInfernalPendente,CHEFE_INFERNAL,superC17Liberado,ESPECIAIS_ANDROIDES} from '../sistemas/saga-androides.mjs';
import {AREA_FLORESTA,registrarAbateFloresta,chefesFlorestaPendentes,ESPECIAIS_FLORESTA} from '../sistemas/chefes-floresta.mjs';
import { INSTANCIA_HUNT, INSTANCIA_CIDADE, RegistroInstancias, huntInstanciada, chaveInstancia, lugarCidade, cidadeInstanciada } from '../mundo/instancias.mjs';
import { SORTEIO_CHEFES, sortearChefe, ehLendario, CATEGORIAS_CHEFE, CATEGORIA_DO_CHEFE, novoRelogioCaca } from '../sistemas/sorteio-chefes.mjs';
import {FREEZA_TERCEIRA,CHUVA_RAIOS_MORTE,duracaoChuva,SUPERNOVA_TERCEIRA} from '../sistemas/freeza-terceira.mjs';
import {registrarAbateSaga,chefePendente,ilhaLiberada,AREA_ILHA,ABSORCAO_C20,BOLA_CAUDA,CELL_PERFEITO} from '../sistemas/saga-cell.mjs';
import {acaoCorreio} from '../sistemas/correio.mjs';
import {restaurarNovidades} from '../sistemas/novidades.mjs';
import {Guildas} from '../sistemas/guildas.mjs';
// Regras autoritativas do jogo: combate, movimento, inventário e mundo.
// Rodam no servidor; o navegador apenas apresenta o estado que chega daqui.
import { montariaValida, velocidadeMovimento, vipMontariaAtiva } from '../sistemas/montarias.mjs';
import { tecnicaPorId } from '../tecnicas/barra-tecnicas.mjs';
import { CONFIG, OBSTACLES, PLANETS, RAIO_PORTAL, SALA_TREINO, SALA_SELO, idSalaSelo, idSalaInfernal, areaPorId, lugar, mercadorPerto, naZonaSegura, pontoNaZonaSegura, portaisNoLugar, zonaSeguraDaHunt } from './config.mjs';
import { Duelos } from '../sistemas/duelo.mjs';
import { entrarNaSalaTreino, sairDaSalaTreino, estadoSalaTreino, registrarDanoDaSala, registrarTecnicaDaSala } from '../sistemas/sala-treino.mjs';
import { clamp, distance, norm, segmentDistance } from './math.mjs';
import { bloqueioDePosto, corredorDoPosto, noDepot, postoEm } from '../mundo/depot.mjs';
import { acaoDeDeposito, executarDeposito, totaisDoDeposito } from '../sistemas/deposito.mjs';
import { statsFor, fatorArma, xpForLevel, bagWeight, createPlayer, exportPlayer as serializePlayer, aplicarGodmode, configurarGodmode, opcoesGodmodeValidas, mochilaComporta, LIMITE_LOOT_IGNORADO, atualizarAtributosEquipamento, atualizarCapacidade, encerrarExtensor, reconciliarSlots, moverSlotMochila, dividirSlotMochila, descartarSlotMochila } from './characters.mjs';
import { FORMAS, formaDisponivel, formasDaVocacao, multiplicadorDaForma, danoDaFormaPiccolo, formaValidaPiccolo, POTENCIAL_PICCOLO, ORANGE_PICCOLO } from '../tecnicas/formas.mjs';
import { kiPermiteCombo, validarCombo, RAIO_MOBS_COMBO, ehDefensiva } from '../tecnicas/combo-auto-hunt.mjs';
import {barraPadrao,barraValida,atualizarBarraPadrao,tecnicaDaVocacao} from '../tecnicas/barra-tecnicas.mjs';
import { mobStats, renasceEm, spawnPoints, pontoNoCirculo, chefeRaroDe, CHEFES_RAROS, CHEFES_TESTE, pontoDeSpawnForaDaSafeZone, TIPOS_CHEFE } from './enemies.mjs';
import { deslocar, caminhoPorTerra, temMascara, pesLivres, planejarClique } from '../mundo/passagem.mjs';
import { KAME, custoKame, ESTAGIOS_KAME, SUPER_KAME, usaSuperKame, estagioKame, geometriaKame, origemKame, atingidoPeloKame, IMPACTO_KAME, distanciaContatoKame, atingidoPeloImpactoKame } from '../tecnicas/kamehameha.mjs';
import { REGENERACAO_NAMEKUSEIJIN } from '../tecnicas/regeneracao-namekuseijin.mjs';
import { HELLZONE, LIGHT_GRENADE, GRANADAS_PICCOLO, DIRECOES_HELLZONE } from '../tecnicas/granadas-piccolo.mjs';
import { MYSTIC_ATTACK } from '../tecnicas/mystic-attack.mjs';
import { MAKANKOSAPPO, ESTAGIOS_MAKANKOSAPPO, estagioMakankosappo, entradaDoFeixe } from '../tecnicas/makankosappo.mjs';
import { TECNICAS_BOO, estagioTecnicasBoo } from '../tecnicas/majin-boo.mjs';
import { CombateBoo } from '../tecnicas/combate-boo.mjs';
import { CHOCOLATE_BEAM } from '../tecnicas/chocolate-beam.mjs';
import { GALICK, estagioGalick, origemGalick } from '../tecnicas/galick-gun.mjs';
import { FINAL_FLASH, formaFinalFlash, origemFinalFlash, contatoFinalFlash } from '../tecnicas/final-flash.mjs';
import { BIG_BANG_ATTACK, formaBigBangAttack, maoBigBang } from '../tecnicas/big-bang-attack.mjs';
import { PURIFICADOR, usaPurificador } from '../tecnicas/purificador.mjs';
import { BIG_BANG_KAME, usaBigBangKame } from '../tecnicas/bigbang-kame.mjs';
import { TIPOS_SOCA_E_ATIRA, iniciarVooTarget, avancarVooTarget } from '../mundo/projetil-mob.mjs';
import { Mercado, produtoMarket } from '../sistemas/mercado.mjs';
import { avaliarVendaNpc, itensVendaNpc } from '../sistemas/venda-npc.mjs';
import { avancarVendaAutomatica, podeVenderAutomatico, venderDropAutomatico, vendaAutomaticaEmUso, vendaNoLimite } from '../sistemas/venda-automatica.mjs';
import { ITENS_NEGOCIAVEIS, creditarZeni } from '../sistemas/itens-negociaveis.mjs';
import { LIMITE_ESTOQUE_LOJA, avaliarCarrinho } from '../sistemas/loja.mjs';
import { CURA, curaPorNivel } from '../tecnicas/cura.mjs';
import { NOVOS_ITENS, dropsEspecificos, sortearQuantidade } from '../sistemas/catalogo-itens.mjs';
import { Trocas } from '../sistemas/troca.mjs';
import { bonusDefesaDaForma, enfraquecer, enfraquecimento, fatorCuraDaClasse, fatorDanoCausado, fatorDanoRecebido, fatorDefesaQuebrada, fatorMagiasDaForma, NOMES_PERFIS, PERFIL_PADRAO, PERFIS_CLASSES } from '../sistemas/identidade-classes.mjs';
import { registrarAbateProficiencia, aplicarEscolhasProficiencia, definirNivelProficiencia, bonusProficiencia, CRITICO_BASE } from '../sistemas/proficiencia.mjs';
import { JARRA_SELADA, motivoSemJarra, huntDaForca } from '../sistemas/jarra-selada.mjs';
import { PASSAGEM_INFERNAL, motivoSemPassagem } from '../sistemas/passagem-infernal.mjs';
import { FENDA, novoEstadoFenda, sortearIntervalo, alvoDoRelogio, podeVirarFenda, pontosDaInvasao, sortearInvasao } from '../sistemas/fenda-dimensional.mjs';
import { RECOMPENSAS_MOBS, faixaZeniMob, fracaoCristalAzul } from '../sistemas/recompensas-mobs.mjs';
import { validarNovidade } from '../sistemas/novidades.mjs';
import { GENKI } from '../tecnicas/genki.mjs';
import { danoComBarreira, duracaoBarreira } from '../tecnicas/barreira-ki.mjs';
import { RYUKEN, usaRyuken, danoRyuken, estaNaBaseDoRyuken } from '../tecnicas/ryuken.mjs';
import { fatorCombateAleatorio, variarExperiencia } from '../tecnicas/variacao-combate.mjs';
import { DURACAO_EXTENSOR, DURACAO_VENDA_AUTOMATICA, ITENS_PREMIUM, consumivelPremium, extensorValido, pocaoXpValida } from '../sistemas/itens-premium.mjs';
import { avancarPocaoXp, bonusXpPremium, DURACAO_POCAO_XP, pocaoXpEmUso } from '../sistemas/bonus-premium.mjs';
import { fatorDanoDaHunt, progressoAposMorte, xpAjustadoPorNivel } from '../sistemas/progressao.mjs';
import { taxasRegeneracao } from '../sistemas/regeneracao.mjs';
import { motivoSemLuaCheia, usarLuaCheia } from '../sistemas/lua-cheia.mjs';
import { LUA_DE_SANGUE, aplicarLuaDeSangue, luaDeSangueAtiva, luaDeSangueGlobal, luaDeSangueRestante, mobDaLuaDeSangue } from '../sistemas/lua-de-sangue.mjs';

// Mobs que socam de perto e disparam ki de longe (têm folha de soco e de ki).
export const SOCA_E_ATIRA = new Set(TIPOS_SOCA_E_ATIRA);
// Chefes (subchefes e chefes raros) têm golpes maiores e mais lentos.
export const CHEFES = TIPOS_CHEFE;
// Auto Hunt: mob comum só vira alvo se o caminho por terra até ele for de no máximo 1,5× o raio de caça (22/12/2026,
// PROVISÓRIO). Mais longe que isso, ele está "perto" só em linha reta (atrás de vulcão, lava ou abismo).
export const DESVIO_MAXIMO_CACA = 1.5;
// Comprimento do caminho de `de` passando pelos pontos da rota (caminhoPorTerra devolve os pontos sem a origem).
const comprimentoDoCaminho = (de, pontos) => {
  let total = 0, a = de;
  for (const q of pontos) { total += Math.hypot(q.x - a.x, q.y - a.y); a = q; }
  return total;
};
// Todo chefe que fica 10 s sem tomar dano recupera 10% da vida máxima por segundo; qualquer dano interrompe e o contador
// recomeça (pedido de 18/12/2026, PROVISÓRIO). Fecha as brechas de morrer e voltar, ou de bater e fugir para a zona
// segura, acumulando dano. Só conta depois do primeiro dano.
export const CURA_CHEFE = Object.freeze({ espera: 10, porSegundo: 0.10 });
// Oozaru Dourado: pancada com os dois punhos (área em volta dele) e bola de energia negra pela boca, mirando o alvo
// (Pedro, 06/11: no lugar do laser; metade do tamanho da Supernova). A bola carrega na boca, voa até o alvo e explode.
export const OOZARU_DOURADO = { pancadaAviso: 0.95, pancadaRaio: 150, bolaCarga: 1.0, bolaVoo: 0.45, bolaAlcance: 620, bolaRaio: 75, bolaRecarga: 2.6 };
// Freeza: tempos dos dois golpes (segundos). Death Beam: aviso curto e raio rápido. Supernova: a bola cresce acima da
// mão por CARGA, voa por VOO até o ponto marcado no chão e explode numa área grande.
export const FREEZA = { beamAviso: 0.55, beamVelocidade: 720, novaCarga: 1.7, novaVoo: 0.45, novaRaio: 150, novaRecarga: 3.2 };

// Salas de chefe pessoal (19 e 20/12/2026): a Sala do Selo (Jarra Selada, Rei Piccolo BOSS) e a Sala Infernal (Passagem
// Infernal, Super C17) seguem as mesmas regras; mudam só o chefe, os textos e os tempos.
const SALAS_DE_CHEFE = Object.freeze({
  jarra: Object.freeze({ chefe: 'Rei Piccolo BOSS', item: 'a jarra', sala: 'Sala do Selo', duracao: JARRA_SELADA.duracao,
    volta: JARRA_SELADA.voltaAposVitoria, vitoria: 'O Rei Piccolo BOSS foi selado de novo!' }),
  infernal: Object.freeze({ chefe: 'Super C17', item: 'a passagem', sala: 'Sala Infernal', duracao: PASSAGEM_INFERNAL.duracao,
    volta: PASSAGEM_INFERNAL.voltaAposVitoria, vitoria: 'O Super C17 foi derrotado!' })
});
const mobDeSalaDeChefe = m => Boolean(m.jarra || m.infernal);
const textosDaSala = sala => SALAS_DE_CHEFE[sala?.tipo] ?? SALAS_DE_CHEFE.jarra;

export class Game {
  constructor({ now = Date.now() / 1000, random = Math.random, randomCombat = () => 0.5, populate = true, chefeJa = false, beneficiosDeTeste = false, telemetria = null, eventoCombate = null, nivelConfirmado = null, abateCondecoracaoConfirmado = null, luaDeSangueAutomatica = false, capacidadeCidade } = {}) {
    this.time = now; this.random = random; this.chefeJa = chefeJa; this.players = new Map(); this.mobs = new Map();
    this.randomCombat = randomCombat;
    this.beneficiosDeTeste = beneficiosDeTeste;
    this.perfilClasses = PERFIS_CLASSES[PERFIL_PADRAO];   // identidade das classes (30/12/2026)
    // Callback de telemetria (tipo, dados). Só o servidor passa; no cliente fica nulo (no-op).
    this.telemetria = telemetria;
    this.eventoCombate = eventoCombate;
    this.nivelConfirmado = nivelConfirmado;
    this.abateCondecoracaoConfirmado = abateCondecoracaoConfirmado;
    // Lua de Sangue de todos: o ciclo automático só vale no servidor (os testes não dependem do relógio real);
    // luaGlobalForcadaAte é o teste de dev (/lua todos).
    this.luaDeSangueAutomatica = luaDeSangueAutomatica; this.luaGlobalForcadaAte = 0; this.estadoLuaGlobal = null;
    this.combateBoo = new CombateBoo(this); this.duelos = new Duelos(this);
    this.projectiles = []; this.kamehamehas = []; this.loot = []; this.events = []; this.serial = 0;
    this.genkiCharges = []; this.genkiExplosions = []; this.ryukenExplosoes = []; this.mercado = new Mercado();this.trocas = new Trocas();this.guildas=new Guildas();this.agora=()=>Date.now();
    // Hunts instanciadas: o molde de mobs de cada hunt (de spawnPoints), as cópias abertas (jogador|hunt) e o estado do
    // chefe por tempo de cada jogador quando a cópia dele é desfeita (volta igual na próxima cópia).
    this.instancias=new RegistroInstancias(capacidadeCidade);
    this.moldesHunt=this.instancias.moldes;this.instanciasHunt=this.instancias.hunts;this.cidades=this.instancias.cidades;
    this.pedidosEncontro = new Map(); this.chefesPorArea = new Map();
    // Fenda Dimensional de cada personagem, por id: sobrevive ao relogar (F5, queda de internet), não ao reiniciar o servidor.
    this.estadosFenda = new Map();
    if (populate) this.populate();
  }
  recarga(p, segundos, tecnica) {
    return p.godmode && !p.godmodeOptions?.cooldownNormal ? 1 : segundos * fatorTreinamento(p, tecnica, 'recarga');
  }
  uid(prefix) { return prefix + (++this.serial); }
  emit(type, data = {}) {
    const jogador = data.playerId && this.players.get(data.playerId);
    // Sala de Treino e arena de duelo dividem o planeta: o efeito leva a sala junto, para só quem está nela receber.
    const duelista = [jogador, this.players.get(data.targetId)].find(p => p?.dueloId);
    const local = duelista && !data.planet ? { planet:duelista.planet, area:duelista.area } : jogador?.salaTreino && !data.planet ? { planet:jogador.planet, area:jogador.area } : {};
    const e = { id: this.uid('e'), type, at: this.time, ...local, ...data };
    // Efeito numa hunt instanciada só aparece na cópia de quem o causou (mensagem e chat seguem as próprias regras).
    if (e.instancia === undefined && type !== 'message' && type !== 'chat' && type !== 'chatPrivado') {
      const ref = this.players.get(e.playerId) || this.mobs.get(e.mobId) || this.mobs.get(e.targetId) || this.players.get(e.targetId)
        || this.players.get(e.alvoId) || this.mobs.get(e.alvoId);
      const instancia = ref && this.instanciaDe(ref);
      if (instancia) e.instancia = instancia;
    }
    this.events.push(e);
  }
  emitirArDoSoco(p, dir, alvo, atraso = 0) {
    this.emit('punchAir', {
      x:p.x, y:p.y, dx:dir.x, dy:dir.y, playerId:p.id, vocacao:p.vocacao, forma:p.forma, atraso,
      planet:p.planet, area:p.area, instancia:this.instanciaDe(p),
      distancia:alvo ? this.distanciaAoCorpo(p, alvo) : undefined
    });
  }
  notify(p, text) { this.emit('message', { playerId: p.id, text }); }
  // Venda no Mercado de Jogadores: avisa na hora o vendedor que está jogando. Quem está fora vê ao entrar (aviso-vendas.mjs).
  avisarVenda(vendedorId, r) {
    const vendedor = [...this.players.values()].find(p => p.connected && p.mercadoId === vendedorId);
    if (vendedor) this.notify(vendedor, 'Venda no Mercado de Jogadores: ' + r.quantidade.toLocaleString('pt-BR') + ' × ' + produtoMarket(r.item).nome +
      ' por ' + r.total.toLocaleString('pt-BR') + ' Zeni. Abra a Loja para receber.');
  }
  // Lua de Sangue de todos: quanto falta dela (0 se não está valendo).
  luaGlobalRestante() {
    const agora = this.agora();
    return Math.max(this.luaDeSangueAutomatica ? luaDeSangueGlobal(agora).restante : 0, this.luaGlobalForcadaAte - agora, 0);
  }
  // Avisa todo mundo 15 minutos antes, quando ela nasce e quando ela se põe (não avisa ao ligar o servidor no meio dela).
  anunciarLuaDeSangue() {
    const agora = this.agora(), ativa = this.luaGlobalRestante() > 0;
    const perto = !ativa && this.luaDeSangueAutomatica && luaDeSangueGlobal(agora).proxima - agora <= LUA_DE_SANGUE.avisoAntesMs;
    const estado = ativa ? 'ativa' : perto ? 'aviso' : 'nada', antes = this.estadoLuaGlobal; this.estadoLuaGlobal = estado;
    if (antes === null || antes === estado) return;
    const texto = estado === 'aviso' ? 'A Lua de Sangue nasce em ' + Math.round(LUA_DE_SANGUE.avisoAntesMs / 60_000) + ' minutos nos Campos de Lava (Vegeta)!'
      : estado === 'ativa' ? 'A Lua de Sangue nasceu nos Campos de Lava! Por ' + Math.round(LUA_DE_SANGUE.duracaoMs / 3600_000) + ' horas os Oozarus ficam ' + LUA_DE_SANGUE.vida + '× mais fortes e dão ' + Math.round((LUA_DE_SANGUE.xp - 1) * 100) + '% a mais de XP.'
      : antes === 'ativa' ? 'A Lua de Sangue se pôs. A lava dos Campos de Lava adormeceu de novo.' : null;
    if (texto) for (const p of this.players.values()) if (p.connected) this.notify(p, texto);
  }
  notificarNovidade(p, novidade) {
    if (!p || !validarNovidade(novidade) || p.novidades.some(n => n.id === novidade.id)) return false;
    p.novidades.push(...restaurarNovidades([{...novidade,data:this.agora(),lida:false,resgatada:p.correioResgatadas.includes(novidade.id)}]));
    p.novidades = p.novidades.slice(-100); return true;
  }
  addPlayer(id, name = 'Guerreiro', saved = null) {
    const p = createPlayer(id, name, saved, this.time);
    p.beneficiosDeTeste = this.beneficiosDeTeste;
    this.mercado.devolverCardsPrey(p);
    garantirPrey(p, this.random);
    this.players.set(id, p); return p;
  }
  exportPlayer(p) {
    if (p.dueloId) return serializePlayer(this.duelos.paraSalvar(p));
    return serializePlayer(p.salaTreino ? { ...p, ...p.salaTreino.inicio, ...p.salaTreino.recargas } : p);
  }
  sairDaSalaTreino(p) { return sairDaSalaTreino(this, p); }
  addMob(type, x, y, area = 'inicial') {
    const m = this.novoMob(type, x, y, area);
    this.mobs.set(m.id, m); return m;
  }
  novoMob(type, x, y, area = 'inicial') {
    ({ x, y } = pontoDeSpawnForaDaSafeZone(area, { x, y }));
    const info = mobStats(type, area);
    return { id: this.uid('m'), type, area, x, y, homeX: x, homeY: y, ...info, maxHp: info.hp,
      attackReady: this.time + 1, telegraph: null, deadUntil: 0, moving: false,
      facing: { x: 0, y: 1 }, strike: null, planet: areaPorId(area)?.planet || 'namek' };
  }
  // Todos os mobs que o mundo tem, para catálogos (bestiário): os de fora das hunts e um de cada ponto do molde das
  // hunts instanciadas, sem precisar de nenhuma cópia aberta.
  mobsDoMundo() {
    const doMolde = [...this.moldesHunt.values()].flat().map(s => ({ ...this.novoMob(s.type, s.x, s.y, s.area), ...(s.raro ? { raro: true, chefeRaroDeHunt: true } : {}) }));
    return [...[...this.mobs.values()].filter(m => !m.instancia), ...doMolde];
  }
  populate() {
    for (const s of spawnPoints(this.random)) {
      // Hunt instanciada: os mobs nascem na cópia de cada jogador quando ele entra (garantirInstancia).
      if (huntInstanciada(s.area)) {
        if (!this.moldesHunt.has(s.area)) this.moldesHunt.set(s.area, []); this.moldesHunt.get(s.area).push(s);
        if (s.raro && CATEGORIA_DO_CHEFE[s.type]) { if (!this.chefesPorArea.has(s.area)) this.chefesPorArea.set(s.area, []); this.chefesPorArea.get(s.area).push(s.type); }
        continue;
      }
      const m = this.addMob(s.type, s.x, s.y, s.area);
      // O chefe raro não está no mapa quando o servidor liga: aparece depois do primeiro sorteio.
      if (s.raro) { m.raro = true; m.chefeRaroDeHunt = true; m.hp = 0; m.deadUntil = this.time + (this.chefeJa ? 10 : renasceEm(m.type, this.random, m.area)); }
    }
  }
  // Mesmo lugar = mesmo planeta e mesma área fechada. Nada atravessa de um lugar para outro:
  // dano, alvo, aggro, projéteis, loot e o que cada jogador recebe no snapshot.
  mesmoLugar(a, b) {
    if (!(a && b) || a.observacaoCriador || b.observacaoCriador || a.planet !== b.planet || (a.area || null) !== (b.area || null)) return false;
    // Hunt instanciada: cada jogador só vê e enfrenta o que é da cópia dele. O que não tem cópia (mob avulso de teste,
    // evento) continua de todos.
    const ia = this.instanciaDe(a), ib = this.instanciaDe(b);
    if (ia && ib && ia !== ib) return false;
    // Chefe pessoal da Saga do Cell (`dono`): só existe para o dono — o que ele vê, ataca e o que o atinge.
    const privado = x => x.dono || (x.owner && this.mobs.get(x.owner)?.dono) || null;
    const pessoa = x => this.players.has(x.id) ? x.id : x.owner && this.players.has(x.owner) ? x.owner : null;
    const pa = privado(a), pb = privado(b);
    if (pa && pessoa(b) && pa !== pessoa(b)) return false;
    if (pb && pessoa(a) && pb !== pessoa(a)) return false;
    return true;
  }
  // De qual cópia de hunt algo é (id do jogador dono da cópia), ou null fora de hunt / sem cópia. Vale para jogador, mob
  // da cópia (`instancia`), chefe pessoal de saga (`dono`), projétil e clone (pelo dono) e evento/efeito marcado.
  instanciaDe(x) {
    if (!x) return null;
    if (x.instancia) return x.instancia;
    if (!huntInstanciada(x.area)) return this.instanciaCidadeDe(x);
    if (x.dono) return x.dono;
    if (this.players.has(x.id)) return x.id;
    for (const dono of [x.owner, x.ownerId, x.playerId]) {
      if (!dono) continue;
      if (this.players.has(dono)) return dono;
      const mob = this.mobs.get(dono); if (mob) return mob.instancia || mob.dono || null;
    }
    return null;
  }
  // Cidade: instância do jogador (ou do dono de um projétil/efeito) que está numa cidade; null fora dela.
  instanciaCidadeDe(x) {
    let p = this.players.get(x.id);
    if (!p) for (const dono of [x.owner, x.ownerId, x.playerId]) if (dono && (p = this.players.get(dono))) break;
    return p && cidadeInstanciada(p) ? p.instanciaCidade ?? null : null;
  }
  // Instâncias de uma cidade: Map id → Set de jogadores.
  instanciasDaCidade(lugar) { return this.instancias.cidade(lugar); }
  metricasInstancias(){return {...this.instancias.metricas(),entidades:this.players.size+this.mobs.size+this.projectiles.length,
    projeteis:this.projectiles.length,mobs:this.mobs.size};}
  sairDaCidade(p) {
    const id = p.instanciaCidade; if (!id) return;
    p.instanciaCidade = null;
    const lugar = id.slice(id.indexOf(':') + 1, id.lastIndexOf('#')), mapa = this.cidades.get(lugar), membros = mapa?.get(id);
    if (!membros) return;
    membros.delete(p.id); if (!membros.size) mapa.delete(id);
    if(!mapa.size)this.cidades.delete(lugar);
  }
  // Põe o jogador numa instância da cidade onde está: `destino` (se tiver vaga, ou sempre com `reservada`) ou a mais
  // cheia com vaga, ou uma nova.
  entrarNaCidade(p, destino = null, vagasNecessarias = 1, reservada = false) {
    this.sairDaCidade(p);
    const lugar = lugarCidade(p), mapa = this.instanciasDaCidade(lugar);
    let id = destino && destino.startsWith('cidade:'+lugar+'#') &&
      (reservada || (mapa.get(destino)?.size ?? 0) + vagasNecessarias <= this.instancias.vagas) ? destino : null;
    if (!id) {
      let melhor = -1;
      for (const [k, membros] of mapa) if (membros.size + vagasNecessarias <= this.instancias.vagas && membros.size > melhor) { melhor = membros.size; id = k; }
    }
    if (!id) { let n = 1; while (mapa.has('cidade:' + lugar + '#' + n)) n++; id = 'cidade:' + lugar + '#' + n; }
    if (!mapa.has(id)) mapa.set(id, new Set());
    mapa.get(id).add(p.id); p.instanciaCidade = id;
    return id;
  }
  // Mantém as instâncias de cidade: quem está conectado numa cidade tem instância; quem saiu ou desconectou libera a vaga.
  sincronizarCidades() {
    for (const p of this.players.values()) {
      const naCidade = p.connected && !p.observacaoCriador && cidadeInstanciada(p);
      if (!naCidade) { if (p.instanciaCidade) this.sairDaCidade(p); continue; }
      const id = p.instanciaCidade;
      if (!id || !id.startsWith('cidade:' + lugarCidade(p) + '#') || !this.cidades.get(lugarCidade(p))?.get(id)?.has(p.id)) this.entrarNaCidade(p);
    }
    for (const p of this.players.values()) if (p.postoDepot || this.estaNoDepot(p)) {
      this.atualizarPostoDepot(p);
      if (p.postoDepot && !p.moving) p.facing = { x: 0, y: -1 };   // parado no posto: de frente para o baú
    }
    for (const [para, pedidos] of this.pedidosEncontro) for (const [de, pedido] of pedidos) {
      if (pedido.ate > this.time) continue;
      pedidos.delete(de); if (!pedidos.size) this.pedidosEncontro.delete(para);
      const quem = this.players.get(de), alvo = this.players.get(para);
      if (quem && alvo) this.notify(quem, alvo.name + ' não respondeu ao pedido de encontro.');
    }
  }
  // Depot (30/12/2026): um jogador por posto. Quem está nele fica o tempo que quiser; o posto é liberado ao sair, trocar
  // de lugar ou desconectar. A ocupação vale por instância da cidade.
  estaNoDepot(p, folga = 0) { return p.planet === 'terra' && !p.area && noDepot(p.x, p.y, folga); }
  postosOcupadosPorOutros(p) {
    const ocupados = new Set();
    for (const id of this.cidades.get(lugarCidade(p))?.get(p.instanciaCidade) ?? []) {
      const q = this.players.get(id);
      if (q && q !== p && q.connected && !q.observacaoCriador && q.postoDepot?.instancia === p.instanciaCidade) ocupados.add(q.postoDepot.n);
    }
    return ocupados;
  }
  atualizarPostoDepot(p) {
    if (!this.estaNoDepot(p) || !p.connected || p.observacaoCriador) { p.postoDepot = null; return; }
    const n = postoEm(p.x, p.y);
    if (p.postoDepot?.n === n && p.postoDepot.instancia === p.instanciaCidade) return;
    p.postoDepot = null;
    if (n === null) return;
    // Dois no mesmo posto (encontro entre instâncias, volta da conexão): quem chegou depois vai para o corredor.
    if (this.postosOcupadosPorOutros(p).has(n)) { Object.assign(p, corredorDoPosto(n)); p.moveTo = null; return; }
    p.postoDepot = { n, instancia: p.instanciaCidade };
  }
  // Pedido de encontro (Pedro, 10/12/2026): os dois na mesma cidade; o outro aceita em até 1 min.
  pedirEncontro(p, nome) {
    const alvoNome = String(nome ?? '').trim().toLocaleLowerCase('pt-BR');
    if (!alvoNome) return this.reject(p, 'Digite o nome do personagem.');
    const alvo = [...this.players.values()].find(j => j.connected && !j.observacaoCriador && j.name?.toLocaleLowerCase('pt-BR') === alvoNome);
    if (!alvo) return this.reject(p, 'Ninguém com esse nome está online.');
    if (alvo.id === p.id) return this.reject(p, 'Esse é você.');
    if (!cidadeInstanciada(p)) return this.reject(p, 'O encontro funciona dentro da cidade.');
    if (!cidadeInstanciada(alvo) || lugarCidade(alvo) !== lugarCidade(p))
      return this.reject(p, alvo.name + ' está em ' + (areaPorId(alvo.area)?.name || 'outro lugar') + '. Vocês precisam estar na mesma cidade.');
    if (alvo.instanciaCidade && alvo.instanciaCidade === p.instanciaCidade) return this.reject(p, 'Vocês já estão juntos aqui.');
    let pedidos = this.pedidosEncontro.get(alvo.id); if (!pedidos) this.pedidosEncontro.set(alvo.id, pedidos = new Map());
    pedidos.set(p.id, { ate: this.time + INSTANCIA_CIDADE.prazoEncontro });
    this.notify(p, 'Pedido de encontro enviado para ' + alvo.name + '.');
    this.notify(alvo, p.name + ' quer se encontrar com você. Responda em até 1 minuto.');
    return { ok: true };
  }
  responderEncontro(alvo, deId, aceitar) {
    const pedidos = this.pedidosEncontro.get(alvo.id), pedido = pedidos?.get(deId);
    if (!pedido || pedido.ate <= this.time) return this.reject(alvo, 'Esse pedido de encontro já expirou.');
    pedidos.delete(deId); if (!pedidos.size) this.pedidosEncontro.delete(alvo.id);
    const p = this.players.get(deId);
    if (!aceitar) { if (p) this.notify(p, alvo.name + ' recusou o pedido de encontro.'); return { ok: true }; }
    if (!p?.connected || !cidadeInstanciada(p) || !cidadeInstanciada(alvo) || lugarCidade(p) !== lugarCidade(alvo))
      return this.reject(alvo, 'Vocês não estão mais na mesma cidade.');
    if (p.instanciaCidade !== alvo.instanciaCidade) {
      // Primeiro a instância de quem pediu (se couber quem aceitou), depois a de quem aceitou; senão, a mais cheia com 2 vagas.
      const mapa = this.instanciasDaCidade(lugarCidade(p)), cabe = id => id && (mapa.get(id)?.size ?? 0) < this.instancias.vagas;
      if (cabe(p.instanciaCidade)) this.entrarNaCidade(alvo, p.instanciaCidade);
      else if (cabe(alvo.instanciaCidade)) this.entrarNaCidade(p, alvo.instanciaCidade);
      else { this.sairDaCidade(p); const id = this.entrarNaCidade(alvo, null, 2); this.entrarNaCidade(p, id, 1, true); }   // a vaga de p já foi reservada
    }
    this.notify(p, 'Você e ' + alvo.name + ' estão juntos.'); this.notify(alvo, 'Você e ' + p.name + ' estão juntos.');
    return { ok: true };
  }
  pedidosEncontroPara(p) {
    return [...(this.pedidosEncontro.get(p.id) ?? [])].filter(([, x]) => x.ate > this.time)
      .map(([de, x]) => ({ de, nome: this.players.get(de)?.name || '?', restante: Math.ceil(x.ate - this.time) }));
  }
  // Abre (ou reaproveita) a cópia da hunt `area` para o jogador `p`, com os mobs do molde e o chefe por tempo.
  garantirInstancia(p, area) {
    const chave = chaveInstancia(p.id, area);
    let inst = this.instanciasHunt.get(chave);
    if (inst) return inst;
    inst = { dono: p.id, area, saiuEm: null, mobs: new Set() };
    const vivos = this.relogioCaca(p).vivos;
    for (const s of this.moldesHunt.get(area) || []) {
      const m = this.addMob(s.type, s.x, s.y, s.area); m.instancia = p.id; inst.mobs.add(m.id);
      if (!s.raro) continue;
      // Chefe por tempo: só aparece quando o sorteio da hora de caça dá ele (sorteioDeChefes). Se já foi sorteado e
      // ainda espera o jogador (até 24 h), volta vivo no ponto dele, sem novo aviso.
      m.raro = true; m.chefeRaroDeHunt = true; m.hp = 0; m.deadUntil = Infinity;
      if (CATEGORIA_DO_CHEFE[s.type] && (s.type !== 'superC17' || superC17Liberado(p)) &&
          vivos[s.type]?.area === area && vivos[s.type].ate > this.time) this.nascerChefeSorteado(m, false);
    }
    this.instanciasHunt.set(chave, inst);
    return inst;
  }
  // Desfaz a cópia: guarda o estado do chefe por tempo e tira os mobs dela do mundo.
  encerrarInstancia(chave, inst) {
    for (const id of inst.mobs) {
      const m = this.mobs.get(id); if (!m) continue;
      this.mobs.delete(id);   // o chefe sorteado vivo continua salvo no relógio de caça do jogador
    }
    this.instanciasHunt.delete(chave);
  }
  relogioCaca(p) { return p.relogioCaca ??= novoRelogioCaca(); }
  // Põe o chefe por tempo vivo no ponto dele (sorteado agora ou esperando o jogador). `avisar`: só quando acabou de sair.
  nascerChefeSorteado(m, avisar = true) {
    if (avisar) { m.deadUntil = this.time; this.updateMob(m, 0); return; }
    const pt = pontoNoCirculo(this.random, m.area, m.type), casa = pontoDeSpawnForaDaSafeZone(m.area, pt);
    Object.assign(m, { hp: m.maxHp, deadUntil: 0, homeX: casa.x, homeY: casa.y, x: casa.x, y: casa.y, attackReady: this.time + 1, invocacaoDeTeste: this.chefeJa });
    if (m.type === 'freezaBoss') this.formaFreeza(m, 'pe');
  }
  // Sorteio do chefe por tempo (sistemas/sorteio-chefes.mjs): relógio de caça, sorteios pendentes e prazo de 24 h.
  sorteioDeChefes(dt) {
    const hora = this.chefeJa ? 10 : SORTEIO_CHEFES.hora;
    for (const p of this.players.values()) {
      const r = this.relogioCaca(p);
      for (const [tipo, v] of Object.entries(r.vivos)) {
        if (v.ate > this.time) continue;
        delete r.vivos[tipo];   // esperou 24 h: vai embora
        const inst = this.instanciasHunt.get(chaveInstancia(p.id, v.area));
        for (const id of inst?.mobs ?? []) { const m = this.mobs.get(id); if (m?.type === tipo && m.hp > 0) { m.hp = 0; m.deadUntil = Infinity; m.telegraph = null; m.ameaca = null; } }
      }
      if (!p.connected || p.observacaoCriador) continue;
      const candidatos = (this.chefesPorArea.get(p.area) ?? []).filter(t => t !== 'superC17' || superC17Liberado(p));
      const temChefe = candidatos.length > 0, caca = huntInstanciada(p.area);
      // O relógio anda na hunt com chefe por tempo, ou na cidade, até 10 min depois do último mob morto.
      if ((temChefe || !caca) && this.time - (p.ultimoAbate ?? -Infinity) <= SORTEIO_CHEFES.janela) {
        r.segundos += dt;
        while (r.segundos >= hora) { r.segundos -= hora; r.pendentes = Math.min(r.pendentes + 1, SORTEIO_CHEFES.maxPendentes); }
      }
      if (!r.pendentes || !temChefe || !caca) continue;
      const livres = candidatos.filter(t => !r.vivos[t]);
      if (!livres.length) continue;   // chefes daqui já vivos: o sorteio espera outra hunt
      r.pendentes--;
      const bonusRelativo = spawnElegivelBoss(caca, this.chefeJa) ? bonusBoss(p, 'spawn') : 0;
      const tipo = sortearChefe(livres, this.random, { garantido: this.chefeJa, bonusRelativo });
      if (!tipo) continue;
      const inst = this.garantirInstancia(p, p.area);
      const m = [...inst.mobs].map(id => this.mobs.get(id)).find(m => m?.type === tipo);
      if (!m) continue;
      r.vivos[tipo] = { area: p.area, ate: this.time + SORTEIO_CHEFES.espera };
      this.nascerChefeSorteado(m);
      if (ehLendario(tipo)) this.emit('chat', { nome: 'Sistema', canal: 'global',
        texto: p.name + ' encontrou ' + m.name + ' (' + CATEGORIAS_CHEFE[CATEGORIA_DO_CHEFE[tipo]].nome + ') em ' + (areaPorId(p.area)?.name || p.area) + '!' });
    }
  }
  // Fenda Dimensional (19/12/2026; sistemas/fenda-dimensional.mjs). A cada tick: o relógio de caça abre a fenda no lugar
  // de um mob comum da cópia do jogador; pisar nela (sem Auto Hunt) chama a Invasão da Fenda, que some no prazo.
  sincronizarFendas(dt) {
    for (const p of this.players.values()) {
      if (p.observacaoCriador) continue;
      // Relogou (F5, queda de internet): retoma relógio, fenda aberta e invasão de antes. A cópia da hunt guarda 5 min,
      // e depois disso a invasão some sozinha (como ao trocar de hunt). Sem estado guardado, sobra de invasor vai embora.
      let f = p.fenda ?? this.estadosFenda.get(p.id);
      if (!f) { f = novoEstadoFenda(this.random); this.removerInvasoresOrfaos(p); }
      p.fenda = f; this.estadosFenda.set(p.id, f);
      if (f.invasao) {
        const inv = f.invasao;
        // A cópia da hunt fechou (saiu há muito tempo): os invasores foram junto, sem aviso.
        if (!this.instanciasHunt.has(chaveInstancia(p.id, inv.area))) { this.encerrarInvasao(p); continue; }
        for (const id of inv.mobs) if (!this.mobs.has(id)) inv.mobs.delete(id);
        if (inv.guardiao && !this.mobs.has(inv.guardiao)) { inv.guardiao = null; if (inv.mobs.size) this.notify(p, 'O Guardião da Fenda caiu! Os invasores perderam a força dele.'); }
        if (!inv.mobs.size) { f.invasao = null; this.notify(p, 'Invasão da Fenda vencida! A Fenda Dimensional se fechou.'); }
        else if (this.time >= inv.expira) this.encerrarInvasao(p, 'A Fenda Dimensional se fechou e os invasores que sobraram sumiram.');
        continue;   // o relógio não anda durante a invasão
      }
      if (f.aberta) {
        if (!this.instanciasHunt.has(chaveInstancia(p.id, f.aberta.area))) f.aberta = null;
        else if (p.connected && p.hp > 0 && p.area === f.aberta.area && (!p.autoHunt || p.autoFenda) && distance(p, f.aberta) <= FENDA.raioPisar) this.romperFenda(p);
        continue;   // uma fenda por vez: espera o jogador pisar
      }
      if (!p.connected || !huntInstanciada(p.area) || this.time - (p.ultimoAbate ?? -Infinity) > FENDA.janela) continue;
      f.segundos += dt;
      if (f.segundos < alvoDoRelogio(f, p.godmode)) continue;
      // Nasce perto do jogador (pedido do Pedro, 19/12/2026): no lugar do último mob comum que ele matou nesta hunt;
      // sem esse abate, o mob comum vivo mais perto dele vira a fenda (some e renasce no tempo normal dele).
      // Longe da zona segura da entrada: o bando nasce inteiro em volta da fenda, e o Auto Hunt não fica entrando e saindo dela.
      const longeDaEntrada = c => !pontoNaZonaSegura(areaPorId(c.area)?.planet, c.area, c.x, c.y, FENDA.raioInvasao + 10);
      const ultimo = p.ultimoAbateFenda?.area === p.area && longeDaEntrada(p.ultimoAbateFenda) ? p.ultimoAbateFenda : null;
      let m = ultimo;
      if (!m) {
        const inst = this.instanciasHunt.get(chaveInstancia(p.id, p.area));
        const candidatos = [...(inst?.mobs ?? [])].map(id => this.mobs.get(id)).filter(c => podeVirarFenda(c, CHEFES) && longeDaEntrada(c));
        if (!candidatos.length) continue;   // tenta de novo no próximo tick
        m = candidatos.reduce((a, b) => distance(p, b) < distance(p, a) ? b : a);
        Object.assign(m, { hp: 0, deadUntil: this.time + renasceEm(m.type, this.random, m.area), telegraph: null, strike: null, ameaca: null, voltando: false });
      }
      f.segundos = 0; f.alvo = sortearIntervalo(this.random);
      f.aberta = { area: m.area, x: m.x, y: m.y, type: m.type, name: m.name };
      p.ultimoAbateFenda = null;
      this.notify(p, 'Uma Fenda Dimensional se abriu onde estava ' + m.name + '! Pise nela para enfrentar a Invasão da Fenda (no Auto Hunt, só com "Entrar na Fenda Dimensional" marcado).');
    }
  }
  removerInvasoresOrfaos(p) {
    for (const inst of this.instanciasHunt.values()) {
      if (inst.dono !== p.id) continue;
      for (const id of inst.mobs) if (this.mobs.get(id)?.fenda) { this.mobs.delete(id); inst.mobs.delete(id); }
    }
  }

  romperFenda(p) {
    const f = p.fenda, fenda = f.aberta; f.aberta = null;
    const inst = this.garantirInstancia(p, fenda.area), ids = new Set();
    const tipo = sortearInvasao(this.random), influenciado = tipo === 'influenciado', I = FENDA.influenciados, G = FENDA.guardiao;
    const quantidade = influenciado ? I.quantidade : FENDA.invasores;
    for (const pt of pontosDaInvasao(fenda, (x, y) => pesLivres(p.planet, x, y, 15, fenda.area), quantidade)) {
      const m = this.addMob(fenda.type, pt.x, pt.y, fenda.area);
      Object.assign(m, { instancia: p.id, fenda: true, agressivo: true, attackReady: this.time + 1.5 });
      if (influenciado) Object.assign(m, { influenciado: true, hp: Math.round(m.maxHp * I.vida), maxHp: Math.round(m.maxHp * I.vida), attack: m.attack * I.ataque });
      this.somarAmeaca(m, p, 1); inst.mobs.add(m.id); ids.add(m.id);
    }
    // Guardião da Fenda (etapa 3): no centro da fenda, junto com o bando normal.
    let guardiao = null;
    if (tipo === 'guardiao') {
      const m = this.addMob(fenda.type, fenda.x, fenda.y, fenda.area);
      Object.assign(m, { instancia: p.id, fenda: true, guardiao: true, agressivo: true, attackReady: this.time + 1.5, name: m.name + ' (Guardião)',
        hp: Math.round(m.maxHp * G.vida), maxHp: Math.round(m.maxHp * G.vida), attack: m.attack * G.ataque });
      this.somarAmeaca(m, p, 1); inst.mobs.add(m.id); ids.add(m.id); guardiao = m.id;
    }
    f.invasao = { area: fenda.area, expira: this.time + FENDA.duracao, mobs: ids, influenciado, guardiao };
    registrarFenda(p, tipo);   // Hunt Analyzer: fendas que o personagem entrou nesta sessão
    if (guardiao) return this.notify(p, 'A Fenda Dimensional se rompeu e o Guardião da Fenda (' + fenda.name + ') veio com ' + (ids.size - 1) +
      ' invasores! Perto dele, os invasores batem ' + Math.round((G.fortalece - 1) * 100) + '% mais forte. Guardião: drop triplo e ' + G.abatesBestiario + ' abates no Bestiário.');
    this.notify(p, 'A Fenda Dimensional se rompeu: ' + ids.size + (influenciado ? ' invasores influenciados (' + fenda.name + ', ' + I.vida + '× vida e ' + I.ataque + '× ataque)' : ' invasores (' + fenda.name + ')') +
      '! Drop dobrado e ' + FENDA.abatesBestiario + ' abates no Bestiário por invasor. Eles somem em ' + Math.round(FENDA.duracao / 60) + ' minutos.');
  }
  // Aura do Guardião da Fenda: invasor da mesma invasão perto do Guardião vivo bate mais forte.
  fatorGuardiao(m) {
    if (!m?.fenda || m.guardiao || !this.mobs.has(m.id)) return 1;
    const id = this.players.get(m.instancia)?.fenda?.invasao?.guardiao, g = id && this.mobs.get(id);
    return g && g.hp > 0 && distance(g, m) <= FENDA.guardiao.raio ? FENDA.guardiao.fortalece : 1;
  }
  encerrarInvasao(p, aviso = null) {
    for (const id of p.fenda.invasao.mobs) this.mobs.delete(id);
    p.fenda.invasao = null;
    if (aviso) this.notify(p, aviso);
  }
  // Abre a cópia de quem está numa hunt; a de quem saiu (outra área, desconectou) fica guardada por INSTANCIA_HUNT.guarda.
  sincronizarInstancias() {
    for (const p of this.players.values())
      if (p.connected && !p.observacaoCriador && huntInstanciada(p.area)) this.garantirInstancia(p, p.area);
    if (this.time < (this.proximaRevisaoInstancias || 0)) return; this.proximaRevisaoInstancias = this.time + 1;
    for (const [chave, inst] of this.instanciasHunt) {
      const p = this.players.get(inst.dono);
      if (p && p.connected && !p.observacaoCriador && p.area === inst.area) { inst.saiuEm = null; continue; }
      inst.saiuEm ??= this.time;
      if (this.time - inst.saiuEm >= INSTANCIA_HUNT.guarda) this.encerrarInstancia(chave, inst);
    }
  }
  // Proteção permanente na Terra, Vila e quadrado da hunt, além da proteção breve de chegada.
  protegido(p) { return !p.area || Boolean(areaPorId(p.area)?.segura) || naZonaSegura(p) || this.time < p.seguroAte; }
  // Avisa quem está na hunt que o chefe raro apareceu.
  anunciarChefe(m) {
    for (const p of this.players.values()) if (p.connected && this.mesmoLugar(p, m)) this.notify(p, m.name + ' ' + (chefeRaroDe(m.type, m.area)?.aviso || 'apareceu!'));
  }
  // Portais preservam a forma; renascimento e deslocamentos internos a encerram.
  levar(p, destino, {preservarForma = false} = {}) {
    p.mobAtacado = null;
    this.limparEfeitosFormaPiccolo(p);
    if (!preservarForma) { p.forma = 'base'; p.formaAte = 0; }
    atualizarBarraPadrao(p);
    p.granadaPiccoloLancada = null; p.makankosappoAtivo = null;
    this.events = this.events.filter(e => e.type !== 'granadaPiccoloImpacto' || e.playerId !== p.id);
    p.genkiLancado = null; p.genkiDirecao = null; p.ryuken = null; p.finalFlashAtivo = null; p.bigBangLancado = null;
    this.projectiles = this.projectiles.filter(s => !['ryuken', 'bigBangAttack', 'purificador', 'bigBangKame', 'granadaPiccolo'].includes(s.kind) || s.owner !== p.id);
    this.genkiCharges = this.genkiCharges.filter(g => g.owner !== p.id);
    this.projectiles = this.projectiles.filter(s => s.kind !== 'genki' || s.owner !== p.id);
    this.kamehamehas = this.kamehamehas.filter(k => k.owner !== p.id);
    p.planet = destino.planet; p.area = destino.area; p.x = destino.chegada.x; p.y = destino.chegada.y;
    p.abatesRecentes = []; p.saidaSegura = null; p.autoHunt = false; p.moveTo = null; p.targetId = null; p.charge = null; p.chocolateLancado = null; p.booLancado = null; p.rota = null; p.input = { x: 0, y: 0 };
    p.seguroAte = this.time + CONFIG.chegadaSegura;
    // Entrou numa hunt: a cópia dele já existe ao chegar (não espera o próximo tick).
    if (!p.observacaoCriador && huntInstanciada(p.area)) this.garantirInstancia(p, p.area);
    // Cidade: cada chegada vai para a instância mais cheia com vaga (Pedro, 10/12/2026).
    p.postoDepot = null; this.sairDaCidade(p);
    if (p.connected && !p.observacaoCriador && cidadeInstanciada(p)) this.entrarNaCidade(p);
    this.telemetria?.('mapa_entrou', { personagem: p.personagemId ?? p.id, planeta: p.planet, area: p.area ?? null, nivel: p.level });
  }
  usePortal(p, destinoId) {
    const portal = portaisNoLugar(p.planet, p.area, p.salaTreino?.retorno ?? (p.salaSelo ? p.salaSelo.retorno.area ?? 'terra' : undefined))
      .find(o => o.destinos.includes(destinoId) && distance(p, o) <= RAIO_PORTAL + 45);
    // Sala do Selo / Sala Infernal: sair pelo portal é desistir da luta; volta ao ponto onde usou o item.
    if (portal && p.salaSelo) { const t = textosDaSala(p.salaSelo); this.sairDaSalaSelo(p, 'Você saiu da ' + t.sala + ': o ' + t.chefe + ' fugiu e ' + t.item + ' se perdeu.'); return { ok: true }; }
    const destino = lugar(destinoId);
    if (!portal || !destino) return this.reject(p, 'Chegue perto de um portal para viajar.');
    if (destino.area === AREA_ILHA && !ilhaLiberada(p)) return this.reject(p, 'A Ilha da Arena abre durante a Saga do Cell: vença o Cell Semiperfeito no Deserto das Mesas.');
    if (destinoId === SALA_TREINO.id) entrarNaSalaTreino(this, p);
    else if (!this.sairDaSalaTreino(p)) this.levar(p, destino, {preservarForma:true});
    const aviso = destino.nivel && p.level < destino.nivel[0] ? ' Recomendado a partir do nível ' + destino.nivel[0] + '. Abaixo do recomendado, você recebe mais dano dos inimigos.' : '';
    this.notify(p, 'Portal: ' + destino.name + '.' + aviso); return { ok: true };
  }
  iniciarObservacaoCriador(p, alvo = null) {
    p.observacaoCriador = { alvo, invisivel: true };
    p.input = { x: 0, y: 0 };
    p.autoHunt = false;
    p.moveTo = p.rota = p.targetId = p.charge = p.ryuken = p.genkiLancado = null;
    p.makankosappoAtivo = p.finalFlashAtivo = p.chocolateLancado = p.booLancado = null;
    p.granadaPiccoloLancada = p.bigBangLancado = p.bigBangKameLancado = p.purificadorLancado = null;
    const outroDono = efeito => efeito.owner !== p.id;
    this.projectiles = this.projectiles.filter(outroDono);
    this.kamehamehas = this.kamehamehas.filter(outroDono);
    this.genkiCharges = this.genkiCharges.filter(outroDono);
    for (const mapa of [this.combateBoo.clones, this.combateBoo.efeitos]) {
      for (const [id, entidade] of mapa) if (entidade.ownerId === p.id) mapa.delete(id);
    }
  }
  alvoDaObservacao(p) {
    const alvo = p.observacaoCriador?.alvo;
    return alvo?.connected && !alvo.observacaoCriador && !alvo.salaTreino && this.players.get(alvo.id) === alvo ? alvo : null;
  }
  setInput(id, data) {
    const p = this.players.get(id); if (!p || !p.connected || p.observacaoCriador) return;
    let x = clamp(Number(data.x) || 0, -1, 1), y = clamp(Number(data.y) || 0, -1, 1);
    if (Math.hypot(x, y) > 1) ({ x, y } = norm(x, y));
    p.input = { x, y }; p.inputAt = this.time;
    if (x || y) { p.autoHunt = false; p.moveTo = null; p.facing = norm(x, y); }
    if (Number.isFinite(data.aimX) && Number.isFinite(data.aimY)) { const w = PLANETS[p.planet] || PLANETS.namek; p.aim = { x: clamp(data.aimX, 0, w.w), y: clamp(data.aimY, 0, w.h) }; }
  }
  // Pose de disparo de uma técnica ou do soco ainda na tela (mesmas janelas que o cliente usa para desenhar a pose).
  // No Auto Hunt o corpo fica parado enquanto ela dura; antes ele seguia andando e a pose deslizava (Pedro, 03/12/2026).
  // Fenda aberta para onde o Auto Hunt deve ir (opção do jogador, desmarcada a cada login).
  fendaDoAutoHunt(p) {
    const f = p.fenda?.aberta;
    return p.autoFenda && f && f.area === p.area && p.hp > 0 && this.time >= (p.fendaTentarEm ?? 0) && !this.mobAtacando(p) ? f : null;
  }

  // Algum mob vivo por perto está atacando o jogador (ele é o alvo e tem ameaça)? A fenda espera esses morrerem.
  // Mob que o Auto Hunt deixou de lado (sem caminho) não segura a ida para a fenda.
  mobAtacando(p) {
    for (const m of this.mobs.values()) if (m.hp > 0 && m.alvoId === p.id && m.ameaca?.has(p.id) && this.mesmoLugar(p, m) && distance(p, m) < CONFIG.autoHuntRaio
      && this.podeEnfrentarMob(p, m) && (p.ignorar?.[m.id] || 0) <= this.time) return m;
    return null;
  }

  emPoseDeDisparo(p) {
    const t = this.time, dono = x => x?.owner === p.id;
    return this.events.some(e => e.playerId === p.id && (e.type === 'punch' || e.type === 'kiShot') && t - e.at < .36)
      // Feixes (Kamehameha, Galick): só o quadro de soltar (0,5 s, coluna 2 da pose). Depois ele volta a andar e o
      // feixe segue do ponto de onde saiu, sem a pose (parar até o impacto deixaria a caça lenta demais).
      || this.kamehamehas.some(k => dono(k) && !k.finalFlash && t - k.started < .5)
      || (p.purificadorLancado && t - p.purificadorLancado.started < PURIFICADOR.poseDisparo)
      || (p.bigBangKameLancado && t - p.bigBangKameLancado.started < BIG_BANG_KAME.poseDisparo)
      || (p.bigBangLancado && t - p.bigBangLancado.started < BIG_BANG_ATTACK.poseDisparo)
      || (p.chocolateLancado && t - p.chocolateLancado.started < .24)
      || (p.booLancado && t - p.booLancado.started < .32)
      || (Number.isFinite(p.genkiLancado) && t - p.genkiLancado < .35)
      // Ryuken: braço esticado logo depois que o dragão sai; o dragão segue voando sozinho, como os feixes.
      || (Number.isFinite(p.ryukenLancado) && t - p.ryukenLancado < RYUKEN.sustentacao);
  }
  podeEnfrentarMob(p, mob) { return !mob?.dono || mob.dono === (p?.ownerId ?? p?.id); }
  targetOf(p) {
    const mob = this.mobs.get(p.targetId);
    if (mob && mob.hp > 0 && this.mesmoLugar(p, mob) && this.podeEnfrentarMob(p, mob)) return mob;
    const player = this.players.get(p.targetId);
    if (player && this.canPvp(p, player)) return player;
    return null;
  }
  // Alvo de técnica pelo id: um mob ou, no duelo, o adversário.
  alvoPorId(id) {
    const mob = this.mobs.get(id); if (mob) return mob;
    const jogador = this.players.get(id);
    return jogador && this.duelos.emLuta(jogador) ? jogador : undefined;
  }
  // Quem as técnicas de `ref` (jogador, projétil ou efeito dele) podem atingir: os mobs ou, no duelo, só o adversário.
  alvosDeTecnica(ref) {
    const p = this.players.get(ref.ownerId ?? ref.owner ?? ref.id);
    if (!p?.dueloId) return this.mobs.values();
    const outro = this.duelos.adversario(p);
    return outro && this.canPvp(p, outro) ? [outro] : [];
  }
  // PvP só numa área marcada como pvp, entre os dois do mesmo duelo (30/12/2026).
  canPvp(a, b) {
    if (!a || !b || a.id === b.id || !a.connected || !b.connected || a.hp <= 0 || b.hp <= 0) return false;
    return this.mesmoLugar(a, b) && Boolean(areaPorId(a.area)?.pvp) && this.duelos.podemLutar(a, b);
  }
  // Distância até a borda do corpo do alvo: mob grande (Oozaru) é alcançado de mais longe.
  distanciaAoCorpo(a, b) { return Math.max(0, distance(a, b) - (b.corpo || 0)); }
  nearestMob(p, radius = 350, aceita = null) {
    let best = null, d = radius;
    for (const m of this.alvosDeTecnica(p)) {
      if (m.hp <= 0 || !this.mesmoLugar(p, m) || !this.podeEnfrentarMob(p, m) || (aceita && !aceita(m))) continue;
      const dd = this.distanciaAoCorpo(p, m); if (dd < d) { d = dd; best = m; }
    }
    return best;
  }
  // Chefes alcançáveis vêm antes dos comuns. Entre chefes, reage primeiro a quem mira o jogador ou seus clones.
  // Alvo indeciso (relato de 22/12/2026, Campos de Lava): um Oozaru a 700 em linha reta (o raio) e a ~2.000 pelo
  // caminho, contornando o vulcão, era pego, o contorno afastava o jogador além do raio, o alvo caía, a patrulha
  // trazia de volta e ele era pego de novo, sem fim. Agora: (1) o alvo atual não cai pelo raio em linha reta (só pelo
  // caminho); (2) mob comum só conta se o caminho por terra couber em DESVIO_MAXIMO_CACA × o raio.
  alvoMaisProximo(p, raio = CONFIG.autoHuntRaio) {
    if (p.dueloId) return [...this.alvosDeTecnica(p)][0] ?? null;   // duelo no automático: o alvo é o adversário
    const vivos = [...this.mobs.values()].filter(m => m.hp > 0 && !naZonaSegura(m) && this.mesmoLugar(p, m)
      && this.podeEnfrentarMob(p, m) && (distance(p, m) < raio || m.id === p.targetId) && (p.ignorar?.[m.id] || 0) <= this.time);
    const ehChefe = m => m.raro || CHEFES.has(m.type);
    const alcançavel = m => {
      if (distance(p, m) < 49) return true;
      const pontos = caminhoPorTerra(p.planet, p, m, p.area, 40, true);
      return Boolean(pontos) && (ehChefe(m) || comprimentoDoCaminho(p, pontos) <= raio * DESVIO_MAXIMO_CACA);
    };
    const atual = this.mobs.get(p.targetId);
    const miraJogador = id => id === p.id || this.combateBoo.clones.get(id)?.ownerId === p.id;
    const ameaca = m => Number(miraJogador(m.alvoId) || miraJogador(m.telegraph?.alvoId));
    const chefes = vivos.filter(ehChefe).sort((a, b) =>
      ameaca(b) - ameaca(a) || Number(b === atual) - Number(a === atual) || distance(p, a) - distance(p, b));
    const chefe = chefes.find(alcançavel);
    if (chefe) return chefe;

    const comuns = vivos.filter(m => !ehChefe(m)).sort((a, b) => distance(p, a) - distance(p, b));
    const abatidos = p.abatesRecentes ?? [];
    if (atual && comuns.includes(atual) && alcançavel(atual)) {
      const maisPerto = comuns.find(m => m !== atual && distance(p, m) + 35 < distance(p, atual) && !abatidos.includes(m.id) && alcançavel(m));
      if (maisPerto) {
        p.alvosRecentes = [...(p.alvosRecentes || []), maisPerto.id].slice(-3);
        return maisPerto;
      }
      return atual;
    }
    // Prefere um novo spawn ao já abatido, dentro do raio de caça e com caminho livre.
    // Só busca outras rotas enquanto escolhe um alvo. Se não houver alternativa, repete.
    const alcancaveis = comuns.filter(alcançavel);
    const aindaNaoAbatidos = alcancaveis.filter(m => !abatidos.includes(m.id));
    const opcoes = aindaNaoAbatidos.length ? aindaNaoAbatidos : alcancaveis;
    if (!opcoes.length) return null;
    const recentes = p.alvosRecentes || [];
    // O primeiro alvo continua sendo o mais próximo. Depois de cada abate, varia entre
    // inimigos alcançáveis a no máximo 35 unidades do mais próximo, sem repetir os três
    // últimos quando há alternativas. A margem respeita a prioridade e a histerese atuais.
    const maisPerto = distance(p, opcoes[0]);
    const grupo = recentes.length ? opcoes.filter(m => distance(p, m) <= maisPerto + 35) : [opcoes[0]];
    const novos = grupo.filter(m => !recentes.includes(m.id));
    const escolhas = novos.length ? novos : grupo;
    const escolhido = escolhas[Math.min(escolhas.length - 1, Math.floor(this.random() * escolhas.length))];
    p.alvosRecentes = [...recentes, escolhido.id].slice(-3);
    return escolhido;
  }
  // Entre combates, patrulha pontos de nascimento espalhados pela hunt. Evita repetir os três
  // últimos pontos para sair da mesma área e encontrar outros inimigos.
  proximaPatrulha(p) {
    const historico = p.patrulhasRecentes || [];
    let pontos = [...this.mobs.values()].filter(m => this.mesmoLugar(p, m) && distance(p, { x: m.homeX, y: m.homeY }) > 350 && !historico.includes(m.id));
    if (!pontos.length) pontos = [...this.mobs.values()].filter(m => this.mesmoLugar(p, m) && distance(p, { x: m.homeX, y: m.homeY }) > 120);
    if (!pontos.length) return null;
    const ponto = pontos[Math.min(pontos.length - 1, Math.floor(this.random() * pontos.length))];
    p.patrulhasRecentes = [...historico, ponto.id].slice(-3);
    return { id: ponto.id, x: ponto.homeX, y: ponto.homeY };
  }
  // Sai por um caminho livre antes de procurar alvos, mesmo que haja mobs ao lado.
  saidaDaZonaSegura(p) {
    const q = zonaSeguraDaHunt(p.area), candidatos = [];
    if (!q) return null;   // no Depot não há mob para caçar
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16, ponto = { x: q.x + q.w / 2 + Math.cos(a) * 145, y: q.y + q.h / 2 + Math.sin(a) * 145 };
      if (pesLivres(p.planet, ponto.x, ponto.y, 15, p.area) && caminhoPorTerra(p.planet, p, ponto, p.area, 0)) candidatos.push(ponto);
    }
    return candidatos.sort((a, b) => distance(p, a) - distance(p, b))[0] || null;
  }
  aimDirection(p, target = null) {
    if (target) return norm(target.x - p.x, target.y - p.y);
    if (p.aim) return norm(p.aim.x - p.x, p.aim.y - p.y);
    return p.facing;
  }
  action(id, data, carteiraPremium) {
    const resultado = this.processarAcao(id, data, carteiraPremium);
    const p = this.players.get(id);
    if (resultado.ok && p?.bonusPremium.capacidadeRetida) atualizarCapacidade(p);
    return resultado;
  }
  processarAcao(id, data, carteiraPremium) {
    const p = this.players.get(id); if (!p || !p.connected || p.observacaoCriador || p.hp <= 0) return { ok: false, reason: 'Personagem indisponível.' };
    const kind = data.type;
    if (p.salaTreino && ['usarConsumivel','food','seed','potion','godmode','godmodeConfig','godmodeGrantItem','godmodeSpawnBoss','abrirJarra','usarPassagem','usarLuaCheia'].includes(kind))
      return this.reject(p, 'Use os controles da Sala de Treino para ajustar os recursos de teste.');
    const bloqueioDuelo = this.duelos.bloqueio(p, kind); if (bloqueioDuelo) return this.reject(p, bloqueioDuelo);
    if (kind === 'desafiarDuelo') return this.duelos.desafiar(p, data.nome);
    if (kind === 'responderDuelo') return this.duelos.responder(p, String(data.de ?? ''), data.aceitar === true);
    if (kind === 'desistirDuelo') return this.duelos.desistir(p);
    if (kind === 'salaTreinoRecursos') {
      if (!p.salaTreino) return {ok:false, reason:'Entre na Sala de Treino.'};
      if (data.recurso === 'ki') p.ki = p.stats.ki;
      else if (data.recurso === 'hp') p.hp = p.stats.hp * .3;
      else if (data.recurso === 'medicoes') {
        p.salaTreino.ultimoDano = p.salaTreino.danoTotal = p.salaTreino.acertos = 0;
        p.salaTreino.ultimaTecnica = null;
      } else return {ok:false};
      return {ok:true};
    }
    if (kind === 'restaurarBarraPadrao') {
      p.barraTecnicas = barraPadrao({}, p.seedSelected, p.level, p.forma, p.vocacao);
      p.barraPersonalizada = false;
      p.barraKameManual = false;
      return { ok: true };
    }
    if(kind==='configurarBarra'){
      if(!Array.isArray(data.slots)||data.slots.length!==8||data.slots.some(v=>v!==null&&typeof v!=='string'))return {ok:false,reason:'Barra inválida.'};
      const validada=barraValida(data.slots);
      if(validada.some((v,i)=>v!==data.slots[i]))return {ok:false,reason:'Técnica inválida ou repetida.'};
      if (p.vocacao !== 'vegeta' && validada.includes('skill:galick')) return this.reject(p, 'O Galick Gun é exclusivo do Vegeta.');
      if (p.vocacao !== 'vegeta' && validada.includes('skill:finalFlash')) return this.reject(p, 'O Final Flash é exclusivo do Vegeta.');
      if (p.vocacao !== 'vegeta' && validada.includes('skill:bigBangAttack')) return this.reject(p, 'O Big Bang Attack é exclusivo do Vegeta.');
      if (validada.some(id => id?.startsWith('skill:') && !tecnicaDaVocacao(id, p.vocacao))) return this.reject(p, 'Técnica indisponível para esta vocação.');
      if (validada.some(id => id?.startsWith('form:') && !tecnicaDaVocacao(id, p.vocacao))) return this.reject(p, 'Transformação indisponível para esta vocação.');
      if(validada[1]!==p.barraTecnicas[1])p.barraKameManual=true;
      p.barraTecnicas=validada;p.barraPersonalizada=true;return {ok:true};
    }
    if (kind === 'montaria') {
      if (data.valor !== null && !montariaValida(data.valor)) return this.reject(p,'Montaria inválida.');
      if (data.valor === 'nimbus-vip' && !vipMontariaAtiva(p,this.agora())) return this.reject(p,'A Nimbus VIP exige VIP ativo.');
      if (data.valor !== null) p.montariaPreferida = data.valor;
      p.montaria = data.valor;
      return {ok:true};
    }
    if(kind==='skin'){
      const skin=String(data.skin||'');
      if (p.vocacao !== 'goku' && skin !== 'base') return this.reject(p, 'Skin indisponível para esta vocação.');
      const forma=skin==='base'?{nivel:1}:FORMAS.find(f=>f.forma===skin&&(!f.vocacoes||f.vocacoes.includes(p.vocacao)));
      if(skin!=='natalino'&&!forma)return this.reject(p,'Skin inválida.');
      p.skin=skin;return{ok:true};
    }
    if(kind==='atribuirConsumivelHotkey'){
      if(![7,8].includes(data.slot)||!consumivelValido(data.item)||!(p.inventory[data.item]>0))return {ok:false,reason:'Arraste um consumível da mochila para os slots 7 ou 8.'};
      p.hotkeysConsumiveis[data.slot]=data.item;return {ok:true};
    }
    if(kind==='removerConsumivelHotkey'){
      if(![7,8].includes(data.slot)||p.hotkeysConsumiveis[data.slot]!==data.item||!consumivelValido(data.item))return {ok:false};
      p.hotkeysConsumiveis[data.slot]=null;return {ok:true};
    }
    if(kind==='usarConsumivelHotkey'){
      if(![7,8].includes(data.slot))return {ok:false};
      const uso=acaoConsumivel(p.hotkeysConsumiveis[data.slot]);return uso?this.action(id,uso):{ok:false};
    }
    // Reorganizar/dividir/descartar pilhas na mochila: o cliente manda só a OPERAÇÃO (por índice de espaço) e o
    // servidor aplica sobre os slots atuais dele. Operação (não layout inteiro) evita corrida com loot/uso que
    // mudam os totais enquanto se arrasta. Mover/dividir não mexem nos totais; descartar reduz o total da pilha.
    if (kind === 'equiparItem') return this.equiparItem(p, data.item, { slot: data.slot, de: data.de });
    if (kind === 'desequiparItem') return this.equiparItem(p, null, { slot: data.slot, esperado: data.item, para: data.para });
    if(kind==='moverSlot') return moverSlotMochila(p,Math.floor(Number(data.de)),Math.floor(Number(data.para)))?{ok:true}:{ok:false};
    if(kind==='dividirSlot') return dividirSlotMochila(p,Math.floor(Number(data.de)),data.quantidade)?{ok:true}:{ok:false};
    if (acaoDeDeposito(kind)) {
      // Depósito do Depot (30/12/2026): só abre com o jogador num posto do salão.
      this.atualizarPostoDepot(p);
      if (!p.postoDepot) return this.reject(p, 'Entre num lugar livre do Depot para usar o depósito.');
      return executarDeposito(p, data);
    }
    if (kind === 'autoloot') {
      // Autoloot (Pedro, 02/12/2026): marca ou desmarca um item para não ser recolhido dos drops.
      if (typeof data.item !== 'string' || !Object.hasOwn(CONFIG.itemWeights, data.item)) return { ok: false, reason: 'Item inválido.' };
      const nome = ITENS_NEGOCIAVEIS[data.item]?.nome ?? data.item;
      // Venda automática (29/12/2026): guardar, vender ou ignorar; um item fica em uma lista só.
      if (data.modo !== undefined) {
        if (!['guardar', 'vender', 'ignorar'].includes(data.modo)) return { ok: false, reason: 'Opção inválida.' };
        if (data.modo === 'vender' && !podeVenderAutomatico(data.item)) return this.reject(p, nome + ' não pode ser vendido automaticamente.');
        const lista = data.modo === 'vender' ? 'lootVenda' : data.modo === 'ignorar' ? 'lootIgnorado' : null;
        if (lista && !p[lista].includes(data.item) && p[lista].length >= LIMITE_LOOT_IGNORADO) return this.reject(p, 'Lista de itens do Autoloot cheia.');
        for (const chave of ['lootVenda', 'lootIgnorado']) p[chave] = p[chave].filter(id => id !== data.item);
        if (lista) p[lista] = [...p[lista], data.item];
        this.notify(p, 'Autoloot: ' + nome + (data.modo === 'guardar' ? ' vai para a mochila.' : data.modo === 'ignorar' ? ' não será mais recolhido.'
          : p.bonusPremium.venda ? ' será vendido assim que cair.' : ' será vendido quando você ativar a venda automática.'));
        return { ok: true };
      }
      if (data.recolher === true) {
        p.lootIgnorado = p.lootIgnorado.filter(id => id !== data.item);
        this.notify(p, 'Autoloot: ' + nome + ' volta a ser recolhido.');
      } else if (!p.lootIgnorado.includes(data.item)) {
        if (p.lootIgnorado.length >= LIMITE_LOOT_IGNORADO) return this.reject(p, 'Lista de itens ignorados cheia.');
        p.lootIgnorado = [...p.lootIgnorado, data.item]; p.lootVenda = p.lootVenda.filter(id => id !== data.item);
        this.notify(p, 'Autoloot: ' + nome + ' não será mais recolhido.');
      }
      return { ok: true };
    }
    if (kind === 'trocaOferecer') {
      // Safe Trade (19/12/2026): "Trocar com…" pela mira, ou "Oferecer na troca" para responder.
      const alvo = typeof data.alvo === 'string' ? this.players.get(data.alvo) : null;
      if (data.alvo !== undefined && !alvo) return this.reject(p, 'Personagem não encontrado.');
      const r = this.trocas.oferecer(p, alvo, { item: data.item, quantidade: data.quantidade }, this.time);
      if (!r.ok) return this.reject(p, r.reason);
      const t = this.trocas.de(p), outro = this.players.get(t.a.id === p.id ? t.b.id : t.a.id);
      const nome = ITENS_NEGOCIAVEIS[data.item].nome, oferta = data.quantidade + ' × ' + nome;
      if (r.resposta) { this.notify(outro, p.name + ' ofereceu ' + oferta + ' na troca.'); this.notify(p, 'Você ofereceu ' + oferta + '.'); }
      else { this.notify(outro, p.name + ' quer trocar com você: ' + oferta + '. Responda com um item pela janela de troca.'); this.notify(p, 'Pedido de troca enviado para ' + outro.name + '.'); }
      return { ok: true };
    }
    if (kind === 'trocaAceitar' || kind === 'trocaRejeitar') {
      const t = this.trocas.de(p), outro = t && this.players.get(t.a.id === p.id ? t.b.id : t.a.id);
      const r = kind === 'trocaAceitar' ? this.trocas.aceitar(p, this.players) : this.trocas.rejeitar(p);
      if (r.cancelada) { for (const id of r.avisar) { const q = this.players.get(id); if (q) { q.trocaId = null; this.notify(q, r.reason); } } return { ok: r.ok, ...(r.ok ? {} : { reason: r.reason }) }; }
      if (!r.ok) return this.reject(p, r.reason);
      if (r.concluida) { for (const [q, texto] of r.mensagens) { q.trocaId = null; this.notify(q, texto); } return { ok: true, concluida: true }; }
      if (outro) this.notify(outro, p.name + ' aceitou a troca.');
      return { ok: true };
    }
    if (kind === 'godmodeProficiencia') {
      // Teste da Proficiência (God Mode): define o nível da arma; a proficiência real volta ao desligar o God Mode.
      if (!p.godmode) return { ok: false, reason: 'Ative o God Mode para testar a proficiência.' };
      const r = definirNivelProficiencia(p, data.arma, data.nivel);
      if (!r.ok) return this.reject(p, r.reason);
      atualizarAtributosEquipamento(p);
      return r;
    }
    if (kind === 'proficiencia') {
      // Proficiência de Armas (18/12/2026): escolhas da janela; trocar é livre e de graça.
      const r = aplicarEscolhasProficiencia(p, data.arma, data.escolhas);
      if (!r.ok) return this.reject(p, r.reason);
      atualizarAtributosEquipamento(p);   // vida, Ki, defesa, regenerações, recarga e velocidade da arma
      this.notify(p, 'Proficiência de ' + NOVOS_ITENS[data.arma].nome + ': bônus aplicados.');
      return r;
    }
    if(kind==='descartarSlot') return descartarSlotMochila(p,Math.floor(Number(data.de)))?{ok:true}:{ok:false};
    if(kind === 'huntAnalyzerReset'){p.huntAnalyzer=novaSessao();return {ok:true};}
    if (kind === 'target') {
      const candidate = this.mobs.get(data.id) || this.players.get(data.id);
      if (candidate && !candidate.observacaoCriador && candidate.id !== p.id && this.podeEnfrentarMob(p, candidate)) p.targetId = candidate.id;
      return { ok: true };
    }
    if (kind === 'pedirEncontro') return this.pedirEncontro(p, data.nome);
    if (kind === 'responderEncontro') return this.responderEncontro(p, String(data.de ?? ''), data.aceitar === true);
    if (kind === 'chat') {
      const texto = String(data.texto ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!texto) return { ok: false };
      if (data.canal === 'privado') {
        const nome = typeof data.destinatario === 'string' ? data.destinatario.normalize('NFKC').trim().toLocaleLowerCase('pt-BR') : '';
        if (!nome) return { ok:false, reason:'Informe o nome do destinatário.' };
        const alvo = [...this.players.values()].find(j => j.connected && !j.observacaoCriador && j.name.toLocaleLowerCase('pt-BR') === nome);
        if (!alvo) return { ok:false, reason:'Ninguém com esse nome está online.' };
        if (alvo === p) return { ok:false, reason:'Escolha outro personagem para conversar.' };
        this.emit('chatPrivado', { remetenteId:p.id, destinatarioId:alvo.id, nome:p.name, destinatario:alvo.name, texto });
        return { ok: true };
      }
      const canal = data.canal ?? 'local';
      if (!['global', 'local', 'trade'].includes(canal)) return { ok: false, reason:'Canal de chat inválido.' };
      const lugar = canal === 'local' ? { planet:p.planet, area:p.area || null, instancia:this.instanciaDe(p), playerId:p.id } : {};
      this.emit('chat', { nome:p.name, texto, canal, ...lugar });
      return { ok: true };
    }
    if(kind==='preferencias'){p.preferencias=preferenciasValidas(data.valor);return{ok:true};}
    if(kind==='resgatarMissao')return resgatarMissao(this,p,data.id);
    if(kind==='aceitarTask')return aceitarTask(p,data.id);
    if(kind==='aceitarMissao')return aceitarMissao(this,p,data.id);
    if(kind==='acompanharMissao'){
      const m=data.id===null?null:listarMissoes(p).find(m=>m.id===data.id);
      if(data.id!==null&&(!m||m.categoria==='task'&&!['andamento','concluida'].includes(m.estado)))return{ok:false};
      p.missoes.acompanhada=data.id;return{ok:true};
    }
    if(kind==='correio')return acaoCorreio(p,data);
    if (kind === 'lerNovidades') {
      if (!Array.isArray(data.ids) || data.ids.length > 100 || data.ids.some(id => typeof id !== 'string')) return { ok:false };
      for (const n of p.novidades) if (data.ids.includes(n.id)) n.lida = true;
      return { ok:true };
    }
    if (kind === 'configurarComboAutoHunt') {
      const combo = validarCombo(data.combo, p.vocacao);
      if (!combo) return this.reject(p, 'Configuração de combo inválida.');
      p.comboAutoHunt = combo;
      p.proximoIndiceCombo = 0;
      const buffAplicado = this.aplicarBuffDoCombo(p);
      return { ok: true, combo, buffAplicado };
    }
    if (kind === 'toggle') {
      if (data.key === 'autoHealExtra') {
        if (!tecnicaDaVocacao('skill:'+REGENERACAO_NAMEKUSEIJIN.id,p.vocacao) || typeof data.value !== 'boolean') return { ok:false };
      } else if (!['autoAttack', 'autoSkills', 'autoFood', 'autoKi', 'autoEnergyPotion', 'autoSeed', 'autoHeal', 'autoFenda', 'autoPocaoXp', 'autoExtensor', 'autoVenda'].includes(data.key)) return { ok: false };
      p[data.key] = Boolean(data.value); return { ok: true };
    }
    // Aba Consumíveis do Auto Hunt: qual poção de XP, extensor ou comida usar (null = nenhum / comida automática).
    if (kind === 'escolherConsumivelAuto') {
      const campos = { pocaoXp: ['pocaoXpAuto', pocaoXpValida], extensor: ['extensorAuto', extensorValido], comida: ['comidaEscolhida', comidaValida] };
      const campo = Object.hasOwn(campos, data.campo) ? campos[data.campo] : null;
      if (!campo || (data.item !== null && !campo[1](data.item))) return { ok: false };
      p[campo[0]] = data.item; if (data.campo === 'comida') p.avisoComidaEscolhida = false;
      return { ok: true };
    }
    if (kind === 'godmode') {
      aplicarGodmode(p, !p.godmode);
      p.proximoIndiceCombo = 0;
      this.revalidarFormaAposGodmode(p);
      this.notify(p, p.godmode ? 'God Mode de teste ligado no nível ' + p.level + '.' : 'God Mode desligado: status reais restaurados.');
      return { ok: true };
    }
    if (kind === 'godmodeConfig') {
      const options = data.options;
      if (!options || !Number.isSafeInteger(options.level) || options.level < 1 || options.level > CONFIG.progression.nivelMaximo ||
        ['hpInfinite','kiInfinite','zeniInfinite','capacityInfinite'].some(key => typeof options[key] !== 'boolean') ||
        ['cooldownNormal','velocidadeMaxima'].some(k => options[k] !== undefined && typeof options[k] !== 'boolean'))
        return { ok: false, reason: 'Configuração de God Mode inválida.' };
      if (options.cooldownNormal !== undefined && options.cooldownNormal !== p.godmodeOptions.cooldownNormal)
        p.proximoIndiceCombo = 0;
      configurarGodmode(p, opcoesGodmodeValidas({ ...p.godmodeOptions, ...options }));
      if (p.godmode) this.revalidarFormaAposGodmode(p);
      return { ok: true };
    }
    if (kind === 'godmodeGrantItem') {
      const item = Object.hasOwn(ITENS_NEGOCIAVEIS, data.item) ? ITENS_NEGOCIAVEIS[data.item] : null, quantidade = data.quantidade;
      if (!p.godmode) return { ok: false, reason: 'Ative o God Mode para pegar itens de teste.' };
      if (Object.hasOwn(ITENS_PREMIUM, data.item) && !this.beneficiosDeTeste)
        return this.reject(p, 'Itens premium de teste estão disponíveis somente em desenvolvimento.');
      if (!item || !Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 9999 || (p.inventory[item.id] || 0) + quantidade > 99999)
        return { ok: false, reason: 'Item ou quantidade inválidos.' };
      if (!this.addItem(p, item.id, quantidade)) return this.reject(p, 'Libere espaço ou capacidade na mochila de teste.');
      this.notify(p, '+' + quantidade + ' × ' + item.nome + ' adicionado à mochila de teste.');
      return { ok: true };
    }
    if (kind === 'testePerfilClasses') {
      // Troca a versão das classes para todo o servidor, só em desenvolvimento; ao religar volta ao padrão.
      if (!this.beneficiosDeTeste || !p.godmode || !Object.hasOwn(PERFIS_CLASSES, data.perfil)) return { ok: false, reason: 'Teste indisponível.' };
      this.perfilClasses = PERFIS_CLASSES[data.perfil];
      for (const q of this.players.values()) this.notify(q, 'Classes em teste: ' + NOMES_PERFIS[data.perfil] + '.');
      return { ok: true };
    }
    if (kind === 'godmodeSpawnBoss') {
      if (!p.godmode) return { ok:false, reason:'Ative o God Mode para invocar chefes de teste.' };
      const escolha = CHEFES_TESTE.find(b => b.id === data.boss);
      if (!escolha) return { ok:false, reason:'Chefe inválido.' };
      if (escolha.pessoal) {
        // Chefe de saga: nasce só para quem invocou (teste), no ponto de sempre; não conta para a saga.
        const vivo = [...this.mobs.values()].find(m => m.dono === p.id && m.type === escolha.type && m.area === escolha.area);
        if (vivo) return { ok:false, reason:vivo.name + ' já está vivo em ' + areaPorId(escolha.area).name + '.' };
        const pt = this.pontoDoChefeDaSaga(escolha);
        const m = this.addMob(escolha.type, pt.x, pt.y, escolha.area); m.dono = p.id; m.teste = true; m.homeX = m.x; m.homeY = m.y;
        this.notify(p, m.name + ' invocado em ' + areaPorId(escolha.area).name + ', só para você (teste, não conta para a saga).');
        return { ok:true };
      }
      // O chefe por tempo vive na cópia da hunt de quem invoca (abre a cópia se ainda não existe).
      if (huntInstanciada(escolha.area) && this.moldesHunt.has(escolha.area)) this.garantirInstancia(p, escolha.area);
      const chefe = [...this.mobs.values()].find(m => m.type === escolha.type && m.area === escolha.area && (!m.instancia || m.instancia === p.id));
      if (!chefe) return { ok:false, reason:'Este chefe não está disponível neste mundo.' };
      if (chefe.hp > 0) return { ok:false, reason:chefe.name + ' já está vivo em ' + areaPorId(chefe.area).name + '.' };
      // O mesmo ciclo de renascimento reposiciona o chefe no local próprio e limpa o estado de combate.
      chefe.deadUntil = this.time;
      this.updateMob(chefe, 0, {invocacaoDeTeste:true});
      this.notify(p, chefe.name + ' invocado em ' + areaPorId(chefe.area).name + '.');
      return { ok:true };
    }
    if (kind === 'healThreshold' || kind === 'automationThreshold') {
      const key = kind === 'healThreshold' ? 'healThreshold' : data.key;
      if (key === 'healExtraThreshold') {
        if (!tecnicaDaVocacao('skill:'+REGENERACAO_NAMEKUSEIJIN.id,p.vocacao)) return { ok:false };
      } else if (!['healThreshold', 'kiThreshold', 'energyPotionThreshold', 'seedThreshold'].includes(key)) return { ok:false };
      if (!Number.isInteger(data.value) || data.value < 1 || data.value > 100) return this.reject(p, 'Escolha um limite entre 1% e 100%.');
      p[key] = data.value; return { ok: true };
    }
    // Caça automática: roda a hunt inteira onde o jogador está (sem escolher região).
    if (kind === 'hunt') {
      const z = areaPorId(p.area);
      if (data.enabled !== false && (!z || z.segura || p.salaTreino)) return this.reject(p, 'A caça automática funciona dentro das hunts e no duelo. Entre por um portal da Vila.');
      p.saidaSegura = null; p.autoHunt = data.enabled !== false; p.moveTo = null; p.targetId = null; p.caca = null; p.patrulha = null; p.patrulhasRecentes = []; p.alvosRecentes = []; p.abatesRecentes = []; p.rota = null;
      if (p.autoHunt) {
        p.proximoIndiceCombo = 0;
        p.autoAttack = true; p.autoSkills = true; p.aim = null; this.notify(p, p.dueloId ? 'Luta automática ligada.' : 'Caça automática: ' + z.name);
      }
      return { ok: true };
    }
    if (kind === 'moveTo' && Number.isFinite(data.x) && Number.isFinite(data.y)) {
      p.autoHunt = false; const w = PLANETS[p.planet] || PLANETS.namek;
      if (p.planet === 'terra' && !p.area && postoEm(data.x, data.y) !== null && this.postosOcupadosPorOutros(p).has(postoEm(data.x, data.y))) return this.reject(p, 'Esse lugar do Depot está ocupado. Escolha outro ou espere alguém sair.');
      const plano = planejarClique(p.planet, p, { x: clamp(data.x, 30, w.w - 30), y: clamp(data.y, 30, w.h - 30) }, p.area);
      p.rota = null;
      p.moveTo = { ...plano.destino, pontos: plano.pontos, progresso: { x: p.x, y: p.y, em: this.time } };
      return { ok: true };
    }
    if (kind === 'selectSeed' && CONFIG.seedPotencies.includes(Number(data.potency))) { p.seedSelected = Number(data.potency); return { ok: true }; }
    if (kind === 'usarConsumivel') {
      if (consumivelPremium(data.item)) return this.usarItemPremium(p, ITENS_PREMIUM[data.item]);
      const item = Object.hasOwn(CONSUMIVEIS_LOOT, data.item) ? CONSUMIVEIS_LOOT[data.item] : null;
      if (!item) return this.reject(p, 'Consumível inválido.');
      return item.tipo === 'comida' ? this.useFood(p, data.item) : this.usePotion(p, data.item);
    }
    if (kind === 'abrirJarra') return this.abrirJarraSelada(p);
    if (kind === 'usarPassagem') return this.usarPassagemInfernal(p);
    if (kind === 'usarLuaCheia') return this.usarLuaCheia(p);
    if (kind === 'food') return this.useFood(p);
    if (kind === 'seed') return this.useSeed(p, Number(data.potency) || p.seedSelected);
    if (kind === 'potion') return this.usePotion(p);
    if (kind === 'buyAll') return this.buyAll(p,data.itens);
    if (kind === 'buy') return this.buy(p, data.item, data.quantidade);
    if (kind === 'sell') return this.sell(p);
    if (kind === 'venderSelecionados') return this.venderLoteNpc(p, data.itens);
    if (kind === 'venderItem') return this.venderItem(p,data.item,data.quantidade);
    // O que dá para anunciar: só o que está no Depot. Leitura, de qualquer lugar.
    if (kind === 'mercadoEstoque') return { ok: true, estoque: totaisDoDeposito(p.deposito) };
    if (['mercadoAnunciar','mercadoComprar','mercadoCancelar','mercadoReceber'].includes(kind)) {
      const metodo={mercadoAnunciar:'anunciar',mercadoComprar:'comprar',mercadoCancelar:'cancelar',mercadoReceber:'receber'}[kind];
      const vendedorId=metodo==='comprar'?this.mercado.ofertas.get(data.id)?.vendedorId:null;
      const resultado=metodo === 'anunciar' ? this.mercado.anunciar(p, data, this.time, carteiraPremium)
        : metodo === 'receber' ? this.mercado.receber(p) : this.mercado[metodo](p, data, carteiraPremium);
      if(!resultado.ok)return this.reject(p,resultado.reason);
      if(metodo==='comprar')this.avisarVenda(vendedorId,resultado);
      this.notify(p,({mercadoAnunciar:'Anúncio publicado. Os itens estão reservados no mercado.',mercadoComprar:'Compra concluída. O item está no seu Depot.',mercadoCancelar:'Anúncio cancelado. Itens devolvidos.',mercadoReceber:'Saldo de vendas recebido.'})[kind]);
      return resultado;
    }
    if (kind === 'transform') {
      return this.cast(p, 'transform', false, data.forma ?? null);
    }
    if (kind === 'portal') return this.usePortal(p, data.destino);
    if (kind === 'skill') return this.cast(p, data.skill);
    return { ok: false, reason: 'Ação inválida.' };
  }
  reject(p, reason) { this.notify(p, reason); return { ok: false, reason }; }
  // Drop do abate (DECIDIDO, Pedro, 01/12/2026): com as chances de sempre, vai direto para a mochila de quem matou,
  // a qualquer distância. Não existe item no chão: se não couber (peso ou espaço da grade), o item se perde. Isso
  // obriga o jogador a manter capacidade e espaço livres na mochila.
  entregarDrop(p, item, x, y, perdidos, quantidade = 1) {
    // Item que o jogador marcou para não recolher (Autoloot): some sem aviso e não conta no Loot Tracker.
    if (p.lootIgnorado?.includes(item)) return false;
    // Item marcado para vender: vira zeni na hora. Conta como drop e zeni da sessão, não como loot guardado (senão o saldo somaria duas vezes).
    const vendido = venderDropAutomatico(p, item, quantidade);
    if (vendido) {
      analisar(p, 'drops', quantidade, item); analisar(p, 'vendas', quantidade, item); analisar(p, 'zeni', vendido); analisar(p, 'zeniVendas', vendido);
      registrarAtividadePasse(p, 'coleta', 1, this.agora());
      this.emit('pickup', { x, y, playerId: p.id, item });
      return true;
    }
    // Marcado e não vendido só acontece no limite de zeni: o item vai para a mochila e o jogador é avisado (no máximo a cada 5 min).
    if (vendaNoLimite(p, item) && !(this.time < p.avisoLimiteVenda)) {
      p.avisoLimiteVenda = this.time + 300;
      this.notify(p, 'Venda automática parada: seu zeni está no limite. Os itens marcados vão para a mochila até você gastar.');
    }
    // Drop em quantidade: entra o que couber na mochila; o resto vai para o aviso de loot perdido.
    let entregues = 0;
    while (entregues < quantidade && this.addItem(p, item)) entregues++;
    if (entregues < quantidade)
      perdidos.push((ITENS_NEGOCIAVEIS[item]?.nome ?? item) + (quantidade > 1 ? ' ×' + (quantidade - entregues) : ''));
    if (!entregues) return false;
    analisar(p, 'drops', entregues, item); analisar(p, 'loot', entregues, item); registrarAtividadePasse(p, 'coleta', 1, this.agora());
    this.emit('pickup', { x, y, playerId: p.id, item });
    return true;
  }
  // Um aviso por abate com tudo o que se perdeu; no máximo um a cada 8 s para não lotar o chat no Auto Hunt.
  avisarLootPerdido(p, perdidos) {
    if (!perdidos.length || this.time - p.lastBagNotice <= 8) return;
    p.lastBagNotice = this.time;
    this.notify(p, 'Mochila cheia: ' + perdidos.join(', ') + (perdidos.length > 1 ? ' se perderam' : ' se perdeu') + '. Libere peso e espaço para não perder loot.');
  }
  addItem(p, key, count = 1) {
    if (!Object.hasOwn(CONFIG.itemWeights, key) || !Number.isSafeInteger(count) || count < 1) return false;
    if (!mochilaComporta(p, { [key]: count })) return false;
    p.inventory[key] = (p.inventory[key] || 0) + count; return true;
  }
  equiparItem(p, id, { slot, esperado, de, para }) {
    if (p.hp <= 0 || !p.connected) return this.reject(p, 'Personagem indisponível.');
    if (id !== null) {
      const item = Object.hasOwn(ITENS_NEGOCIAVEIS, id) ? ITENS_NEGOCIAVEIS[id] : null;
      if (!item?.slot || !(p.inventory[id] > 0)) return this.reject(p, 'Equipamento indisponível na mochila.');
      if (p.level < item.nivel)
        return this.reject(p, 'Este equipamento exige nível ' + item.nivel + '.');
      if (slot !== undefined && slot !== item.slot) return this.reject(p, 'Use o encaixe correspondente à peça.');
      slot = item.slot;
    }
    const anterior = Object.hasOwn(p.equipamentos, slot) ? p.equipamentos[slot] : null;
    if (id === null && (!anterior || anterior !== esperado)) return this.reject(p, 'O equipamento desse espaço mudou.');
    const slots = reconciliarSlots({ inventory: p.inventory, slots: p.slots, mochilaExpandida: p.mochilaExpandida });
    const indiceValido = n => Number.isInteger(n) && n >= 0 && n < slots.length;
    if (de !== undefined && (!indiceValido(de) || slots[de]?.item !== id))
      return this.reject(p, 'O item desse espaço da mochila mudou.');
    if (para !== undefined && (!indiceValido(para) || (slots[para] && slots[para].item !== anterior)))
      return this.reject(p, 'Solte a peça em um espaço livre ou sobre outra cópia dela.');
    if (id === anterior) return { ok: true };

    const inventory = { ...p.inventory };
    if (id) {
      inventory[id]--;
      if (de !== undefined && --slots[de].qty === 0) slots[de] = null;
    }
    if (anterior) {
      inventory[anterior] = (inventory[anterior] || 0) + 1;
      const destino = para ?? (de !== undefined && !slots[de] ? de : null);
      if (destino !== null) slots[destino] = { item: anterior, qty: (slots[destino]?.qty || 0) + 1 };
    }
    const novoLayout = reconciliarSlots({ inventory, slots, mochilaExpandida: p.mochilaExpandida });
    if (anterior && (inventory[anterior] > 99999 || bagWeight(inventory) > p.stats.capacity + 0.0001 ||
      !novoLayout.some(pilha => pilha?.item === anterior)))
      return this.reject(p, 'Libere espaço na mochila para retirar o equipamento.');
    Object.assign(p.inventory, inventory);
    p.slots = novoLayout;
    if (id) p.equipamentos[slot] = id;
    else delete p.equipamentos[slot];
    atualizarAtributosEquipamento(p);
    return { ok: true };
  }
  // Item pago: confere, desconta 1 da mochila e ativa no mesmo passo síncrono do servidor. Nunca gasta com
  // outro efeito do mesmo tipo ativo (decisão de 20/12/2026: um extensor por vez, como a poção de XP).
  usarItemPremium(p, item) {
    if (!consumivelPremium(item?.id)) return this.reject(p, 'Item inválido.');
    if (!(p.inventory[item.id] > 0)) return this.reject(p, 'Você não tem este item na mochila.');
    if (item.bonusXp && p.bonusPremium.xp) return this.reject(p, 'Aguarde a poção de XP atual terminar.');
    if (item.bonusCapacidade && p.bonusPremium.extensor) return this.reject(p, 'Aguarde o extensor de mochila atual terminar.');
    if (item.vendaAutomatica && p.bonusPremium.venda) return this.reject(p, 'Aguarde a venda automática atual terminar.');
    p.inventory[item.id]--;
    reconciliarSlots(p);
    if (item.bonusXp) p.bonusPremium.xp = { percentual: item.bonusXp, segundos: DURACAO_POCAO_XP };
    else if (item.vendaAutomatica) p.bonusPremium.venda = { segundos: DURACAO_VENDA_AUTOMATICA };
    else { p.bonusPremium.extensor = { id: item.id, segundos: DURACAO_EXTENSOR }; atualizarCapacidade(p); }
    this.notify(p, item.nome + ' ativado.');
    return { ok: true, itemPremium: true };
  }
  // Aba Consumíveis do Auto Hunt: renova a poção de XP e o extensor escolhidos quando o efeito acaba. Só gasta
  // quando o tempo do item corre de verdade: conectado, vivo, dentro de uma hunt e fora do God Mode.
  usarConsumiveisPagosAutomaticos(p) {
    if (!p.autoHunt || !pocaoXpEmUso(p)) return;
    if (p.autoPocaoXp && !p.bonusPremium.xp && pocaoXpValida(p.pocaoXpAuto) && p.inventory[p.pocaoXpAuto] > 0)
      this.usarItemPremium(p, ITENS_PREMIUM[p.pocaoXpAuto]);
    if (p.autoExtensor && !p.bonusPremium.extensor && extensorValido(p.extensorAuto) && p.inventory[p.extensorAuto] > 0)
      this.usarItemPremium(p, ITENS_PREMIUM[p.extensorAuto]);
    if (p.autoVenda && !p.bonusPremium.venda && p.inventory['venda-automatica'] > 0)
      this.usarItemPremium(p, ITENS_PREMIUM['venda-automatica']);
  }
  useFood(p, id = 'food') {
    const duracao = id === 'food' ? CONFIG.foodDuration : CONSUMIVEIS_LOOT[id].duracao;
    const nome = ITENS_NEGOCIAVEIS[id].nome;
    if (!p.inventory[id]) return this.reject(p, 'Sem ' + nome + ' na mochila.');
    if (p.foodUntil > this.time + 1) return this.reject(p, 'A comida ainda está ativa.');
    analisar(p, 'supplies', 1, id);
    p.inventory[id]--; p.foodId = id; p.foodUntil = this.time + duracao;
    this.notify(p, nome + ': efeito ativo por ' + duracao + ' s.');
    return { ok: true };
  }
  useSeed(p, potency) {
    if (!CONFIG.seedPotencies.includes(potency)) return { ok: false, reason: 'Potência inválida.' };
    if (this.time < p.seedReady) return this.reject(p, 'Sementes em recarga: ' + Math.ceil(p.seedReady - this.time) + 's.');
    const key = 'seed' + potency;
    if (!p.inventory[key]) return this.reject(p, 'Sem semente de ' + potency + '%.');
    // A semente recupera a mesma % de vida e de Ki (pedido do Pedro, 16/12/2026); só recusa com os dois cheios.
    if (p.hp >= p.stats.hp && p.ki >= p.stats.ki) return this.reject(p, 'Sua vida e seu Ki já estão cheios.');
    analisar(p,'supplies',1,key); const hpAntes=p.hp; p.inventory[key]--; p.hp = Math.min(p.stats.hp, p.hp + p.stats.hp * potency / 100);
    p.ki = Math.min(p.stats.ki, p.ki + p.stats.ki * potency / 100);
    analisar(p,'cura',p.hp-hpAntes); p.seedReady = this.time + CONFIG.seedCooldown;
    this.emit('heal', { x: p.x, y: p.y, text: '+' + potency + '%', playerId: p.id });
    this.notify(p, 'Semente usada. Todas as potências em recarga por ' + CONFIG.seedCooldown + 's.'); return { ok: true };
  }
  usePotion(p, id = 'ki') {
    const recuperaKi = id === 'ki';
    const recurso = recuperaKi ? 'ki' : 'hp';
    const recuperacao = RECUPERACAO_POCAO[id];
    if (this.time < p.kiReady) return this.reject(p, 'Poções em recarga.');
    if (!p.inventory[id]) return this.reject(p, 'Sem ' + ITENS_NEGOCIAVEIS[id].nome + ' na mochila.');
    if (p[recurso] >= p.stats[recurso]) return this.reject(p, recuperaKi ? 'Seu Ki já está cheio.' : 'Sua vida já está cheia.');
    analisar(p, 'supplies', 1, id);
    p.inventory[id]--;
    const antes = p[recurso];
    p[recurso] = Math.min(p.stats[recurso], antes + recuperacao);
    p.kiReady = this.time + CONFIG.kiCooldown;
    if (recuperaKi) this.emit('ki', { x: p.x, y: p.y, playerId: p.id });
    else {
      const amount = p.hp - antes;
      analisar(p, 'cura', amount);
      this.emit('heal', { x: p.x, y: p.y, playerId: p.id, planet: p.planet, area: p.area,
        amount, text: '+' + amount.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' HP' });
    }
    return { ok: true };
  }
  buy(p, item, quantidade = 1) {
    if (!mercadorPerto(p)) return this.reject(p, 'Aproxime-se do mercado na Vila.');
    if (!Object.hasOwn(CONFIG.prices,item)) return { ok:false };
    if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > LIMITE_ESTOQUE_LOJA)
      return this.reject(p, 'Escolha uma quantidade inteira entre 1 e ' + LIMITE_ESTOQUE_LOJA + '.');
    const total = CONFIG.prices[item] * quantidade;
    const saldoDisponivel = p.godmode && p.zeniReal != null && !p.godmodeOptions?.zeniInfinite ? p.zeniReal : p.zeni;
    if (saldoDisponivel < total) return this.reject(p, 'Zeni insuficiente para essa quantidade.');
    if ((p.inventory[item] || 0) + quantidade > LIMITE_ESTOQUE_LOJA) return this.reject(p, 'Limite de estoque desse item atingido.');
    // A compra inteira é validada antes de descontar Zeni; nunca entrega um lote parcial.
    if (!this.addItem(p, item, quantidade)) return this.reject(p, 'A mochila está sem capacidade para essa quantidade.');
    if (p.godmode && p.zeniReal != null && !p.godmodeOptions?.zeniInfinite) { p.zeniReal -= total; p.zeni = p.zeniReal; }
    else p.zeni -= total;
    this.notify(p, 'Compra concluída: ' + quantidade + (quantidade === 1 ? ' item.' : ' itens.'));
    return { ok:true, item, quantidade, total };
  }
  buyAll(p,itens) {
    if(!mercadorPerto(p))return this.reject(p,'Aproxime-se do mercado na Vila.');
    const resultado=avaliarCarrinho(p,itens);if(!resultado.ok)return this.reject(p,resultado.reason);
    for(const[item,q]of Object.entries(itens))if(q)p.inventory[item]=(p.inventory[item]||0)+q;
    p.zeni-=resultado.total;this.notify(p,'Compra conjunta concluída: '+resultado.quantidade+' itens por '+resultado.total+' Z.');return resultado;
  }
  venderItem(p, item, quantidade) {
    if (typeof item !== 'string') return this.reject(p, 'Item inválido.');
    const resultado = this.venderLoteNpc(p, { [item]: quantidade }, false);
    return resultado.ok ? { ...resultado, item } : resultado;
  }
  sell(p) {
    const resultado = this.venderLoteNpc(p, itensVendaNpc(p.inventory));
    return resultado.ok ? { ...resultado, value: resultado.total } : resultado;
  }
  venderLoteNpc(p, itens, somenteElegiveis = true) {
    if (!mercadorPerto(p)) return this.reject(p, 'Aproxime-se do mercador para vender.');
    const resultado = avaliarVendaNpc(p.inventory, itens, somenteElegiveis);
    if (!resultado.ok) return this.reject(p, resultado.reason);
    if (!creditarZeni(p, resultado.total))
      return this.reject(p, 'Seu saldo de Zeni está no limite. Venda uma quantidade menor.');
    for (const [id, qtd] of Object.entries(itens)) p.inventory[id] -= qtd;
    reconciliarSlots(p);
    this.notify(p, 'Venda ao NPC concluída: ' + resultado.quantidade + ' por ' + resultado.total + ' Z.');
    return resultado;
  }
  cast(p,skill,automated=false,formaSolicitada=null){
    if (p.seladoAte > this.time) return { ok:false, reason:'Você está selado.' };
    const kiAntes = p.ki;
    const r=this.executarTecnica(p,skill,automated,formaSolicitada);
    this.verificarKiDaForma(p);
    if (r.ok) {
      const id = ['transform','kaioken'].includes(skill) ? 'form:' + p.forma : 'skill:' + skill;
      const tecnica = tecnicaPorId(id);
      if (p.salaTreino && !Object.hasOwn(TECNICAS_BOO,skill)) registrarTecnicaDaSala(p,skill,tecnica?.nome ?? 'Transformação',Math.max(0,kiAntes-p.ki));
      if (skill !== 'basic' && skill !== 'ki') {
        if (skill !== 'heal' && !p.salaTreino && !p.dueloId) registrarAtividadePasse(p,'skills',1,this.agora());
        if (tecnica) this.emit('skillShout', { playerId:p.id, planet:p.planet, area:p.area, x:p.x, y:p.y, text:tecnica.nome + '!' });
      }
    }
    return r;
  }
  executarTecnica(p, skill, automated = false, formaSolicitada = null) {
    if (!p.connected || p.hp <= 0) return { ok: false };
    // Duelo: na contagem só dá para se transformar.
    if (p.dueloId && !this.duelos.emLuta(p) && !['transform', 'kaioken'].includes(skill)) return { ok:false };
    if (p.makankosappoAtivo && skill !== 'heal') return { ok:false };
    if (Object.hasOwn(TECNICAS_BOO, skill)) return this.combateBoo.iniciar(p, TECNICAS_BOO[skill], automated);
    if (skill === CHOCOLATE_BEAM.id) return this.iniciarRaioChocolate(p, automated);
    if (skill === REGENERACAO_NAMEKUSEIJIN.id) return this.regenerarNamekuseijin(p,automated);
    if (skill === MYSTIC_ATTACK.id) return this.iniciarMysticAttack(p, automated);
    if (skill === MAKANKOSAPPO.id) return this.iniciarMakankosappo(p, automated);
    if (Object.hasOwn(GRANADAS_PICCOLO,skill)) return this.iniciarGranadaPiccolo(p, GRANADAS_PICCOLO[skill], automated);
    if (p.vocacao === 'piccolo') {
      if (skill !== 'transform' && !tecnicaDaVocacao('skill:' + skill, p.vocacao))
        return automated ? { ok:false } : this.reject(p, 'Técnica indisponível para o Piccolo.');
      if ((p.charge?.piccoloBasico || p.charge?.makankosappo || p.charge?.mysticAttack || p.charge?.regeneracaoNamekuseijin || p.charge?.granadaPiccolo) && skill !== 'heal') return { ok:false };
    }
    if (p.vocacao === 'boo' && !['heal','basic','ki','transform','kaioken'].includes(skill))
      return automated ? {ok:false} : this.reject(p, 'Técnica indisponível para o Majin Boo.');
    if (p.vocacao === 'boo' && p.charge && skill !== 'heal') return {ok:false};
    if (p.vocacao === 'vegeta' && !['heal','basic','ki','galick','finalFlash','bigBangAttack'].includes(skill) && !skill.startsWith('item:') && !['kaioken','transform'].includes(skill)) return automated ? { ok: false } : this.reject(p, 'Esta técnica ainda não foi implementada para o Vegeta.');
    if (skill === 'kaioken' || skill === 'transform') return this.alternarForma(p, skill, automated, formaSolicitada);
    if (skill === 'heal') return this.curarVida(p, automated);
    if (naZonaSegura(p) && ['basic', 'ki', 'kame', 'superKamehameha', 'ryuken', 'genki', 'galick', 'finalFlash', 'bigBangAttack', 'purificador', 'bigBangKame'].includes(skill)) return automated ? { ok: false } : this.reject(p, 'Saia da safe zone para atacar.');
    if (p.bigBangLancado && this.time - p.bigBangLancado.started < BIG_BANG_ATTACK.poseDisparo &&
      ['basic', 'ki', 'galick', 'finalFlash', 'bigBangAttack'].includes(skill)) return { ok: false };
    if (skill === 'finalFlash') return this.iniciarFinalFlash(p, automated);
    if (skill === 'bigBangAttack') return this.iniciarBigBangAttack(p, automated);
    if (skill === 'purificador') return this.iniciarPurificador(p, automated);
    if (skill === 'bigBangKame') return this.iniciarBigBangKame(p, automated);
    if ((p.finalFlashAtivo && ['basic', 'ki', 'galick'].includes(skill)) || ((p.charge?.finalFlash || p.charge?.bigBangAttack) && skill === 'basic'))
      return { ok: false };
    const target = this.targetOf(p) || this.nearestMob(p, skill === 'basic' ? 70 : 430);
    if (skill === 'basic') {
      if (this.time < p.basicReady) return { ok: false };
      p.basicReady = this.time + 0.45 * fatorTreinamento(p, 'basic', 'recarga');
      const dir = this.aimDirection(p, target); if (p.autoHunt) p.facing = dir;
      this.emit('punch', { x: p.x, y: p.y, dx: dir.x, dy: dir.y, playerId: p.id, ...(p.vocacao === 'piccolo' ? { forma:p.forma } : {}) });
      if (p.vocacao === 'boo') {
        p.facing = dir;
        p.charge = { booSoco: true, direction: dir, targetId: target?.id, automated, until: this.time + .18 };
        return {ok:true};
      }
      if (p.vocacao === 'piccolo') {
        p.facing = dir;
        p.charge = { piccoloBasico: 'soco', direction: dir, targetId: target?.id, automated, until: this.time + .18 };
        return { ok:true };
      }
      const alvoNoAlcance = target && this.distanciaAoCorpo(p, target) <= 70;
      this.emitirArDoSoco(p, dir, alvoNoAlcance && target, .09);
      if (alvoNoAlcance) this.hit(p, target, p.stats.attack * multiplicadorDaForma(p.forma, 'soco') * fatorArma(p.stats.atkArma) * fatorTreinamento(p, 'basic', 'dano'), { soco: true });
      return { ok: true };
    }
    if (skill === 'dash') {
      if (p.level < CONFIG.skills.dash || this.time < p.dashReady) return automated ? { ok: false } : this.reject(p, 'Imagem Residual: nível ' + CONFIG.skills.dash + ' e recarga de 4s.');
      const dir = Math.hypot(p.input.x, p.input.y) > 0.1 ? norm(p.input.x, p.input.y) : this.aimDirection(p, null);
      p.dashDirection = dir; p.dashUntil = this.time + 0.18; p.dashReady = this.time + this.recarga(p, 4); p.charge = null;
      this.emit('dash', { x: p.x, y: p.y, playerId: p.id }); return { ok: true };
    }
    if (skill === 'ki') {
      if (p.level < CONFIG.skills.ki) return automated ? { ok: false } : this.reject(p, 'Rajada de Ki libera no nível ' + CONFIG.skills.ki + '.');
      if (this.time < p.shotReady || p.ki < custoTreinado(p, 'ki', CONFIG.skillCosts.ki) || p.charge) return { ok: false };
      p.ki -= custoTreinado(p, 'ki', CONFIG.skillCosts.ki); p.shotReady = this.time + CONFIG.skillCooldowns.ki * fatorTreinamento(p, 'ki', 'recarga');
      const dir = this.aimDirection(p, target); if (p.autoHunt) p.facing = dir;
      this.emit('kiShot', {x:p.x,y:p.y,playerId:p.id,
        ...(p.vocacao === 'piccolo' ? { dx:dir.x, dy:dir.y, forma:p.forma } : {})});
      if (p.vocacao === 'boo') {
        p.facing = dir;
        const norte = dir.y < 0 && Math.abs(dir.x) < -dir.y * (Math.SQRT2 - 1);
        p.charge = { booKi: true, direction: dir, automated, until: this.time + (norte ? 0.27 : 0.18) };
      } else if (p.vocacao === 'piccolo') {
        p.facing = dir;
        p.charge = { piccoloBasico: 'rajada', direction: dir, automated, until: this.time + .18 };
      } else this.dispararRajada(p, dir);
      return { ok: true };
    }
    // Ryuken (Pedro, 16/11/2026): técnica do Goku a partir do Super Saiyajin 3; o Kamehameha continua disponível.
    if (skill === 'ryuken') {
      if (p.level < CONFIG.skills.ryuken) return automated ? { ok: false } : this.reject(p, 'Ryuken libera no nível ' + CONFIG.skills.ryuken + '.');
      if (!usaRyuken(p)) return automated ? { ok: false } : this.reject(p, 'Transforme-se em Super Saiyajin 3 ou em uma forma superior para usar o Ryuken.');
      return this.lancarRyuken(p, automated);
    }
    // Super Kamehameha (Pedro, 16/11/2026): técnica própria do SSJ4, atribuível à barra, mesma mecânica do Kamehameha,
    // vermelho-carmesim e no último nível; recarga e custo próprios.
    if (skill === 'galick') {
      if (p.vocacao !== 'vegeta') return automated ? { ok:false } : this.reject(p, 'O Galick Gun é exclusivo do Vegeta.');
      const estagio = estagioGalick(p.level);
      if (!estagio) return automated ? { ok: false } : this.reject(p, 'Galick Gun libera no nível ' + CONFIG.skills.galick + '.');
      if (p.charge || this.time < p.galickReady || p.ki < custoTreinado(p, 'galick', GALICK.custo))
        return automated ? { ok: false } : this.reject(p, 'Galick Gun em recarga ou Ki insuficiente.');
      const alvo = this.alvoPorId(p.targetId);
      if (!this.alvoValidoFeixe(p, alvo) || this.distanciaAoCorpo(p, alvo) > estagio.alcance + GALICK.mao)
        return automated ? { ok: false } : this.reject(p, 'Selecione um mob vivo dentro do alcance do Galick Gun.');
      p.facing = norm(alvo.x - p.x, alvo.y - p.y);
      p.ki -= custoTreinado(p, 'galick', GALICK.custo);
      p.galickReady = this.time + this.recarga(p, GALICK.recarga, 'galick');
      p.charge = { targetId: alvo.id, automated, until: this.time + GALICK.carga, started: this.time,
        direction: p.facing, galick: true, versao: estagio.versao, alcance: estagio.alcance };
      return { ok: true };
    }
    if (skill === 'kame' || skill === 'superKamehameha') {
      const superKame = skill === 'superKamehameha', nome = superKame ? 'Super Kamehameha' : 'Kamehameha';
      if (p.level < CONFIG.skills[skill]) return automated ? { ok: false } : this.reject(p, nome + ' libera no nível ' + CONFIG.skills[skill] + '.');
      if (superKame && !usaSuperKame(p)) return automated ? { ok: false } : this.reject(p, 'O Super Kamehameha requer Super Saiyajin 4 ou uma forma superior do Goku.');
      const custo = custoTreinado(p, skill, superKame ? SUPER_KAME.custo : custoKame(p.level)), pronto = superKame ? p.superKameReady || 0 : p.kameReady;
      if (p.charge || p.ryuken || this.time < pronto || p.ki < custo) return automated ? { ok: false } : this.reject(p, nome + ' em recarga ou Ki insuficiente.');
      const alvoKame = this.alvoPorId(p.targetId);
      const nivel = superKame ? ESTAGIOS_KAME.at(-1).nivel : estagioKame(p.level).nivel, alcance = estagioKame(nivel).alcance + KAME.mao;
      if (!this.alvoValidoFeixe(p, alvoKame) || this.distanciaAoCorpo(p, alvoKame) > alcance)
        return automated ? { ok: false } : this.reject(p, 'Selecione um mob vivo dentro do alcance do ' + nome + '.');
      const dir = norm(alvoKame.x - p.x, alvoKame.y - p.y);p.facing = dir;
      p.ki -= custo;
      if (superKame) p.superKameReady = this.time + this.recarga(p, SUPER_KAME.recarga, skill);
      else p.kameReady = this.time + this.recarga(p, CONFIG.skillCooldowns.kame, skill);
      p.charge = { kame: true, targetId: alvoKame.id, automated, until: this.time + KAME.carga, started: this.time + KAME.carga - KAME.primeiroFeixe * KAME.quadro, direction: dir, nivel,
        ...(superKame ? { cor: SUPER_KAME.cor, superKame: true } : {}) };
      return { ok: true };
    }
    if (skill === 'barrier') {
      if (p.level < CONFIG.skills.barrier) return automated ? { ok: false } : this.reject(p, 'Barreira de Ki libera no nível ' + CONFIG.skills.barrier + '.');
      if (this.time < p.barrierReady || p.ki < CONFIG.skillCosts.barrier) return automated ? { ok: false } : this.reject(p, 'Barreira em recarga ou Ki insuficiente.');
      // Duração pela forma e recarga contada a partir do fim (Pedro, 01/12/2026; ver barreira-ki.mjs).
      p.ki -= CONFIG.skillCosts.barrier; p.barrierUntil = this.time + duracaoBarreira(p.forma, p.vocacao) * fatorTreinamento(p, 'barrier', 'duracao');
      p.barrierReady = p.barrierUntil + this.recarga(p, CONFIG.skillCooldowns.barrier);
      p.barrierStarted = this.time; // Só sincroniza a animação nos clientes.
      this.emit('barrier', { x: p.x, y: p.y, playerId: p.id }); this.notify(p, 'Barreira de Ki ativada!'); return { ok: true };
    }
    if (skill === 'genki') {
      if (p.level < CONFIG.skills.genki) return automated ? { ok: false } : this.reject(p, 'Genki Dama libera no nível ' + CONFIG.skills.genki + '.');
      if (this.time < p.genkiReady || p.ki < custoTreinado(p, 'genki', CONFIG.skillCosts.genki) || p.charge || this.genkiCharges.some(g => g.owner === p.id)) return automated ? { ok: false } : this.reject(p, 'Genki Dama em recarga ou Ki insuficiente.');
      const dir = this.aimDirection(p, target); if (p.autoHunt) p.facing = dir; p.ki -= custoTreinado(p, 'genki', CONFIG.skillCosts.genki); p.genkiReady = this.time + this.recarga(p, CONFIG.skillCooldowns.genki, 'genki');
      p.genkiLancado = null;p.genkiDirecao = null;
      this.genkiCharges.push({ id: this.uid('g'), x: p.x, y: p.y, planet: p.planet, area: p.area,
        owner: p.id, automated, targetId: target?.id || null, direction: dir,
        aim: p.aim ? { x: p.aim.x, y: p.aim.y - GENKI.alturaAlvo } : null, started: this.time, until: this.time + GENKI.carga,
        damage: p.stats.attack * multiplicadorDaForma(p.forma, 'genki') * fatorMagiasDaForma(this.perfilClasses, p) * fatorTreinamento(p, 'genki', 'dano') });
      this.emit('genki', { x: p.x, y: p.y, dx: dir.x, dy: dir.y, playerId: p.id }); return { ok: true };
    }
    return { ok: false };
  }
  // Um botão só (decisão do Pedro, 11/11/2026): transformado → volta à base; na base → ativa a forma mais forte
  // que o nível liberou (shared/formas.mjs). 'kaioken' e 'transform' são o mesmo comando, por compatibilidade.
  dispararRajada(p, dir) {
    const cores = { goku: '#0072FB', vegeta: '#B52CFF', boo: '#FF62BA', piccolo: '#8CFF4A' };
    this.projectiles.push({ id: this.uid('s'), x: p.x, y: p.y, planet: p.planet, area: p.area, dx: dir.x, dy: dir.y, speed: 470,
      owner: p.id, ownerType: 'player', damage: p.stats.attack * multiplicadorDaForma(p.forma, 'rajada') * fatorTreinamento(p, 'ki', 'dano'),
      ttl: 0.95, kind: 'ki', started: this.time,
      ...(p.vocacao === 'boo' ? { emissorBoo: { forma: p.forma, x: p.x, y: p.y } } : {}),
      ...(p.vocacao === 'piccolo' ? { emissorPiccolo: { x: p.x, y: p.y, forma: p.forma } } : {}), cor: 285, corHex: cores[p.vocacao], tamanho: 48, fps: 12 });
  }

  alvoValidoChocolate(p, alvo) {
    return p?.connected && p.hp > 0 && alvo?.hp > 0 && this.mesmoLugar(p, alvo) && this.podeEnfrentarMob(p, alvo) &&
      !naZonaSegura(p) && !naZonaSegura(alvo) && !(alvo.chocolate?.until > this.time);
  }

  iniciarRaioChocolate(p, automated) {
    const falha = motivo => automated ? {ok:false} : this.reject(p, motivo);
    const skill = CHOCOLATE_BEAM;
    if (p.vocacao !== 'boo') return falha('Raio de Chocolate é exclusivo do Majin Boo.');
    if (p.level < skill.nivel) return falha('Raio de Chocolate libera no nível ' + skill.nivel + '.');
    if (p.charge || p.ki < custoTreinado(p, 'chocolateBeam', skill.custo) || p.chocolateBeamReady > this.time) return falha('Raio de Chocolate em recarga ou Ki insuficiente.');
    const alvo = this.alvoPorId(p.targetId);
    if (!this.alvoValidoChocolate(p, alvo) || this.distanciaAoCorpo(p, alvo) > skill.alcance)
      return falha('Selecione um inimigo disponível no alcance e fora da zona segura.');
    p.ki -= custoTreinado(p, 'chocolateBeam', skill.custo);
    p.chocolateBeamReady = this.time + this.recarga(p, skill.recarga, 'chocolateBeam');
    p.facing = norm(alvo.x - p.x, alvo.y - p.y);
    p.charge = { chocolateBeam: true, targetId: alvo.id, automated, direction: p.facing, forma: p.forma,
      started: this.time, until: this.time + skill.carga };
    return {ok:true};
  }

  atualizarCargaChocolate(p) {
    const carga = p.charge;
    const alvo = this.alvoPorId(carga.targetId);
    if (!this.alvoValidoChocolate(p, alvo) || this.distanciaAoCorpo(p, alvo) > CHOCOLATE_BEAM.alcance) {
      p.charge = null;
      return;
    }
    p.facing = carga.direction = norm(alvo.x - p.x, alvo.y - p.y);
    if (this.time + 1e-9 < carga.until) return;
    p.charge = null;
    p.chocolateLancado = { started: this.time, direction: carga.direction, automated: carga.automated };
    this.projectiles.push({id:this.uid('s'),kind:'chocolateBeam',owner:p.id,targetId:alvo.id,
      damage: p.stats.attack * estagioTecnicasBoo(carga.forma).danoChocolate * fatorTreinamento(p, CHOCOLATE_BEAM.id, 'dano'),
      planet:p.planet,area:p.area,x:p.x,y:p.y,origem:{x:p.x,y:p.y},direction:carga.direction,
      forma:carga.forma,started:this.time,ttl:CHOCOLATE_BEAM.alcance/CHOCOLATE_BEAM.velocidade+.1,percorrido:0});
  }

  atualizarRaioChocolate(s, dt) {
    const p = this.players.get(s.owner), alvo = this.alvoPorId(s.targetId);
    if (!this.alvoValidoChocolate(p, alvo) || !this.mesmoLugar(s, p) || !this.mesmoLugar(s, alvo)) {
      s.ttl = 0;
      return;
    }
    const raio = Math.max(19, this.raioMob(alvo));
    const falta = Math.max(0, distance(s, alvo) - raio);
    const avancar = Math.min(CHOCOLATE_BEAM.velocidade * dt, CHOCOLATE_BEAM.alcance - s.percorrido);
    if (falta <= avancar) {
      s.ttl = 0;
      if (!this.hit(p, alvo, s.damage) || alvo.hp <= 0) return;
      enfraquecer(this.perfilClasses, p, alvo, this.time, 'chocolate');
      if (alvo.defesaQuebrada?.ate > this.time) {
        // Decisão de 31/12/2026: a recarga (já com treino e itens) só começa a contar quando o efeito acaba no alvo, no duelo e
        // na hunt, seja qual for a duração na forma e o tamanho da recarga.
        const preso = this.players.has(alvo.id) ? 0 : this.time + estagioTecnicasBoo(s.forma).stun;
        p.chocolateEfeito = { alvo: alvo.id, ate: Math.max(alvo.defesaQuebrada.ate, preso) };
        p.chocolateBeamReady = p.chocolateEfeito.ate + this.recarga(p, CHOCOLATE_BEAM.recarga, 'chocolateBeam');
      }
      if (this.players.has(alvo.id)) return;   // no duelo o raio só causa dano e enfraquece: ninguém fica preso (PROVISÓRIO)
      const until = this.time + estagioTecnicasBoo(s.forma).stun;
      alvo.chocolate = { started: this.time, until };
      alvo.telegraph = null;
      alvo.strike = null;
      alvo.moving = false;
      alvo.attackReady = Math.max(alvo.attackReady, until);
      return;
    }
    const direcao = norm(alvo.x - s.x, alvo.y - s.y);
    s.x += direcao.x * avancar;
    s.y += direcao.y * avancar;
    s.percorrido += avancar;
    s.ttl = s.percorrido >= CHOCOLATE_BEAM.alcance ? 0 : s.ttl - dt;
  }

  limparEfeitosFormaPiccolo(p, proximaForma = 'base') {
    if (p.vocacao !== 'piccolo' ||
      ![p.forma, proximaForma].some(forma => forma === POTENCIAL_PICCOLO || forma === ORANGE_PICCOLO)) return;
    if (p.charge?.mysticAttack) {
      const alvo = this.alvoPorId(p.charge.targetId);
      if (alvo?.mysticDono === p.id) delete alvo.mysticDono;
    }
    p.charge = null;
    p.granadaPiccoloLancada = null;
    p.makankosappoAtivo = null;
    this.kamehamehas = this.kamehamehas.filter(k => !k.makankosappo || k.owner !== p.id);
    this.projectiles = this.projectiles.filter(s => s.owner !== p.id || (!s.emissorPiccolo && s.kind !== 'granadaPiccolo'));
    this.events = this.events.filter(e => e.playerId !== p.id || !['kiShot', 'punch', 'granadaPiccoloImpacto'].includes(e.type));
  }

  alternarForma(p, tecnica, automatica = false, formaSolicitada = null) {
    const disponivel = formaSolicitada===null?formaDisponivel(p.level,p.vocacao):formasDaVocacao(p.vocacao).find(f=>f.forma===formaSolicitada);
    if (formaSolicitada !== null && (!disponivel || p.level < disponivel.nivel))
      return automatica ? { ok: false } : this.reject(p, 'Transformação indisponível para esta vocação ou nível.');
    // A automação mantém uma forma já ativa e espera o Ki se recuperar antes de reativar.
    if (automatica && (p.forma === disponivel?.forma || (formaSolicitada === null && p.forma !== 'base') ||
      p.ki <= p.stats.ki * CONFIG.transformacao.limiteAutomatico)) return { ok: false };
    if (p.forma !== 'base' && (formaSolicitada===null||p.forma===formaSolicitada)) { this.limparEfeitosFormaPiccolo(p); const formaAnterior=p.forma; p.forma = 'base'; p.formaAte = 0; if (p.skin===formaAnterior) p.skin='base'; atualizarBarraPadrao(p); this.notify(p, 'Forma base.'); return { ok: true }; }
    if (!disponivel) return automatica ? { ok: false } : this.reject(p, 'Transformação libera no nível ' + formasDaVocacao(p.vocacao)[0].nivel + '.');
    this.limparEfeitosFormaPiccolo(p, disponivel.forma);
    p.forma = disponivel.forma;
    atualizarBarraPadrao(p);
    p.formaAte = disponivel.duracao ? this.time + disponivel.duracao * fatorFormaTreinada(p, disponivel.forma) : 0;
    if (p.forma === 'kaioken') this.emit('kaioken', { x: p.x, y: p.y, playerId: p.id });
    this.notify(p, disponivel.nome + ' ativado!' + (disponivel.duracao ? ' Duração: ' + Math.round(disponivel.duracao / 60) + ' min.' : ''));
    return { ok: true };
  }
  revalidarFormaAposGodmode(p) {
    const forma = formasDaVocacao(p.vocacao).find(f => f.forma === p.forma);
    if (p.forma === 'base' || (forma && p.level >= forma.nivel)) return;
    this.alternarForma(p, 'transform');
    if (p.charge?.superKame) p.charge = null;
    if (p.autoHunt) this.aplicarBuffDoCombo(p);
  }
  haGrupoParaCombo(p, minimo) {
    let encontrados = 0;
    for (const mob of this.alvosDeTecnica(p)) {
      if (mob.hp <= 0 || distance(p, mob) > RAIO_MOBS_COMBO || !this.mesmoLugar(p, mob)
        || !this.podeEnfrentarMob(p, mob) || naZonaSegura(mob)) continue;
      if (++encontrados >= minimo) return true;
    }
    return false;
  }
  dispararComboAutoHunt(p) {
    const { ordem } = p.comboAutoHunt;
    const recargaRapida = p.godmode && !p.godmodeOptions?.cooldownNormal;
    // No modo de teste, uma técnica pode ficar pronta antes de terminar a própria animação.
    const inicio = recargaRapida ? (p.proximoIndiceCombo ?? 0) : 0;
    for (let passo = 0; passo < ordem.length; passo++) {
      const indice = (inicio + passo) % ordem.length;
      const { id, ki, minMobs = 1 } = ordem[indice];
      if (ehDefensiva(id)) continue;   // defensivas saem por % de vida (defesaDoCombo)
      // Supernova e Angry Explosion conferem o seu próprio raio ao iniciar a conjuração.
      if (minMobs > 1 && !p.dueloId && !TECNICAS_BOO[id]?.minimoCombo && !this.haGrupoParaCombo(p, minMobs)) continue;
      if (kiPermiteCombo(p, id, ki) && this.cast(p, id, true).ok) {
        if (recargaRapida) p.proximoIndiceCombo = (indice + 1) % ordem.length;
        return true;
      }
    }
    return false;
  }
  // Barreira de Ki no combo (Pedro, 02/12/2026): com a vida abaixo do % escolhido, sai antes de qualquer técnica de ataque,
  // em qualquer posição da lista e sem respeitar a reserva de Ki (basta o custo). Nível, recarga e Ki: o cast confere.
  defesaDoCombo(p) {
    const combo = p.comboAutoHunt;
    if (!combo || p.charge || p.finalFlashAtivo || this.time < p.barrierUntil) return false;
    for (const { id, vida } of combo.ordem) {
      if (ehDefensiva(id) && p.hp < p.stats.hp * vida / 100 && this.cast(p, id, true).ok) return true;
    }
    return false;
  }
  aplicarBuffDoCombo(p) {
    const combo = p.comboAutoHunt;
    if (!combo) return false;
    const buff = combo.buffMaisAlto ? formaDisponivel(p.level, p.vocacao)?.forma : combo.buff;
    if (!buff || p.forma === buff || p.charge || p.finalFlashAtivo || p.ryuken ||
      this.genkiCharges.some(g => g.owner === p.id) || !kiPermiteCombo(p, 'transform')) return false;
    return this.cast(p, 'transform', true, buff).ok;
  }
  verificarKiDaForma(p) {
    if (p.forma !== 'base' && p.ki <= 0 && !p.godmode) {
      this.limparEfeitosFormaPiccolo(p);
      p.forma = 'base'; p.formaAte = 0; atualizarBarraPadrao(p); this.notify(p, 'Ki esgotado. Forma base.');
    }
  }
  lancarRyuken(p, automated = false) {
    if (p.charge || p.ryuken || this.time < p.ryukenReady || p.ki < custoTreinado(p, 'ryuken', RYUKEN.custo))
      return automated ? { ok: false } : this.reject(p, 'Ryuken em recarga ou Ki insuficiente.');
    const alvo = this.alvoPorId(p.targetId);
    const alcance = estagioKame(p.level).alcance + KAME.mao;
    if (!this.alvoValidoFeixe(p, alvo) || this.distanciaAoCorpo(p, alvo) > alcance)
      return automated ? { ok: false } : this.reject(p, 'Selecione um mob vivo dentro do alcance do Ryuken.');
    const dir = norm(alvo.x - p.x, alvo.y - p.y); p.facing = dir;
    p.ki -= custoTreinado(p, 'ryuken', RYUKEN.custo); p.ryukenReady = this.time + this.recarga(p, RYUKEN.recarga, 'ryuken');
    p.ryuken = { automated, targetId: alvo.id, started: this.time, until: this.time + RYUKEN.lancamento, direction: dir, damage: p.stats.attack * danoRyuken(p.forma) * fatorMagiasDaForma(this.perfilClasses, p) * fatorTreinamento(p, 'ryuken', 'dano') };
    this.emit('ryuken', { x: p.x, y: p.y, playerId: p.id });
    this.verificarKiDaForma(p);
    return { ok: true };
  }
  // Ryuken: lançamento (pose + energia no punho), depois o dragão persegue o alvo e causa dano na base da erupção.
  atualizarRyukens(dt) {
    this.ryukenExplosoes = this.ryukenExplosoes.filter(e => this.time - e.started < RYUKEN.impacto);
    const ativo = p => p && p.connected && p.hp > 0 && !naZonaSegura(p);
    const alvoValido = (alvo, ref) => alvo && alvo.hp > 0 && this.mesmoLugar(alvo, ref) && !naZonaSegura(alvo);
    for (const p of this.players.values()) {
      if (!p.ryuken) { if (p.ryukenLancado && this.time - p.ryukenLancado > RYUKEN.sustentacao) p.ryukenLancado = null; continue; }
      const alvo = this.alvoPorId(p.ryuken.targetId);
      if (!ativo(p) || (p.ryuken.automated && !p.autoHunt) || !usaRyuken(p) || !alvoValido(alvo, p)) { p.ryuken = null; continue; }
      p.ryuken.direction = norm(alvo.x - p.x, alvo.y - p.y); p.facing = p.ryuken.direction;
      if (this.time + 1e-9 < p.ryuken.until) continue;
      if (p.ryuken.automated && this.distanciaAoCorpo(p, alvo) > estagioKame(p.level).alcance + KAME.mao) {
        p.ryuken = null;
        continue;
      }
      const d = p.ryuken.direction, origem = origemKame(p,d,alvo);
      origem.y -= KAME.alturaMao;
      this.projectiles.push({ id: this.uid('s'), kind: 'ryuken', owner: p.id, ownerType: 'player', ...origem, planet: p.planet, area: p.area,
        dx: d.x, dy: d.y, speed: RYUKEN.velocidade, targetId: alvo.id, damage: p.ryuken.damage, started: this.time, ttl: 1,
        emissor: {x:p.x,y:p.y,forma:p.forma,montaria:p.montaria,direcao:d}, inicioVoo: origem });
      p.ryukenAutomatizado = p.ryuken.automated;
      p.ryukenLancado = this.time; p.ryuken = null;
    }
    for (const s of this.projectiles) {
      if (s.kind !== 'ryuken' || s.ttl <= 0) continue;
      const p = this.players.get(s.owner), alvo = this.alvoPorId(s.targetId);
      if (!ativo(p) || !alvoValido(alvo, s)) { s.ttl = 0; continue; }
      const ax = alvo.x, ay = alvo.y - RYUKEN.alturaAlvo, falta = Math.hypot(ax - s.x, ay - s.y);
      const d = norm(ax - s.x, ay - s.y); s.dx = d.x; s.dy = d.y;
      const passo = s.started === this.time ? 0 : s.speed * dt;
      // O voo atravessa outros mobs. O dano em área acontece apenas no contato.
      if (falta <= passo + RYUKEN.colisao + (alvo.corpo || 0)) {
        s.x = ax - d.x * Math.min(falta, RYUKEN.colisao); s.y = ay - d.y * Math.min(falta, RYUKEN.colisao);
        const pesAlvo = {x:ax,y:alvo.y};
        if (this.hit(p, alvo, s.damage)) {
          for (const mob of this.alvosDeTecnica(p)) {
            if (mob===alvo || !estaNaBaseDoRyuken(mob,pesAlvo) || !this.alvoValidoFeixe(p,mob)) continue;
            this.hit(p,mob,s.damage);
          }
          this.ryukenExplosoes.push({id:this.uid('rx'),...pesAlvo,planet:s.planet,area:s.area,instancia:this.instanciaDe(s),started:this.time});
        }
        s.ttl = 0;
      } else { s.x += d.x * passo; s.y += d.y * passo; }
    }
  }
  atualizarGenkis(dt) {
    // Metadados transitórios da pose não sobrevivem a cancelamento nem reconexão.
    for (const p of this.players.values()) if (!p.connected || p.hp <= 0 || naZonaSegura(p) || this.time - p.genkiLancado >= .35) {
      p.genkiLancado = null;p.genkiDirecao = null;
    }
    this.genkiExplosions = this.genkiExplosions.filter(g => this.time - g.started < GENKI.explosao);
    const ativo = (p, g) => p && p.connected && p.hp > 0 && this.mesmoLugar(p, g) && !naZonaSegura(p);
    const alvoValido = (alvo, g) => alvo && alvo.hp > 0 && this.mesmoLugar(alvo, g) && !naZonaSegura(alvo)
      && (!this.players.has(alvo.id) || (alvo.connected && this.canPvp(this.players.get(g.owner), alvo)));
    this.genkiCharges = this.genkiCharges.filter(g => {
      const p = this.players.get(g.owner);
      if (!ativo(p, g) || (g.automated && !p.autoHunt)) return false;
      const alvo = this.alvoPorId(g.targetId) || this.players.get(g.targetId);
      if (g.targetId && !alvoValido(alvo, g)) return false;
      g.x = p.x; g.y = p.y;
      if (this.time + 1e-9 < g.until) return true;
      const origem = { x: p.x, y: p.y - (g.targetId || g.aim ? GENKI.alturaOrigem : GENKI.alturaAlvo) };
      const direcao = !g.targetId && g.aim ? norm(g.aim.x - origem.x, g.aim.y - origem.y) : g.direction;
      p.genkiAutomatizado = g.automated;
      p.genkiLancado = this.time;p.genkiDirecao = { ...direcao };
      this.projectiles.push({ id: this.uid('s'), kind: 'genki', owner: p.id, ownerType: 'player',
        ...origem, planet: g.planet, area: g.area,
        dx: direcao.x, dy: direcao.y, speed: GENKI.velocidade, targetId: g.targetId,
        damage: g.damage, radius: GENKI.area, started: this.time, ttl: 1 });
      return false;
    });
    for (const s of this.projectiles) {
      if (s.kind !== 'genki' || s.ttl <= 0) continue;
      const p = this.players.get(s.owner);
      if (!ativo(p, s)) { if(p){p.genkiLancado=null;p.genkiDirecao=null;} s.ttl = 0; continue; }
      const alvo = this.alvoPorId(s.targetId) || this.players.get(s.targetId);
      if (s.targetId && !alvoValido(alvo, s)) { if(p){p.genkiLancado=null;p.genkiDirecao=null;} s.ttl = 0; continue; }
      const antes = { x: s.x, y: s.y };
      let passo = s.speed * dt;
      if (alvo) {
        const direcao = norm(alvo.x - s.x, alvo.y - GENKI.alturaAlvo - s.y);
        s.dx = direcao.x; s.dy = direcao.y;
        passo = Math.min(passo, Math.hypot(alvo.x - s.x, alvo.y - GENKI.alturaAlvo - s.y));
      }
      const fim = { x: s.x + s.dx * passo, y: s.y + s.dy * passo };
      const candidatos = [...this.mobs.values(), ...this.players.values()].filter(t => t.id !== p.id && alvoValido(t, s)
        && !naZonaSegura(t) && segmentDistance(t.x, t.y, antes.x, antes.y, fim.x, fim.y) < GENKI.colisao);
      candidatos.sort((a, b) => distance(antes, a) - distance(antes, b));
      const atingido = candidatos.find(t => this.hit(p, t, s.damage));
      if (atingido) {
        const dx = fim.x - antes.x, dy = fim.y - antes.y, quadrado = dx * dx + dy * dy;
        const t = quadrado ? clamp(((atingido.x - antes.x) * dx + (atingido.y - antes.y) * dy) / quadrado, 0, 1) : 0;
        s.x = antes.x + dx * t; s.y = antes.y + dy * t;
        for (const extra of [...this.mobs.values(), ...this.players.values()]) {
          if (extra.id !== atingido.id && extra.id !== p.id && alvoValido(extra, s) && distance(extra, atingido) <= s.radius) this.hit(p, extra, s.damage * 0.45);
        }
        this.genkiExplosions.push({ id: this.uid('gx'), x: s.x, y: s.y, planet: s.planet, area: s.area, instancia: this.instanciaDe(s), started: this.time });
        s.ttl = 0;
      } else {
        s.x = fim.x; s.y = fim.y;
        const lim = areaPorId(s.area) || { x: 0, y: 0, w: PLANETS[s.planet].w, h: PLANETS[s.planet].h };
        if (!alvo && (s.x < lim.x || s.x > lim.x + lim.w || s.y < lim.y || s.y > lim.y + lim.h)) s.ttl = 0;
      }
    }
  }
  curarVida(p, automated = false) {
    const falha = motivo => automated ? { ok: false } : this.reject(p, motivo);
    if (!p.connected || p.hp <= 0) return { ok: false };
    const cura = curaPorNivel(p.level);
    if (p.hp >= p.stats.hp) return falha('Sua vida já está cheia.');
    if (this.time + 1e-9 < p.healReady) return falha('Cura de Vida em recarga.');
    if (p.ki < custoTreinado(p, 'heal', cura.custo)) return falha('Ki insuficiente para curar vida.');
    // Um único caminho para tecla, botão e automação: reserva a recarga antes de curar.
    p.healReady = this.time + this.recarga(p, CURA.cooldown, 'heal'); p.ki -= custoTreinado(p, 'heal', cura.custo);
    if (!p.salaTreino && !p.dueloId) registrarAtividadePasse(p,'skills',1,this.agora());
    return this.aplicarCura(p,p.stats.hp*cura.percentual*fatorTreinamento(p,'heal','cura')*fatorCuraDaClasse(this.perfilClasses,p)*fatorCombateAleatorio(this.randomCombat));
  }
  regenerarNamekuseijin(p, automated) {
    const t=REGENERACAO_NAMEKUSEIJIN, falha=motivo=>automated?{ok:false}:this.reject(p,motivo);
    if (p.vocacao !== 'piccolo' || !formaValidaPiccolo(p.forma) || p.level < t.nivel)
      return falha('Regeneração Namekuseijin libera no nível '+t.nivel+' do Piccolo.');
    const custo=custoTreinado(p,t.id,REGENERACAO_NAMEKUSEIJIN.custo);
    if (p.hp>=p.stats.hp) return falha('Sua vida já está cheia.');
    if (p.charge || (p.regeneracaoNamekuseijinReady ?? 0)>this.time || p.ki<custo)
      return falha('Regeneração Namekuseijin em recarga ou Ki insuficiente.');
    p.ki-=custo;
    p.regeneracaoNamekuseijinReady=this.time+this.recarga(p,t.recarga,t.id);
    p.moving=false;
    p.charge={regeneracaoNamekuseijin:true,started:this.time,until:this.time+t.pose,direction:p.facing,automated};
    return {ok:true};
  }
  aplicarCura(p,quantidade,efeitoComum=true) {
    if (efeitoComum) p.healStarted = this.time;
    const antes = p.hp;
    p.hp = Math.min(p.stats.hp,p.hp+quantidade);
    analisar(p,'cura',p.hp-antes);
    this.emit('heal', { x: p.x, y: p.y, playerId: p.id, planet: p.planet, area: p.area,
      amount: p.hp - antes, text: '+' + (p.hp - antes).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' HP' });
    return { ok: true };
  }
  hit(attacker, target, raw, { ignorarEsquiva = false, credito = attacker, soco = false } = {}) {
    if (target.observacaoCriador || credito?.observacaoCriador || target.hp <= 0 || (attacker && !this.mesmoLugar(attacker, target))) return false;
    if (!this.podeEnfrentarMob(credito, target) || !this.podeEnfrentarMob(target, attacker)) return false;
    if (attacker && this.players.has(attacker.id) && naZonaSegura(attacker)) return false;
    const playerTarget = this.players.has(target.id);
    const cloneTarget = this.combateBoo.clones.has(target.id);
    if (cloneTarget && (!this.combateBoo.cloneAtivo(target) || !attacker || attacker.hp <= 0 || !this.mobs.has(attacker.id))) return false;
    if (playerTarget) {
      if (attacker && (this.players.has(attacker.id) || this.combateBoo.clones.has(attacker.id)) && !this.canPvp(credito, target)) return false;
      if ((!ignorarEsquiva && this.time < target.dashUntil) || this.protegido(target)) return false;
      // Forja, peito com tier: chance de esquivar do golpe inteiro.
      const esquiva = attacker ? chanceEfeito(target, 'peito') + bonusProficiencia(target).esquiva / 100 : 0;   // + Proficiência
      if (esquiva > 0 && this.randomCombat() < esquiva) {
        this.emit('forja', { playerId: target.id, targetId: target.id, x: target.x, y: target.y - 20, texto: 'Esquiva!', efeito: 'peito' });
        return false;
      }
    }
    const defense = playerTarget ? target.stats.defense * (1 + bonusDefesaDaForma(this.perfilClasses, target)) : target.defesa ?? 1;
    // Prey: mais dano causado na espécie da prey; menos dano recebido dela.
    const fatorPrey = playerTarget ? (attacker && this.mobs.has(attacker.id) ? 1 - bonusPrey(target, attacker.type, 'reducao') / 100 : 1)
      : !cloneTarget && credito && this.players.has(credito.id) ? 1 + bonusPrey(credito, target.type, 'dano') / 100 : 1;
    raw *= fatorPrey;
    // Forja, arma com tier: chance de o golpe causar +60% de dano. Vale contra monstros e no duelo (30/12/2026).
    const fatal = !cloneTarget && credito && this.players.has(credito.id) ? chanceEfeito(credito, 'arma') : 0;
    const golpeFatal = fatal > 0 && this.randomCombat() < fatal;
    if (golpeFatal) {
      raw *= 1 + EFEITOS_FORJA.danoExtra;
      this.emit('forja', { playerId: credito.id, targetId: target.id, x: target.x, y: target.y - 20, texto: 'Golpe fatal!', efeito: 'arma' });
    }
    // Proficiência de Armas (18/12/2026): dano físico (soco) ou de Ki (técnicas), dano contra chefes e crítico,
    // contra monstros e no duelo (30/12/2026; o de chefes, só em chefe). O crítico é sorteado separado do golpe fatal da Forja e os dois multiplicam.
    const prof = !cloneTarget && credito && this.players.has(credito.id) ? bonusProficiencia(credito) : null;
    let critico = false;
    if (prof) {
      // Peças do set do Goku (28/12/2026): somam com o mesmo bônus da Proficiência, sem multiplicar por ele.
      raw *= 1 + (soco ? prof.danoFisico / 100 : prof.danoKi / 100 + (credito.stats.danoKi ?? 0));
      if (!playerTarget && (CHEFES.has(target.type) || target.raro)) raw *= 1 + prof.danoChefes / 100 + (credito.stats.danoChefes ?? 0);
      critico = prof.chanceCritico > 0 && this.randomCombat() < prof.chanceCritico / 100;
      if (critico) raw *= 1 + (CRITICO_BASE + prof.danoCritico) / 100;
    }
    // Identidade das classes (30/12/2026): dano e resistência próprios de cada classe, contra monstros e no duelo.
    raw *= fatorDanoCausado(this.perfilClasses, credito && this.players.has(credito.id) ? credito : null, attacker, this.time, !playerTarget && !cloneTarget)
      * (playerTarget ? fatorDanoRecebido(this.perfilClasses, target) : 1) * fatorDefesaQuebrada(target, this.time);
    const marcas = { ...(golpeFatal ? { fatal: true } : {}), ...(critico ? { critico: true } : {}) };
    const guardedRaw = playerTarget && this.time < target.barrierUntil ? raw * danoComBarreira(fatorTreinamento(target, 'barrier', 'absorcao'), Boolean(target.dueloId)) : raw;
    const nivelDefensor = playerTarget ? target.level : cloneTarget ? this.players.get(target.ownerId).level : null;
    const riscoHunt = nivelDefensor != null && attacker && this.mobs.has(attacker.id)
      ? fatorDanoDaHunt(nivelDefensor, areaPorId(target.area)?.nivel?.[0]) : 1;
    const damage = Math.max(1, Math.round(guardedRaw * riscoHunt * this.fatorGuardiao(attacker) * fatorCombateAleatorio(this.randomCombat) * 100 / (100 + defense * 3)));
    if (target.bonecoTreino) {
      registrarDanoDaSala(credito, damage);
      this.emit('damage', { planet:target.planet, area:target.area, x:target.x, y:target.y-20, amount:damage,
        targetId:target.id, autorId:credito?.id, ...marcas });
      return true;
    }
    if (credito && this.players.get(credito.id) === credito && this.mobs.get(target.id) === target &&
        (credito.targetId === target.id || (credito.mobAtacado?.em !== this.time && !this.targetOf(credito)))) {
      credito.mobAtacado = { id:target.id, em:this.time };
    }
    const hpAntes=target.hp;
    const duelo = playerTarget && Boolean(target.dueloId);   // duelo não entra no Hunt Analyzer
    if(playerTarget && !duelo) analisar(target,'danoRecebido',Math.min(hpAntes,damage));
    if(!duelo && credito && this.players.has(credito.id)) analisar(credito,'danoCausado',Math.min(hpAntes,damage));
    if(damage>=hpAntes && !duelo){
      if(playerTarget) registrarEncontro(target,'mortes',attacker,Boolean(attacker && (attacker.raro||CHEFES.has(attacker.type))));
      else if(!cloneTarget && credito && this.players.has(credito.id)) registrarEncontro(credito,'abates',target,Boolean(target.raro||CHEFES.has(target.type)));
    }
    target.hp = Math.max(0, target.hp - damage);
    if (!playerTarget && !cloneTarget) target.ultimoDanoEm = this.time;
    if (target.eventoOcorrenciaId && !target.teste && credito?.personagemId && credito.connected && !credito.godmode
      && this.players.get(credito.id)===credito && this.mobs.get(target.id)===target) {
      this.eventoCombate?.({personagem:credito.personagemId, ocorrencia:target.eventoOcorrenciaId,
        dano:hpAntes-target.hp, abate:target.hp===0,
        contexto:{alvo:target.id, instancia:target.eventoInstanciaId, planeta:target.planet, area:target.area}});
    }
    // Ameaça: quem bate num mob vira (ou reforça) o alvo dele, mesmo de longe e mesmo sendo mob neutro.
    if (!playerTarget && !cloneTarget && attacker && (this.players.has(attacker.id) || this.combateBoo.clones.has(attacker.id))) this.somarAmeaca(target, attacker, damage);
    this.emit('damage', { x: target.x, y: target.y - 20, amount: damage, targetId: target.id,
      autorId: credito && this.players.has(credito.id) ? credito.id : undefined, ...marcas });
    // Proficiência: roubo de vida e de Ki sobre o dano do soco que entrou.
    if (prof && soco && (prof.rouboVida || prof.rouboKi) && credito.hp > 0) {
      const causado = Math.min(hpAntes, damage);
      // Número próprio (pedido do Pedro, 19/12/2026): vida em amarelo e Ki em azul-escuro, para não confundir com a poção.
      const roubar = (campo, maximo, fracao, tipo) => {
        const antes = credito[campo]; credito[campo] = Math.min(maximo, antes + causado * fracao / 100);
        const ganho = Math.round(credito[campo] - antes);
        if (ganho >= 1) this.emit('heal', { x: credito.x, y: credito.y - (tipo === 'ki' ? 16 : 0), playerId: credito.id, planet: credito.planet, area: credito.area,
          amount: ganho, roubo: tipo, text: '+' + ganho.toLocaleString('pt-BR') + (tipo === 'ki' ? ' Ki' : ' HP') });
      };
      if (prof.rouboVida) roubar('hp', credito.stats.hp, prof.rouboVida, 'vida');
      if (prof.rouboKi) roubar('ki', credito.stats.ki, prof.rouboKi, 'ki');
    }
    if (target.hp <= 0 && !cloneTarget) {
      if (playerTarget) this.derrotarJogador(target);
      else {
        if (this.mobs.get(target.id) === target) {
          this.emit('mobDeath', {
            mobId:target.id, mobTipo:target.type, forma:target.forma,
            x:target.x, y:target.y, planet:target.planet, area:target.area,
            instancia:this.instanciaDe(target), dono:target.dono,
            fenda:target.guardiao ? 'guardiao' : undefined,
          });
        }
        target.chocolate = null; target.enfraquecido = target.defesaQuebrada = null;
        target.mysticDono = null;
        // Chefe por tempo de cópia de hunt não renasce sozinho: só volta num novo sorteio.
        if (target.chefeRaroDeHunt && target.instancia) { target.deadUntil = Infinity; const dono = this.players.get(target.instancia); if (dono?.relogioCaca?.vivos[target.type]?.area === target.area) delete dono.relogioCaca.vivos[target.type]; }
        else target.deadUntil = this.time + (target.raro && this.chefeJa ? 60 : renasceEm(target.type, this.random, target.area));
        target.telegraph = null; target.chuvaRaios = null; target.ameaca = null; target.voltando = false;
        if (credito && this.players.has(credito.id)) {
          const attacker = credito;
          attacker.ultimoAbate = this.time;   // relógio de caça do sorteio de chefes
          // Fenda Dimensional: ela nasce onde caiu o último mob comum que o jogador matou na cópia dele.
          if (target.instancia === attacker.id && podeVirarFenda({ ...target, hp: 1 }, CHEFES)) attacker.ultimoAbateFenda = { area: target.area, x: target.x, y: target.y, type: target.type, name: target.name };
          if (attacker.autoHunt && !CHEFES.has(target.type)) {
            const anteriores = (attacker.abatesRecentes ?? []).filter(id => id !== target.id);
            attacker.abatesRecentes = [...anteriores, target.id].slice(-4);
          }
          const xpBase=variarExperiencia(target.xp,this.randomCombat),nivelMob=Number.isInteger(target.level)?target.level:attacker.level;
          const experiencia=attacker.level>=CONFIG.progression.nivelMaximo?0:(target.luaDeSangue?Math.round(xpAjustadoPorNivel(xpBase,attacker.level,nivelMob)*LUA_DE_SANGUE.xp):xpAjustadoPorNivel(xpBase,attacker.level,nivelMob));
          const xpGanho = this.awardXp(attacker, experiencia, true, true, target.type); attacker.kills++;
          // XP do abate na tela, sobre o monstro, e na aba Sistema do chat: só para quem matou (pedido do Pedro, 16/12/2026).
          if (xpGanho > 0) this.emit('xp', { playerId: attacker.id, x: target.x, y: target.y - 20, amount: xpGanho, nome: target.name }); registrarAtividadePasse(attacker,'kills',1,this.agora());
          registrarAbateTask(attacker,target);
          registrarAbateBestiario(attacker, target, target.guardiao ? FENDA.guardiao.abatesBestiario : target.fenda ? FENDA.abatesBestiario : 1);
          // Proficiência de Armas (18/12/2026): a arma equipada ganha a XP do mob (chefe invocado no teste não conta).
          const nivelArma = !target.teste && registrarAbateProficiencia(attacker, xpBase);
          if (nivelArma) this.notify(attacker, NOVOS_ITENS[attacker.equipamentos.arma].nome + ' chegou ao nível ' + nivelArma + ' de proficiência! Escolha um bônus na janela de Proficiência.');
          const zeniAntes = attacker.zeni;
          const [zeniMin, zeniMax] = faixaZeniMob(target.level, target.raro);
          const bonus=bonusDaily(attacker,this.agora());
          const zeniBase=target.raro ? zeniMin : zeniMin + Math.floor(this.random() * (zeniMax - zeniMin + 1));
          const extra=zeniBase*bonus.zeni/100;
          attacker.zeni += zeniBase + Math.floor(extra) + Number(extra%1>0&&this.random()<extra%1);
          analisar(attacker,'zeni',attacker.zeni-zeniAntes);
          if(!target.raro&&CHEFES.has(target.type))registrarAtividadePasse(attacker,'bosses',1,this.agora());
          if (target.raro) { attacker.bossKills++;registrarAtividadePasse(attacker,'bosses',1,this.agora()); this.notify(attacker, target.name + ' derrotado! +' + (attacker.zeni - zeniAntes).toLocaleString('pt-BR') + ' Zeni e experiência.'); }
          // Chefe invocado pelo God Mode (teste) não conta para as sagas.
          const abateDeTeste = target.teste || target.invocacaoDeTeste;
          const avisoSaga = !abateDeTeste && registrarAbateSaga(attacker, target); if (avisoSaga) this.notify(attacker, avisoSaga);
          const avisoAndroides = !abateDeTeste && registrarAbateAndroides(attacker, target); if (avisoAndroides) this.notify(attacker, avisoAndroides);
          const avisoFloresta = !abateDeTeste && target.area === AREA_FLORESTA &&
            registrarAbateFloresta(attacker, target, objetivoTaskCumprido(attacker, AREA_FLORESTA));
          if (avisoFloresta) this.notify(attacker, avisoFloresta);
          registrarChefeDaTask(attacker, target);
          const perdidos = [];
          const fatorLoot=(1+bonus.loot/100)*(1+(lootElegivelBoss(target)?bonusBoss(attacker,'drop'):0))*(1+bonusPrey(attacker,target.type,'loot')/100)*(target.guardiao?FENDA.guardiao.fatorDrop:target.fenda?FENDA.fatorDrop:1);
          if (this.random() < Math.min(1,attacker.stats.lootChance * fracaoCristalAzul(target.type)*fatorLoot)) {
            this.entregarDrop(attacker, 'cristal-azul', target.x, target.y, perdidos);
          }
          // O Rei Piccolo da Jarra Selada tem a própria semente de 15% (em quantidade, dropsEspecificos).
          if (target.type !== JARRA_SELADA.chefe && this.random() < Math.min(1,RECOMPENSAS_MOBS.chanceSemente15*fatorLoot)) {
            this.entregarDrop(attacker, 'seed15', target.x + 12, target.y, perdidos);
          }
          // Jarra Selada (19/12/2026): Fragmento de Selo em todo mob comum de hunt.
          if (!target.raro && !target.teste && !CHEFES.has(target.type) && huntInstanciada(target.area) &&
              this.random() < Math.min(1, JARRA_SELADA.chanceFragmento * fatorLoot)) {
            this.entregarDrop(attacker, JARRA_SELADA.fragmento, target.x + 24, target.y, perdidos);
          }
          // Passagem Infernal (decisão de 20/12/2026): o C17 Infernal da task deixa cair o Fragmento do Inferno em 50%
          // dos abates, sem bônus de loot. Vale também para o invocado pelo God Mode (teste), como os outros drops dele.
          if (target.type === CHEFE_INFERNAL.type && target.dono === attacker.id &&
              this.random() < PASSAGEM_INFERNAL.chanceFragmento) {
            this.entregarDrop(attacker, PASSAGEM_INFERNAL.fragmento, target.x + 24, target.y, perdidos);
          }
          let posicaoDrop = 0;
          for (const drop of dropsEspecificos(target.type)) {
            if (this.random() >= Math.min(1,drop.chance*fatorLoot)) continue;
            this.entregarDrop(attacker, drop.item, target.x - 14 - posicaoDrop++ * 9, target.y, perdidos, sortearQuantidade(drop, () => this.random()));
          }
          // Lua de Sangue (etapa 4): o Oozaru fortalecido pela Lua deixa cair as peças do conjunto do Goku.
          if (target.luaDeSangue) for (const drop of LUA_DE_SANGUE.drops) {
            if (this.random() < Math.min(1, drop.chance * fatorLoot)) this.entregarDrop(attacker, drop.item, target.x + 14 + posicaoDrop++ * 9, target.y, perdidos);
          }
          this.avisarLootPerdido(attacker, perdidos);
          if (this.mobs.get(target.id)===target &&
              (target.raro ? registrarAbateChefeRaro(attacker,target) : registrarAbateCacador(attacker,target))) {
            this.abateCondecoracaoConfirmado?.(attacker,target.raro?'chefes':'mobs');
          }
        }
        if (target.dono || target.fenda) this.mobs.delete(target.id);   // chefe pessoal da saga e invasor da Fenda: não renascem
        // Sala do Selo / Sala Infernal: venceu o chefe; volta ao ponto onde usou o item em alguns segundos.
        const salaSelo = mobDeSalaDeChefe(target) && this.players.get(target.dono)?.salaSelo;
        if (salaSelo && salaSelo.voltarEm === null) {
          const t = textosDaSala(salaSelo);
          salaSelo.voltarEm = this.time + t.volta;
          this.notify(this.players.get(target.dono), t.vitoria + ' Você volta em ' + t.volta + ' segundos.');
        }
      }
    }
    return true;
  }
  derrotarJogador(p) {
    if (p.dueloId) { this.limparEfeitosFormaPiccolo(p); return this.duelos.derrota(p); }
    this.limparEfeitosFormaPiccolo(p);
    this.telemetria?.('morte', { personagem: p.personagemId ?? p.id, nivel: p.level, planeta: p.planet, area: p.area ?? null });
    p.respawnAt = this.time + CONFIG.respawnDelay;
    p.autoHunt = false;
    p.transformed = false;
    p.formaAte = 0;
    p.charge = null;

    p.penalidadeMorte = null;
    let aviso = 'Derrotado.';
    if (!p.godmode) {
      const { nivel, xp, perda } = progressoAposMorte(p.level, p.xp, bonusBoss(p,'protecao'));
      p.xp = xp;
      if (perda > 0) p.penalidadeMorte = { xp: perda, nivelAnterior: p.level };
      if (perda > 0) aviso += ' Perdeu ' + perda.toLocaleString('pt-BR') + ' XP.';
      if (nivel < p.level) {
        aviso += ' Nível ' + p.level + ' → ' + nivel + '.';
        p.level = nivel;
        p.stats = statsFor(nivel, p.vocacao, p.equipamentos, 0, p.treinamento, p.proficiencia);
        atualizarCapacidade(p);
        p.ki = Math.min(p.ki, p.stats.ki);
      }
    }
    atualizarBarraPadrao(p);
    this.notify(p, aviso + ' Volta ao começo da área em ' + CONFIG.respawnDelay + ' segundos.');
  }
  // Devolve o XP ganho já com todos os bônus (VIP, poção, recompensa diária, Bosstiário e Prey), para o abate
  // mostrar na tela e no chat.
  awardXp(p, amount, deAbate = false, comBonus = true, tipoAbatido = null) {
    const agora=this.agora(), daily=deAbate?bonusDaily(p,agora):null;
    const bonus = comBonus ? bonusXpPremium(p, agora)+(daily?daily.xp+daily.xpTemporario:0)
      +(deAbate ? Math.round(100*bonusBoss(p,'xp')) + bonusPrey(p,tipoAbatido,'xp') + bonusProficiencia(p).xpExtra : 0) : 0;
    // No God Mode, somente o XP de combate entra na progressão temporária de teste.
    if ((p.godmode && !deAbate) || p.level >= CONFIG.progression.nivelMaximo) {
      if (deAbate) analisar(p, 'xp', amount);
      return 0;
    }
    // Acumula os centésimos para que abates que rendem pouco XP respeitem o percentual.
    const resto = p.godmode ? (p.restoXpGodmode ?? 0) : p.bonusPremium.restoXp;
    const centesimos = amount * bonus + resto;
    const xp = amount + Math.floor(centesimos / 100);
    if (p.godmode) p.restoXpGodmode = centesimos % 100;
    else p.bonusPremium.restoXp = centesimos % 100;
    if (deAbate) analisar(p, 'xp', xp);
    p.xp += xp;
    const nivelAnterior=p.level;
    while (p.level < CONFIG.progression.nivelMaximo && p.xp >= xpForLevel(p.level)) {
      p.xp -= xpForLevel(p.level); p.level++; const old = p.stats; p.stats = statsFor(p.level, p.vocacao, p.equipamentos, 0, p.treinamento, p.proficiencia);
      atualizarCapacidade(p);
      if(p.level===CONFIG.skills.superKamehameha || (p.vocacao==='piccolo' && p.level===LIGHT_GRENADE.nivel)) atualizarBarraPadrao(p);
      p.hp = Math.min(p.stats.hp, p.hp + p.stats.hp - old.hp); p.ki = Math.min(p.stats.ki, p.ki + p.stats.ki - old.ki);
      this.emit('level', { playerId: p.id, x: p.x, y: p.y, level: p.level });
      if (!p.godmode) this.telemetria?.('nivel_up', { personagem: p.personagemId ?? p.id, nivel: p.level, vocacao: p.vocacao });
      const skillsUnlock = [
        ['ki', 'Rajada de Ki'], ['dash', 'Imagem Residual'], ['kame', 'Kamehameha'],
        ['barrier', 'Barreira de Ki'], ['genki', 'Genki Dama'], ['ryuken', 'Ryuken'], ['superKamehameha', 'Super Kamehameha']
      ].filter(([key]) => (key === 'ki' || p.vocacao !== 'piccolo') && CONFIG.skills[key] === p.level).map(([, name]) => name);
      const formsUnlock = formasDaVocacao(p.vocacao).filter(forma => forma.nivel === p.level).map(forma => forma.nome);
      const booUnlock = p.vocacao === 'boo' ? [CHOCOLATE_BEAM, ...Object.values(TECNICAS_BOO)].filter(t => t.nivel === p.level).map(t => t.nome) : [];
      const piccoloUnlock = p.vocacao === 'piccolo' ? [MAKANKOSAPPO,MYSTIC_ATTACK,HELLZONE,REGENERACAO_NAMEKUSEIJIN,LIGHT_GRENADE].filter(t=>t.nivel===p.level).map(t=>t.nome) : [];
      const desbloqueios = [...skillsUnlock, ...formsUnlock, ...booUnlock, ...piccoloUnlock];
      const unlock = desbloqueios.length ? ' Desbloqueado: ' + desbloqueios.join(' e ') + '!' : '';
      this.notify(p, 'Nível ' + p.level + '! Todos os atributos aumentaram.' + unlock);
    }
    if (p.godmode && p.level === CONFIG.progression.nivelMaximo) p.xp = 0;
    if (!p.godmode && p.level > nivelAnterior) this.nivelConfirmado?.(p,nivelAnterior);
    return xp;
  }
  move(entity, dx, dy, dt, speed, radius = 15) {
    // Só mobs bloqueiam outros mobs. Jogadores atravessam seus corpos para sair de cercos.
    if (this.mobs.get(entity.id) === entity) {
      const antes = { x: entity.x, y: entity.y };
      const fator = this.combateBoo.fatorMovimento(entity);
      this.moverMob(entity, dx * speed * dt * fator, dy * speed * dt * fator, true);
      entity.moving = distance(antes, entity) > 0.01;
      return;
    }
    const perto = this.estaNoDepot(entity, 80) && this.players.get(entity.id) === entity;
    const [x, y] = deslocar(entity.planet, entity.x, entity.y, dx, dy, speed * dt, radius, entity.area, Boolean(entity.autoHunt && !naZonaSegura(entity)),
      perto ? bloqueioDePosto(this.postosOcupadosPorOutros(entity)) : null);
    if (this.combateBoo.clones.has(entity.id) && !this.combateBoo.passoLivre(entity, { x, y })) {
      entity.moving = false;
      return;
    }
    entity.x = x; entity.y = y;
    entity.moving = Math.hypot(dx, dy) > 0.05;
    if (perto) this.atualizarPostoDepot(entity);
  }
  // Raio no chão, incluindo a largura extra dos gigantes (pedido do Pedro, 07/11).
  raioMob(m) { return 22 + (m.corpo || 0); }
  moverMob(m, dx, dy, colidir = false, evitarZonaSegura = false) {
    if (m.bonecoTreino) return false;
    const raio = this.raioMob(m), passos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4));
    const mundo = PLANETS[m.planet];
    const livre = (x, y) => x >= raio && y >= raio && x <= mundo.w - raio && y <= mundo.h - raio
      && (!evitarZonaSegura || !naZonaSegura({ planet: m.planet, area: m.area, x, y }))
      && pesLivres(m.planet, x, y, raio / 0.6, m.area)
      && (!colidir || ![...(this.mobsPorLugar?.get(this.chaveLugar(m)) ?? this.mobs.values())].some(outro => outro !== m && outro.hp > 0 && this.mesmoLugar(m, outro)
        && Math.hypot(x - outro.x, y - outro.y) < raio + this.raioMob(outro) - 0.001));
    // Passos curtos impedem atravessar uma parede ou outro corpo entre dois ticks.
    for (let i = 0; i < passos; i++) {
      if (livre(m.x + dx / passos, m.y)) m.x += dx / passos;
      if (livre(m.x, m.y + dy / passos)) m.y += dy / passos;
    }
  }
  separarMobs() {
    // Cada lugar (planeta, área e cópia da hunt) é resolvido à parte: com uma cópia por jogador, comparar todos com
    // todos crescia com o quadrado do número de jogadores.
    for (const vivos of this.agruparMobsPorLugar().values()) if (vivos.length > 1) this.separarGrupo(vivos);
  }
  chaveLugar(m) { return m.planet + '|' + (m.area || '') + '|' + (this.instanciaDe(m) || ''); }
  // Mobs vivos por lugar (planeta, área e cópia da hunt). Mob sem cópia entra também em todas as cópias da área.
  agruparMobsPorLugar() {
    const grupos = new Map(), avulsos = [];
    for (const m of this.mobs.values()) if (m.hp > 0) {
      const chave = this.chaveLugar(m);
      if (!grupos.has(chave)) grupos.set(chave, []); grupos.get(chave).push(m);
      if (!this.instanciaDe(m) && huntInstanciada(m.area)) avulsos.push(m);
    }
    for (const m of avulsos) for (const [chave, lista] of grupos) if (chave.startsWith(m.planet + '|' + m.area + '|') && !lista.includes(m)) lista.push(m);
    return grupos;
  }
  separarGrupo(vivos) {
    // Resolve também nascimento, renascimento e crescimento da forma do Freeza.
    for (let rodada = 0; rodada < 32; rodada++) {
      let sobrepostos = false;
      for (let i = 0; i < vivos.length; i++) for (let j = i + 1; j < vivos.length; j++) {
        const a = vivos[i], b = vivos[j];
        if (!this.mesmoLugar(a, b)) continue;
        const d = distance(a, b), falta = this.raioMob(a) + this.raioMob(b) - d;
        if (falta <= 0.01 || this.mobPresoPorMystic(a,true) || this.mobPresoPorMystic(b,true)) continue;
        sobrepostos = true;
        const angulo = (i + j) * 2.399963229728653;
        const nx = d > 0.001 ? (b.x - a.x) / d : Math.cos(angulo);
        const ny = d > 0.001 ? (b.y - a.y) / d : Math.sin(angulo);
        const aAtordoado = a.chocolate?.until > this.time || this.mobPresoPorMystic(a);
        const bAtordoado = b.chocolate?.until > this.time || this.mobPresoPorMystic(b);
        if (aAtordoado && bAtordoado) continue;
        const antes = { x: a.x, y: a.y };
        const deslocamento = falta * (bAtordoado ? 1 : 0.5);
        if (!aAtordoado) this.moverMob(a, -nx * deslocamento, -ny * deslocamento);
        const afastou = Math.max(0, (antes.x - a.x) * nx + (antes.y - a.y) * ny);
        if (!bAtordoado) this.moverMob(b, nx * (falta - afastou), ny * (falta - afastou));
      }
      if (!sobrepostos) break;
    }
  }
  // Em planetas com máscara, segue pontos da rota livre (recalculados quando o alvo se move ou a cada 1,5 s).
  // A caça automática para se o alvo ficou sem rota; cliques e inimigos mantêm o desvio local de segurança.
  steer(entity, target, dt, speed, alcanceFinal = 0) {
    let alcancavel = true;
    if (temMascara(entity.planet)) {
      const rota = entity.rota;
      const evitarZonaSegura = Boolean(entity.autoHunt && !naZonaSegura(entity));
      const velha = !rota || this.time - rota.em > 1.5 || rota.alcance !== alcanceFinal || rota.evitarZonaSegura !== evitarZonaSegura || Math.hypot(rota.alvo.x - target.x, rota.alvo.y - target.y) > 60;
      if (velha) {
        // Mob: rota com folga do tamanho do corpo (moverMob testa os pés a raioMob do centro; a grade usa 60% da folga).
        const folga = this.mobs.get(entity.id) === entity ? Math.round(this.raioMob(entity) / 0.6) : 0;
        const pontos = caminhoPorTerra(entity.planet, entity, target, entity.area, alcanceFinal, evitarZonaSegura, folga);
        entity.rota = { alvo: { x: target.x, y: target.y }, em: this.time, alcance: alcanceFinal, evitarZonaSegura, pontos: pontos || [], encontrada: pontos !== null };
        alcancavel = Boolean(pontos);
      }
      alcancavel = alcancavel && entity.rota.encontrada;
      if (!alcancavel && (alcanceFinal > 0 || evitarZonaSegura)) return false;
      const pontos = entity.rota.pontos;
      while (pontos.length > 1 && Math.hypot(pontos[0].x - entity.x, pontos[0].y - entity.y) < 5) pontos.shift();
      if (pontos.length && (alcanceFinal > 0 || pontos.length > 1 || Math.hypot(pontos[0].x - entity.x, pontos[0].y - entity.y) > 12)) target = pontos[0];
    }
    if (distance(entity, target) < 1) { entity.moving = false; return alcancavel; }
    let dir = norm(target.x - entity.x, target.y - entity.y);
    const obstacle = OBSTACLES.find(o => segmentDistance(o.x, o.y, entity.x, entity.y, entity.x + dir.x * 90, entity.y + dir.y * 90) < o.r + 22 && distance(entity, o) < o.r + 100);
    if (obstacle) {
      const cross = dir.x * (obstacle.y - entity.y) - dir.y * (obstacle.x - entity.x);
      const side = cross > 0 ? -1 : 1;
      dir = norm(dir.x - dir.y * side * 1.8, dir.y + dir.x * side * 1.8);
    }
    // Se o passo não sai do lugar (encostado num canto), tenta desviar em 45° e depois 90°, para os dois
    // lados, em vez de ficar empurrando a parede.
    const dtMovimento = speed > 0 ? Math.min(dt, distance(entity, target) / speed) : dt;
    const antes = { x: entity.x, y: entity.y };
    for (const giro of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2]) {
      const c = Math.cos(giro), s = Math.sin(giro), d = { x: dir.x * c - dir.y * s, y: dir.x * s + dir.y * c };
      this.move(entity, d.x, d.y, dtMovimento, speed);
      if (Math.hypot(entity.x - antes.x, entity.y - antes.y) > speed * dtMovimento * 0.3) break;
      entity.x = antes.x; entity.y = antes.y;
    }
    entity.facing = dir;
    return alcancavel;
  }
  updatePlayer(p, dt) {
    if (p.observacaoCriador) return;
    if (!p.salaTreino && !p.dueloId) analisar(p,'segundos',dt);
    p.moving = false;
    if (!p.connected) { this.sairDaSalaTreino(p); this.sairDaSalaSelo(p); this.limparEfeitosFormaPiccolo(p); if (p.charge?.booTecnica || p.charge?.bigBangAttack || p.charge?.chocolateBeam || p.charge?.booKi || p.charge?.booSoco || p.charge?.piccoloBasico || p.charge?.makankosappo || p.charge?.mysticAttack || p.charge?.regeneracaoNamekuseijin || p.charge?.granadaPiccolo) p.charge = null; p.forma = 'base'; p.formaAte = 0; atualizarBarraPadrao(p); return; }
    // Extensor ativo: o tempo corre só online (como quando era equipamento).
    const extensor = p.bonusPremium.extensor;
    if (extensor) {
      extensor.segundos -= dt;
      if (extensor.segundos <= 0) {
        encerrarExtensor(p);
        this.notify(p, 'O extensor da mochila expirou.');
      }
    }
    if (p.godmode) {
      if (p.godmodeOptions?.hpInfinite !== false) p.hp = p.stats.hp;
      if (p.godmodeOptions?.kiInfinite !== false) p.ki = p.stats.ki;
    }
    if (p.hp <= 0) {
      this.limparEfeitosFormaPiccolo(p);
      if (p.charge?.bigBangAttack || p.charge?.booTecnica || p.charge?.granadaPiccolo || p.charge?.regeneracaoNamekuseijin) p.charge = null;
      p.forma = 'base'; p.formaAte = 0;
      atualizarBarraPadrao(p);
      // Renasce no começo da mesma área (decisão do Pedro; pode mudar), protegido por alguns segundos.
      if (this.time >= p.respawnAt) { this.levar(p, lugar(p.area || 'terra')); p.hp = p.stats.hp; p.ki = p.stats.ki; }
      return;
    }
    // Forja, cabeça com tier: a cada 2 s, chance de tirar 2 s das recargas de técnicas em andamento.
    // Fica antes das saídas de carga (Kamehameha, Genki etc.): na hunt o personagem passa quase o tempo todo carregando.
    // O alvo do Raio de Chocolate caiu antes do fim: o efeito acabou, então a recarga começa a contar agora.
    if (p.chocolateEfeito && !(this.alvoPorId(p.chocolateEfeito.alvo)?.hp > 0)) {
      if (p.chocolateEfeito.ate > this.time) p.chocolateBeamReady = Math.min(p.chocolateBeamReady, this.time + this.recarga(p, CHOCOLATE_BEAM.recarga, 'chocolateBeam'));
      p.chocolateEfeito = null;
    }
    if (!naZonaSegura(p) && aplicarCabeca(p, this.time, this.randomCombat)) this.emit('forja', { playerId: p.id, x: p.x, y: p.y - 20, texto: 'Recarga −2 s', efeito: 'cabeca' });
    if (!p.salaTreino) avancarPocaoXp(p, dt);
    if (avancarVendaAutomatica(p, dt)) {
      // Renova no mesmo instante: mais abaixo o personagem pode estar carregando um golpe, e o loot desse intervalo não seria vendido.
      this.usarConsumiveisPagosAutomaticos(p);
      this.notify(p, p.bonusPremium.venda ? 'Venda automática renovada por mais 24 horas.' : 'A venda automática terminou. Os itens marcados voltam a ir para a mochila.');
    }
    if (p.forma === 'gogeta' && p.formaAte > 0 && this.time >= p.formaAte) {
      p.forma = 'base'; p.formaAte = 0; atualizarBarraPadrao(p); this.notify(p, 'A fusão de Gogeta terminou. Forma base.');
    }
    // O botão principal pausa toda a automação, sem apagar as preferências.
    if (!p.autoHunt && p.charge?.automated && !p.charge.liberada) p.charge = null;
    for (const prey of passarTempoPrey(p, dt, this.random, this.time)) {
      const nome = p.prey.segundoSlot ? 'Prey ' + (prey.slot + 1) : 'Prey';
      if (prey.renovou) this.notify(p, prey.bonusNovo ? nome + ' renovada com bônus novo: ' + PREY.cards.autoBonus + ' Prey Card usado.'
        : nome + ' renovada com o mesmo bônus: ' + PREY.cards.lock + ' Prey Cards usados.');
      else if (prey.acabou) this.notify(p, prey.semCards ? nome + ' terminou: faltaram Prey Cards para renovar. Uma lista nova está na Enciclopédia.' : nome + ' terminou. Uma lista nova está na Enciclopédia.');
    }
    const taxas = taxasRegeneracao(p, this.time, this.agora());
    if (taxas.hpComida || taxas.hpEquipamento) {
      const antes = p.hp;
      p.hp = Math.min(p.stats.hp, p.hp + (taxas.hpComida + taxas.hpEquipamento) * dt);
      analisar(p, 'cura', p.hp - antes);
    }
    if (p.autoHunt && !(p.charge?.regeneracaoNamekuseijin && !p.charge.liberada)) {
      const fracaoHp = p.hp / p.stats.hp;
      const regenerando = p.autoHealExtra && fracaoHp < p.healExtraThreshold / 100 &&
        this.cast(p,REGENERACAO_NAMEKUSEIJIN.id,true).ok;
      if (!regenerando && p.autoHeal && fracaoHp < p.healThreshold / 100) this.cast(p,'heal',true);
    }
    if (taxas.kiNatural) p.ki = Math.min(p.stats.ki, p.ki + dt * taxas.kiNatural);
    p.ki = clamp(p.ki + dt * (taxas.kiEquipamento + taxas.kiComida - taxas.drenoForma), 0, p.stats.ki);
    this.verificarKiDaForma(p);
    // Selo do Rei Piccolo: paralisado, sem andar nem atacar (poções e comida continuam valendo).
    if (p.seladoAte > this.time) { p.moving = false; p.charge = null; return; }
    // Duelo: parado na contagem e no resultado.
    if (p.dueloId && !this.duelos.emLuta(p)) { p.charge = null; p.moveTo = null; return; }
    if (p.charge?.regeneracaoNamekuseijin) {
      if (!p.charge.liberada && this.time-p.charge.started+1e-9>=REGENERACAO_NAMEKUSEIJIN.pulso) {
        p.charge.liberada=true;
        this.aplicarCura(p,p.stats.hp*REGENERACAO_NAMEKUSEIJIN.cura*fatorTreinamento(p,REGENERACAO_NAMEKUSEIJIN.id,'cura')*fatorCuraDaClasse(this.perfilClasses,p),false);
      }
      if (this.time>=p.charge.until) p.charge=null;
      return;
    }
    if (p.charge?.granadaPiccolo) { this.atualizarCargaGranadaPiccolo(p); return; }
    if (p.charge?.mysticAttack) { this.atualizarMysticAttack(p); return; }
    if (p.charge?.makankosappo) { this.atualizarCargaMakankosappo(p); return; }
    if (p.makankosappoAtivo) {
      p.facing = p.makankosappoAtivo.direction;
      return;
    }
    if (p.charge?.booTecnica) { this.combateBoo.atualizarCarga(p); return; }
    if (p.charge?.chocolateBeam) {
      this.atualizarCargaChocolate(p);
      return;
    }
    if (p.charge?.booKi || p.charge?.booSoco || p.charge?.piccoloBasico) {
      if (naZonaSegura(p)) p.charge = null;
      else if (this.time + 1e-9 >= p.charge.until) {
        const ataque = p.charge;
        p.charge = null;
        if (ataque.booKi || ataque.piccoloBasico === 'rajada') this.dispararRajada(p, ataque.direction);
        else {
          const alvo = this.mobs.get(ataque.targetId) || this.players.get(ataque.targetId);
          const alvoNoAlcance = alvo?.hp > 0 && this.mesmoLugar(p, alvo) && !naZonaSegura(alvo) && this.distanciaAoCorpo(p, alvo) <= 70;
          this.emitirArDoSoco(p, ataque.direction, alvoNoAlcance && alvo);
          if (alvoNoAlcance)
            this.hit(p, alvo, p.stats.attack * fatorArma(p.stats.atkArma) * multiplicadorDaForma(p.forma, 'soco') * fatorTreinamento(p, 'basic', 'dano'), { soco: true });   // Piccolo e Boo. Socos com animação de preparo também usam a arma.
        }
      }
      return;
    }
    if (p.charge?.purificador) { this.atualizarCargaPurificador(p); return; }
    if (p.charge?.bigBangKame) { this.atualizarCargaBigBangKame(p); return; }
    if (p.charge?.bigBangAttack) {
      const automatica = p.charge.automated;
      this.atualizarCargaBigBangAttack(p);
      if (automatica || p.charge?.bigBangAttack) return;
    }
    if (p.charge?.finalFlash) {
      const automatica = p.charge.automated;
      this.atualizarCargaFinalFlash(p);
      if (automatica || p.charge?.finalFlash) return;
    }
    if (p.charge?.automated && (p.charge.kame || p.charge.galick)) {
      this.atualizarCargaFeixe(p);
      return;
    }
    if (p.autoHunt && (p.ryuken?.automated || this.genkiCharges.some(g => g.owner === p.id && g.automated))) return;
    if (p.finalFlashAtivo && !p.finalFlashAtivo.automated) {
      p.facing = p.finalFlashAtivo.direction;
      return;
    }
    const agora = this.agora();
    if (!vipMontariaAtiva(p,agora)) {
      if (p.montaria === 'nimbus-vip') p.montaria = 'nimbus';
      if (p.montariaPreferida === 'nimbus-vip') p.montariaPreferida = 'nimbus';
    }
    const velocidade = velocidadeMovimento(p, agora);
    const inicioDoPasso = { x: p.x, y: p.y };
    // Fenda Dimensional pelo Auto Hunt: só depois de acabar com os mobs que estão atacando ele.
    const indoParaFenda = Boolean(p.autoHunt && !naZonaSegura(p) && this.fendaDoAutoHunt(p));
    if (this.time - p.inputAt > 0.35) p.input = { x: 0, y: 0 };
    if (this.time < p.dashUntil) this.move(p, p.dashDirection.x, p.dashDirection.y, dt, 620);
    else if (p.input.x || p.input.y) this.move(p, p.input.x, p.input.y, dt, velocidade * (p.charge ? 0.35 : 1));
    else if (p.autoHunt && naZonaSegura(p)) {
      p.targetId = null; p.charge = null;
      p.saidaSegura ||= this.saidaDaZonaSegura(p);
      if (p.saidaSegura) this.steer(p, p.saidaSegura, dt, velocidade);
    }
    else if (indoParaFenda) {
      // "Entrar na Fenda Dimensional" marcado e ninguém atacando: vai direto pisar na fenda aberta, olhando para onde anda.
      const fenda = p.fenda.aberta;
      p.saidaSegura = null; p.targetId = null; p.patrulha = null;
      if (p.caca?.alvo !== 'fenda') { p.caca = { alvo: 'fenda', melhor: Infinity, desde: this.time }; p.rota = null; }
      if (this.emPoseDeDisparo(p)) p.caca.desde = this.time;
      else {
        const alcancavel = this.steer(p, fenda, dt, velocidade);   // mira no ponto (alcance curto não cabe na grade de rotas)
        const d = distance(p, fenda);
        // Sem caminho ou travado 3 s: volta a caçar e tenta de novo em 10 s.
        if (!alcancavel || (d >= p.caca.melhor - 8 && this.time - p.caca.desde > 3)) { p.fendaTentarEm = this.time + 10; p.caca = null; p.rota = null; }
        else if (d < p.caca.melhor - 8) { p.caca.melhor = d; p.caca.desde = this.time; }
      }
    }
    else if (p.autoHunt) {
      p.saidaSegura = null;
      // Na pose de disparo ele escolhe o alvo normalmente, mas não anda (e o tempo parado não conta como caça travada).
      const naPose = this.emPoseDeDisparo(p);
      // Reavalia a cada passo para reagir ao aparecimento de chefes e a inimigos mais próximos.
      const alcanceKame = p.vocacao === 'goku' && p.level >= CONFIG.skills.kame ? estagioKame(p.level).alcance + KAME.mao : 0;
      const raioCaca = p.autoSkills ? Math.max(CONFIG.autoHuntRaio, alcanceKame) : CONFIG.autoHuntRaio;
      const target = this.alvoMaisProximo(p, raioCaca);
      if (target) {
        if (target.id !== p.caca?.alvo) { p.caca = { alvo: target.id, melhor: Infinity, desde: this.time }; p.rota = null; }
        p.targetId = target.id;
        // A distância da técnica determina quando disparar, não onde a caça para.
        // Continua a aproximação para poder finalizar com ataque básico mesmo em recarga/sem Ki.
        if (naPose) { if (p.caca) p.caca.desde = this.time; }
        else if (distance(p, target) > 49) {
          const alcancavel = this.steer(p, target, dt, velocidade, 40);
          // Progresso pelo que falta da rota: contornando um obstáculo a linha reta até o alvo cresce mesmo andando
          // certo (22/12/2026). Sem rota (mapa sem máscara), vale a linha reta.
          const rota = p.rota?.encontrada && p.rota.pontos.length ? p.rota.pontos : null;
          const d = rota ? comprimentoDoCaminho(p, rota) : distance(p, target);
          if (!alcancavel) { (p.ignorar ||= {})[target.id] = this.time + 10; p.targetId = null; p.caca = null; p.rota = null; }
          else if (d < p.caca.melhor - 8) { p.caca.melhor = d; p.caca.desde = this.time; }
          else if (this.time - p.caca.desde > 3) { (p.ignorar ||= {})[target.id] = this.time + 10; p.targetId = null; p.caca = null; p.rota = null; }
        } else if (p.caca) p.caca.desde = this.time;
      } else {
        p.targetId = null;
        if (!p.patrulha || distance(p, p.patrulha) < 55) p.patrulha = this.proximaPatrulha(p);
        if (p.patrulha && !naPose) {
          const idPatrulha = 'patrulha:' + p.patrulha.id;
          if (idPatrulha !== p.caca?.alvo) p.caca = { alvo: idPatrulha, melhor: Infinity, desde: this.time };
          const alcancavel = this.steer(p, p.patrulha, dt, velocidade, 40);
          const d = distance(p, p.patrulha);
          if (!alcancavel) { p.patrulha = null; p.caca = null; p.rota = null; }
          else if (d < p.caca.melhor - 8) { p.caca.melhor = d; p.caca.desde = this.time; }
          else if (this.time - p.caca.desde > 3) { p.patrulha = null; p.caca = null; p.rota = null; }
        }
      }
    } else if (p.moveTo) {
      const destino = p.moveTo;
      if (distance(p, destino) < (destino.pontos ? 2 : 16)) { p.moveTo = null; p.rota = null; }
      else {
        if (destino.pontos) {
          // Ponto intermediário vale como alcançado a 6 unidades: colado em árvore/pedra o corpo não encosta no ponto
          // exato e ficava escorregando de um lado para o outro (tremor ao andar na grama, relato do Pedro, 23/11/2026).
          while (destino.pontos.length > 1 && distance(p, destino.pontos[0]) < 6) destino.pontos.shift();
          const alvo = destino.pontos[0], d = distance(p, alvo), dir = norm(alvo.x - p.x, alvo.y - p.y);
          this.move(p, dir.x, dir.y, Math.min(dt, d / velocidade), velocidade); p.facing = dir;
        } else this.steer(p, destino, dt, velocidade);
        // Progresso medido em janelas de 1 s: quanto o corpo saiu do lugar desde o começo da janela. Antes a janela
        // recomeçava sempre que o corpo se afastava 4 unidades do ponto guardado, e o vaivém de ~7 unidades perto de
        // árvore/pedra contava como progresso: o tremor não acabava nunca (relato do Pedro, 23/11/2026). Um desvio de
        // verdade anda mais de 100 unidades por segundo (até no nível 1); o vaivém, menos de 30.
        if (!destino.progresso) destino.progresso = { x: p.x, y: p.y, em: this.time };
        else if (this.time - destino.progresso.em >= 1) {
          if (distance(p, destino.progresso) < 30) { p.moveTo = null; p.rota = null; p.moving = false; }
          else destino.progresso = { x: p.x, y: p.y, em: this.time };
        }
      }
    }
    if (naZonaSegura(p)) { p.charge = null; return; }
    if (p.finalFlashAtivo) return;
    if (p.autoHunt && this.time >= p.kiReady) {
      const fracaoHp = p.hp / p.stats.hp;
      const fracaoKi = p.ki / p.stats.ki;
      const usarEnergia = p.autoEnergyPotion && fracaoHp < p.energyPotionThreshold / 100 && p.inventory['pocao-energia'] > 0;
      const usarKi = p.autoKi && fracaoKi < p.kiThreshold / 100 && p.inventory.ki > 0;
      if (usarEnergia && (!usarKi || fracaoHp <= fracaoKi)) this.usePotion(p, 'pocao-energia');
      else if (usarKi) this.usePotion(p);
    }
    if (p.autoHunt && p.autoSeed && p.hp / p.stats.hp < p.seedThreshold / 100 && p.inventory['seed' + p.seedSelected] > 0 && this.time >= p.seedReady) this.useSeed(p, p.seedSelected);
    if (p.autoHunt && p.autoFood && p.foodUntil <= this.time) {
      const comida = escolherComidaAutomatica(p), escolhida = p.comidaEscolhida;
      // A escolhida acabou e a automática pegou outra: avisa uma vez (volta a avisar se ela reaparecer e acabar).
      if (escolhida && p.inventory[escolhida] > 0) p.avisoComidaEscolhida = false;
      else if (escolhida && comida && !p.avisoComidaEscolhida) {
        p.avisoComidaEscolhida = true;
        this.notify(p, ITENS_NEGOCIAVEIS[escolhida].nome + ' acabou: a comida automática vai escolher outra da mochila.');
      }
      if (comida) this.useFood(p, comida);
    }
    this.usarConsumiveisPagosAutomaticos(p);
    if (p.bonusPremium.capacidadeRetida) atualizarCapacidade(p);
    const combo = p.comboAutoHunt;
    const conjurandoCombo = combo && (p.ryuken || this.genkiCharges.some(g => g.owner === p.id));
    if (p.autoHunt && !conjurandoCombo) this.aplicarBuffDoCombo(p);
    if (p.autoHunt && p.autoSkills && !conjurandoCombo) this.defesaDoCombo(p);
    // Indo para a fenda ele não mira nem ataca ninguém (senão andava de costas, virado para o mob mais perto).
    let target = indoParaFenda ? null : this.targetOf(p) || (p.autoHunt ? this.alvoMaisProximo(p, CONFIG.autoHuntRaio) : this.nearestMob(p, 320));
    // O caminho pode apontar para um desvio: na hora de lutar, o corpo olha para o inimigo.
    if (p.autoHunt && target) p.facing = this.aimDirection(p, target);
    if (p.vocacao !== 'boo' && p.autoHunt && p.autoAttack && target && this.distanciaAoCorpo(p, target) < 70) this.cast(p, 'basic', true);
    // O golpe pode ter derrotado o alvo neste mesmo passo; nunca calcule uma skill
    // usando o HP antigo nem gaste Ki em um cadáver.
    if (target && target.hp <= 0 && p.autoHunt) {
      target = this.alvoMaisProximo(p, CONFIG.autoHuntRaio);
      p.targetId = target?.id || null;
    }
    if (p.autoHunt && (p.autoSkills || p.autoAttack) && target && !p.charge && !conjurandoCombo && !this.kamehamehas.some(k => k.owner === p.id && !k.impacto)) {
      const attackFactor = multiplicadorDaForma(p.forma, 'soco') * fatorArma(p.stats.atkArma) * fatorTreinamento(p, 'basic', 'dano');
      const defesaDoAlvo = target.stats?.defense ?? target.defesa ?? 1;
      const danoBasico = Math.max(1, Math.round(p.stats.attack * attackFactor * 100 / (100 + defesaDoAlvo * 3)));
      const danoKi = Math.max(1, Math.round(p.stats.attack * multiplicadorDaForma(p.forma, 'rajada') * fatorTreinamento(p, 'ki', 'dano') * 100 / (100 + defesaDoAlvo * 3)));
      const basicoPronto = this.time >= p.basicReady;
      const pertoParaBasico = this.distanciaAoCorpo(p, target) <= 70;
      const morreriaNoBasico = p.autoAttack && pertoParaBasico && basicoPronto && target.hp <= danoBasico;
      const prefereBasico = p.autoAttack && pertoParaBasico && (target.hp <= danoBasico || (basicoPronto && target.hp <= danoKi));
      const vegeta = p.vocacao === 'vegeta';
      const podeKame = p.vocacao === 'goku' && p.level >= 3
        && this.distanciaAoCorpo(p, target) <= estagioKame(p.level).alcance + KAME.mao;
      const podeRajada = p.autoAttack && !pertoParaBasico && p.ki > p.stats.ki * 0.15 && distance(p, target) < 390;
      const tentar = skill => this.cast(p, skill, true).ok;
      let usouTecnica = false;
      if (p.autoSkills && combo) {
        usouTecnica = this.dispararComboAutoHunt(p);
      } else if (p.autoSkills && p.vocacao === 'boo' && !morreriaNoBasico) {
        usouTecnica = [...Object.keys(TECNICAS_BOO).reverse(), CHOCOLATE_BEAM.id].some(tentar);
      } else if (p.autoSkills && p.vocacao === 'piccolo' && !morreriaNoBasico) {
        usouTecnica = tentar(LIGHT_GRENADE.id) || tentar(HELLZONE.id) || tentar(MAKANKOSAPPO.id) || tentar(MYSTIC_ATTACK.id);
      } else if (p.autoSkills && vegeta) {
        usouTecnica = (!morreriaNoBasico && !prefereBasico && (tentar('finalFlash') || tentar('bigBangAttack'))) || tentar('galick');
      } else if (p.autoSkills && !morreriaNoBasico && !prefereBasico && podeKame && target.hp > danoKi) {
        usouTecnica = (usaSuperKame(p) && tentar('superKamehameha'))
          || (usaRyuken(p) && tentar('ryuken')) || tentar('kame');
      }
      if (usouTecnica && (p.charge || p.ryuken || this.genkiCharges.some(g => g.owner === p.id))) p.moving = false;
      if (!usouTecnica && podeRajada && (!combo || kiPermiteCombo(p, 'ki'))) tentar('ki');
    }
    if (p.vocacao === 'boo' && p.autoHunt && p.autoAttack && !p.charge && target && this.distanciaAoCorpo(p, target) < 70)
      this.cast(p, 'basic', true);
    if (p.charge?.galick || p.charge?.kame) this.atualizarCargaFeixe(p);
    // O soco/rajada/técnica saiu neste passo, depois do movimento: o corpo volta ao ponto do começo do passo, senão a
    // pose aparece um quadro deslizando. Cargas longas ficam de fora (o alcance delas foi medido no ponto já andado);
    // o soco e a rajada do Boo começam por uma carga curta e entram.
    const cargaCurta = !p.charge || p.charge.booKi || p.charge.booSoco;
    if (p.autoHunt && p.moving && cargaCurta && this.emPoseDeDisparo(p)) { p.x = inicioDoPasso.x; p.y = inicioDoPasso.y; p.moving = false; }
  }
  alvoValidoFeixe(p, alvo) {
    return alvo?.hp > 0 && this.mesmoLugar(p, alvo) && this.podeEnfrentarMob(p, alvo) && !naZonaSegura(alvo);
  }
  atualizarCargaFeixe(p) {
    const carga = p.charge;
    if (carga.galick) return this.atualizarCargaGalick(p);
    const alcance = estagioKame(carga.nivel).alcance + KAME.mao;
    let alvo = this.alvoPorId(carga.targetId);
    if (carga.automated && !this.alvoValidoFeixe(p, alvo)) {
      alvo = this.alvoMaisProximo(p, alcance);
      if (alvo) carga.targetId = p.targetId = alvo.id;
    }
    if (naZonaSegura(p) || !this.alvoValidoFeixe(p, alvo)) {
      p.charge = null;
      return;
    }
    p.facing = carga.direction = norm(alvo.x - p.x, alvo.y - p.y);
    if (this.time < carga.until) return;
    p.charge = null;
    if (carga.automated && this.distanciaAoCorpo(p, alvo) > alcance) return;
    this.kamehamehas.push({ id: this.uid('k'), owner: p.id, planet: p.planet, area: p.area, ...origemKame(p, carga.direction, alvo),
      targetId: alvo.id, direction: carga.direction, nivel: carga.nivel, cor: carga.cor,
      started: this.time - KAME.primeiroFeixe * KAME.quadro, galick: false, distancia: null,
      damage: p.stats.attack * (carga.superKame ? SUPER_KAME.dano : multiplicadorDaForma(p.forma, 'kame')) * fatorMagiasDaForma(this.perfilClasses, p) * fatorTreinamento(p, carga.superKame ? 'superKamehameha' : 'kame', 'dano'),
      automated: carga.automated, ...(carga.automated ? { emissor: { x: p.x, y: p.y } } : {}), atingidos: new Set() });
  }
  atualizarCargaGalick(p) {
    const carga = p.charge, alvo = this.alvoPorId(carga.targetId);
    if (naZonaSegura(p) || !this.alvoValidoFeixe(p, alvo)) { p.charge = null; return; }
    const foraDoAlcance = this.distanciaAoCorpo(p, alvo) > carga.alcance + GALICK.mao;
    if (foraDoAlcance && (!carga.automated || this.time >= carga.until)) {
      p.charge = null;
      return;
    }
    p.facing = carga.direction = norm(alvo.x - p.x, alvo.y - p.y);
    if (this.time < carga.until || foraDoAlcance) return;
    this.kamehamehas.push({ id: this.uid('k'), owner: p.id, planet: p.planet, area: p.area,
      galick: true, versao: carga.versao, alcance: carga.alcance, targetId: alvo.id, castStarted: carga.started, started: this.time,
      direction: carga.direction, distancia: 0, damage: p.stats.attack * GALICK.dano * fatorTreinamento(p, 'galick', 'dano'),
      ...(carga.automated ? { emissor: { x: p.x, y: p.y } } : {}) });
    p.charge = null;
  }
  atualizarGalick(k, p) {
    if (!p?.connected || p.hp <= 0 || !this.mesmoLugar(p, k)) return false;
    if (k.impacto) return this.time - k.impacto.started < GALICK.impactoQuadros * GALICK.impactoQuadro;
    if (naZonaSegura(p) || this.time - k.started >= GALICK.duracao) return false;
    const alvo = this.alvoPorId(k.targetId);
    if (!this.alvoValidoFeixe(p, alvo)) return false;
    const emissor = k.emissor ?? p;
    const contato = this.distanciaAoCorpo(emissor, alvo);
    if (contato > k.alcance + GALICK.mao) return false;
    k.direction = norm(alvo.x - emissor.x, alvo.y - emissor.y);
    if (!k.emissor) p.facing = k.direction;
    Object.assign(k, origemGalick(emissor, k.direction, contato));
    const distancia = Math.max(0, contato - GALICK.mao);
    k.pesAlvoPrevisto = { x: alvo.x, y: alvo.y };
    k.distanciaContato = distancia;
    k.tempoVoo = Math.max(GALICK.vooMinimo, distancia / GALICK.velocidade);
    const progresso = Math.min(1, (this.time - k.started) / k.tempoVoo);
    k.distancia = distancia * progresso;
    if (progresso < 1) return true;
    if (!this.hit(p, alvo, k.damage)) return false;
    k.impacto = { x: k.x + k.direction.x * distancia, y: k.y + k.direction.y * distancia, pesAlvo: k.pesAlvoPrevisto, started: this.time };
    return true;
  }
  alvoValidoBigBangAttack(ref, alvo) {
    return alvo?.hp > 0 && this.mesmoLugar(ref, alvo) && !naZonaSegura(alvo);
  }
  origemBigBangAttack(p, alvo) {
    const direcao = norm(alvo.x - p.x, alvo.y - p.y);
    const direction = direcao.x || direcao.y ? direcao : p.facing;
    return { direction, ...maoBigBang(p, direction) };
  }
  iniciarBigBangAttack(p, automated) {
    const falha = motivo => automated ? { ok: false } : this.reject(p, motivo);
    if (p.vocacao !== 'vegeta') return falha('O Big Bang Attack é exclusivo do Vegeta.');
    if (p.level < BIG_BANG_ATTACK.nivel) return falha('Big Bang Attack libera no nível ' + BIG_BANG_ATTACK.nivel + '.');
    if (!formaBigBangAttack(p.forma)) return falha('Big Bang Attack requer Super Saiyajin ou superior.');
    if (p.charge || p.finalFlashAtivo || this.time < p.bigBangAttackReady || p.ki < custoTreinado(p, 'bigBangAttack', BIG_BANG_ATTACK.custo))
      return falha('Big Bang Attack em recarga, outra conjuração ativa ou Ki insuficiente.');
    const alvo = this.alvoPorId(p.targetId);
    if (!this.alvoValidoBigBangAttack(p, alvo)) return falha('Selecione um mob vivo para o Big Bang Attack.');
    const origem = this.origemBigBangAttack(p, alvo);
    if (distance(origem, alvo) - this.raioMob(alvo) > BIG_BANG_ATTACK.alcance)
      return falha('Alvo fora do alcance do Big Bang Attack.');
    p.facing = origem.direction;
    p.ki -= custoTreinado(p, 'bigBangAttack', BIG_BANG_ATTACK.custo);
    p.bigBangAttackReady = this.time + this.recarga(p, BIG_BANG_ATTACK.recarga, 'bigBangAttack');
    p.charge = { bigBangAttack: true, targetId: alvo.id, direction: p.facing, started: this.time,
      until: this.time + BIG_BANG_ATTACK.carga, automated };
    return { ok: true };
  }
  // ---- Purificador de Almas (Gogeta) ----
  iniciarPurificador(p, automated) {
    const falha = motivo => automated ? { ok: false } : this.reject(p, motivo);
    if (!usaPurificador(p)) return falha('O Purificador de Almas só sai na forma Gogeta.');
    if (p.charge || p.finalFlashAtivo || this.time < (p.purificadorReady || 0) || p.ki < custoTreinado(p, 'purificador', PURIFICADOR.custo))
      return falha('Purificador de Almas em recarga, outra conjuração ativa ou Ki insuficiente.');
    const alvo = this.alvoPorId(p.targetId) || (automated ? this.alvoMaisProximo(p, PURIFICADOR.alcance) : null);
    if (!this.alvoValidoFeixe(p, alvo)) return falha('Selecione um mob vivo para o Purificador de Almas.');
    if (this.distanciaAoCorpo(p, alvo) > PURIFICADOR.alcance) return falha('Alvo fora do alcance do Purificador de Almas.');
    p.targetId = alvo.id;
    p.facing = norm(alvo.x - p.x, alvo.y - p.y);
    p.ki -= custoTreinado(p, 'purificador', PURIFICADOR.custo);
    p.purificadorReady = this.time + this.recarga(p, PURIFICADOR.recarga, 'purificador');
    p.charge = { purificador: true, targetId: alvo.id, direction: p.facing, started: this.time, until: this.time + PURIFICADOR.carga, automated };
    return { ok: true };
  }
  atualizarCargaPurificador(p) {
    const carga = p.charge, alvo = this.alvoPorId(carga.targetId);
    if (!usaPurificador(p) || naZonaSegura(p) || !this.alvoValidoFeixe(p, alvo)) { p.charge = null; return; }
    p.facing = carga.direction = norm(alvo.x - p.x, alvo.y - p.y);
    if (this.time + 1e-9 < carga.until) return;
    const d = carga.direction;
    p.purificadorLancado = { started: this.time, direction: d };
    this.projectiles.push({ id: this.uid('s'), kind: 'purificador', ownerType: 'player', owner: p.id,
      planet: p.planet, area: p.area, targetId: alvo.id, x: p.x + d.x * PURIFICADOR.mao, y: p.y + d.y * PURIFICADOR.mao,
      altura: PURIFICADOR.alturaMao, dx: d.x, dy: d.y, started: this.time, speed: PURIFICADOR.velocidade,
      restante: PURIFICADOR.alcance * 1.5, damage: p.stats.attack * PURIFICADOR.dano * fatorTreinamento(p, 'purificador', 'dano'), ttl: 1 });
    p.charge = null;
  }
  atualizarPurificador(s, dt) {
    const p = this.players.get(s.owner);
    if (!p?.connected || p.hp <= 0 || !this.mesmoLugar(p, s)) { s.ttl = 0; return; }
    if (s.impactoEm !== undefined) { if (this.time - s.impactoEm >= PURIFICADOR.impacto) s.ttl = 0; return; }
    const alvo = this.alvoPorId(s.targetId);
    if (!alvo || alvo.hp <= 0 || !this.mesmoLugar(s, alvo)) { s.ttl = 0; return; }
    // Persegue o alvo (golpe TARGET): sempre acerta se o alvo continuar vivo na área.
    const dist = Math.hypot(alvo.x - s.x, alvo.y - s.y), d = norm(alvo.x - s.x, alvo.y - s.y);
    s.dx = d.x; s.dy = d.y;
    const contato = Math.max(0, dist - this.raioMob(alvo));
    const passo = s.started === this.time ? 0 : Math.min(contato, s.speed * dt);
    s.x += d.x * passo; s.y += d.y * passo; s.restante -= passo;
    s.altura = Math.max(0, s.altura - PURIFICADOR.alturaMao * passo / Math.max(1, contato + passo) * .5);
    if (contato - passo <= 1e-6 || s.restante <= 0) {
      this.hit(p, alvo, s.damage);
      s.impactoEm = this.time; s.pesAlvo = { x: alvo.x, y: alvo.y }; s.alvoId = alvo.id;
      s.alvoTipo = alvo.type; s.alvoForma = alvo.forma;   // o cliente centraliza o efeito no corpo do mob
    }
  }
  // ---- Big Bang Kamehameha (Vegetto): mesmo fluxo da técnica do Gogeta ----
  iniciarBigBangKame(p, automated) {
    const falha = motivo => automated ? { ok: false } : this.reject(p, motivo);
    if (!usaBigBangKame(p)) return falha('O Big Bang Kamehameha só sai na forma Vegetto.');
    if (p.charge || p.finalFlashAtivo || this.time < (p.bigBangKameReady || 0) || p.ki < custoTreinado(p, 'bigBangKame', BIG_BANG_KAME.custo))
      return falha('Big Bang Kamehameha em recarga, outra conjuração ativa ou Ki insuficiente.');
    const alvo = this.alvoPorId(p.targetId) || (automated ? this.alvoMaisProximo(p, BIG_BANG_KAME.alcance) : null);
    if (!this.alvoValidoFeixe(p, alvo)) return falha('Selecione um mob vivo para o Big Bang Kamehameha.');
    if (this.distanciaAoCorpo(p, alvo) > BIG_BANG_KAME.alcance) return falha('Alvo fora do alcance do Big Bang Kamehameha.');
    p.targetId = alvo.id;
    p.facing = norm(alvo.x - p.x, alvo.y - p.y);
    p.ki -= custoTreinado(p, 'bigBangKame', BIG_BANG_KAME.custo);
    p.bigBangKameReady = this.time + this.recarga(p, BIG_BANG_KAME.recarga, 'bigBangKame');
    p.charge = { bigBangKame: true, targetId: alvo.id, direction: p.facing, started: this.time, until: this.time + BIG_BANG_KAME.carga, automated };
    return { ok: true };
  }
  atualizarCargaBigBangKame(p) {
    const carga = p.charge, alvo = this.alvoPorId(carga.targetId);
    if (!usaBigBangKame(p) || naZonaSegura(p) || !this.alvoValidoFeixe(p, alvo)) { p.charge = null; return; }
    p.facing = carga.direction = norm(alvo.x - p.x, alvo.y - p.y);
    if (this.time + 1e-9 < carga.until) return;
    const d = carga.direction;
    p.bigBangKameLancado = { started: this.time, direction: d };
    this.projectiles.push({ id: this.uid('s'), kind: 'bigBangKame', ownerType: 'player', owner: p.id,
      planet: p.planet, area: p.area, targetId: alvo.id, x: p.x + d.x * BIG_BANG_KAME.mao, y: p.y + d.y * BIG_BANG_KAME.mao,
      altura: BIG_BANG_KAME.alturaMao, dx: d.x, dy: d.y, started: this.time, speed: BIG_BANG_KAME.velocidade,
      restante: BIG_BANG_KAME.alcance * 1.5, damage: p.stats.attack * BIG_BANG_KAME.dano * fatorTreinamento(p, 'bigBangKame', 'dano'), ttl: 1 });
    p.charge = null;
  }
  atualizarBigBangKame(s, dt) {
    const p = this.players.get(s.owner);
    if (!p?.connected || p.hp <= 0 || !this.mesmoLugar(p, s)) { s.ttl = 0; return; }
    if (s.impactoEm !== undefined) { if (this.time - s.impactoEm >= BIG_BANG_KAME.impacto) s.ttl = 0; return; }
    const alvo = this.alvoPorId(s.targetId);
    if (!alvo || alvo.hp <= 0 || !this.mesmoLugar(s, alvo)) { s.ttl = 0; return; }
    // Persegue o alvo (golpe TARGET): sempre acerta se o alvo continuar vivo na área.
    const dist = Math.hypot(alvo.x - s.x, alvo.y - s.y), d = norm(alvo.x - s.x, alvo.y - s.y);
    s.dx = d.x; s.dy = d.y;
    const contato = Math.max(0, dist - this.raioMob(alvo));
    const passo = s.started === this.time ? 0 : Math.min(contato, s.speed * dt);
    s.x += d.x * passo; s.y += d.y * passo; s.restante -= passo;
    s.altura = Math.max(0, s.altura - BIG_BANG_KAME.alturaMao * passo / Math.max(1, contato + passo) * .5);
    if (contato - passo <= 1e-6 || s.restante <= 0) {
      this.hit(p, alvo, s.damage);
      s.impactoEm = this.time; s.pesAlvo = { x: alvo.x, y: alvo.y }; s.alvoId = alvo.id;
      s.alvoTipo = alvo.type; s.alvoForma = alvo.forma;   // o cliente centraliza o efeito no corpo do mob
    }
  }
  atualizarCargaBigBangAttack(p) {
    const carga = p.charge, alvo = this.alvoPorId(carga.targetId);
    if (!formaBigBangAttack(p.forma) || naZonaSegura(p) || !this.alvoValidoBigBangAttack(p, alvo)) {
      p.charge = null;
      return;
    }
    const { direction, ...origem } = this.origemBigBangAttack(p, alvo);
    if (distance(origem, alvo) - this.raioMob(alvo) > BIG_BANG_ATTACK.alcance) {
      p.charge = null;
      return;
    }
    p.facing = carga.direction = direction;
    if (this.time + 1e-9 < carga.until) return;
    p.bigBangLancado = { started: this.time, direction, automated: carga.automated };
    this.projectiles.push({ id: this.uid('s'), kind: 'bigBangAttack', ownerType: 'player', owner: p.id,
      planet: p.planet, area: p.area, targetId: alvo.id, ...origem, dx: direction.x, dy: direction.y, direcaoLancamento: direction,
      started: this.time, speed: BIG_BANG_ATTACK.velocidade, restante: BIG_BANG_ATTACK.alcance,
      damage: p.stats.attack * BIG_BANG_ATTACK.dano * fatorTreinamento(p, 'bigBangAttack', 'dano'), ttl: 1 });
    p.charge = null;
  }
  atualizarBigBangAttack(s, dt) {
    const p = this.players.get(s.owner);
    if (!p?.connected || p.hp <= 0 || !this.mesmoLugar(p, s) || naZonaSegura(p)) {
      s.ttl = 0;
      return;
    }
    if (s.impactoEm !== undefined) {
      if (this.time - s.impactoEm >= BIG_BANG_ATTACK.impacto) s.ttl = 0;
      return;
    }
    const alvo = this.alvoPorId(s.targetId);
    if (!formaBigBangAttack(p.forma) || !this.alvoValidoBigBangAttack(s, alvo)) {
      s.ttl = 0;
      return;
    }
    const direcao = norm(alvo.x - s.x, alvo.y - s.y);
    s.dx = direcao.x; s.dy = direcao.y;
    const contato = contatoFinalFlash(s, direcao, alvo, this.raioMob(alvo));
    s.pesAlvo = { x: alvo.x, y: alvo.y };
    const passo = Math.min(contato, s.restante, s.started === this.time ? 0 : s.speed * dt);
    s.x += s.dx * passo; s.y += s.dy * passo;
    s.restante -= passo;
    if (contato <= passo) {
      if (this.hit(p, alvo, s.damage)) {
        s.impactoEm = this.time;
      } else s.ttl = 0;
    } else if (s.restante <= 1e-9) s.ttl = 0;
    // Limite da previsão visual entre snapshots. O cliente só renderiza esse percurso.
    s.distanciaAteContato = Math.max(0, contato - passo);
    s.avancoVisual = Math.min(s.restante, s.distanciaAteContato);
  }
  alvoValidoFinalFlash(p, alvo) {
    return alvo?.hp > 0 && this.mesmoLugar(p, alvo) && !naZonaSegura(alvo)
      && distance(p, alvo) - this.raioMob(alvo) <= FINAL_FLASH.alcance + FINAL_FLASH.mao;
  }
  iniciarFinalFlash(p, automated) {
    const falha = motivo => automated ? { ok: false } : this.reject(p, motivo);
    if (p.vocacao !== 'vegeta') return falha('O Final Flash é exclusivo do Vegeta.');
    if (p.level < FINAL_FLASH.nivel) return falha('Final Flash libera no nível ' + FINAL_FLASH.nivel + '.');
    if (!formaFinalFlash(p.forma)) return falha('Final Flash requer Super Saiyajin ou superior.');
    if (p.charge || p.finalFlashAtivo || this.time < p.finalFlashReady || p.ki < custoTreinado(p, 'finalFlash', FINAL_FLASH.custo))
      return falha('Final Flash em recarga, outra conjuração ativa ou Ki insuficiente.');
    const alvo = this.alvoPorId(p.targetId);
    if (!this.alvoValidoFinalFlash(p, alvo)) return falha('Selecione um mob vivo dentro do alcance do Final Flash.');
    p.facing = this.direcaoFinalFlash(p, alvo);
    p.moving = false;
    p.ki -= custoTreinado(p, 'finalFlash', FINAL_FLASH.custo);
    p.finalFlashReady = this.time + this.recarga(p, FINAL_FLASH.recarga, 'finalFlash');
    p.charge = { finalFlash: true, targetId: alvo.id, direction: p.facing,
      started: this.time, until: this.time + FINAL_FLASH.carga, automated };
    return { ok: true };
  }
  direcaoFinalFlash(p, alvo) {
    return p.x === alvo.x && p.y === alvo.y ? p.facing : norm(alvo.x - p.x, alvo.y - p.y);
  }
  atualizarCargaFinalFlash(p) {
    const carga = p.charge, alvo = this.alvoPorId(carga.targetId);
    if (naZonaSegura(p) || !formaFinalFlash(p.forma) || !this.alvoValidoFinalFlash(p, alvo)) {
      p.charge = null;
      return;
    }
    p.facing = carga.direction = this.direcaoFinalFlash(p, alvo);
    if (this.time < carga.until) return;
    const ateContato = Math.max(0, distance(p, alvo) - this.raioMob(alvo));
    const origem = origemFinalFlash(p, carga.direction, ateContato);
    const efeito = { id: this.uid('k'), owner: p.id, planet: p.planet, area: p.area, ...origem,
      finalFlash: true, targetId: alvo.id, direction: carga.direction, started: this.time,
      emissor: { x: p.x, y: p.y }, automated: carga.automated,
      distanciaPrevista: FINAL_FLASH.alcance, damage: p.stats.attack * FINAL_FLASH.dano * fatorTreinamento(p, 'finalFlash', 'dano') };
    this.kamehamehas.push(efeito);
    p.finalFlashAtivo = efeito;
    p.charge = null;
  }
  atualizarFinalFlash(efeito, p) {
    if (!p?.connected || p.hp <= 0 || !this.mesmoLugar(p, efeito) || naZonaSegura(p)) return false;
    if (efeito.impacto) return this.time - efeito.impacto.started < FINAL_FLASH.impactoQuadros * FINAL_FLASH.impactoQuadro;
    const alvo = this.alvoPorId(efeito.targetId);
    if (!formaFinalFlash(p.forma) || !this.alvoValidoFeixe(p, alvo)) return false;
    const raio = this.raioMob(alvo);
    if (distance(efeito.emissor, alvo) - raio > FINAL_FLASH.alcance + FINAL_FLASH.mao) return false;
    const ateContato = Math.max(0, distance(efeito.emissor, alvo) - raio);
    efeito.direction = this.direcaoFinalFlash({ ...efeito.emissor, facing: efeito.direction }, alvo);
    if (!efeito.automated) p.facing = efeito.direction;
    Object.assign(efeito, origemFinalFlash(efeito.emissor, efeito.direction, ateContato));
    const distancia = contatoFinalFlash(efeito, efeito.direction, alvo, raio);
    const alcanceAtual = Math.max(0, this.time - efeito.started) * FINAL_FLASH.velocidade;
    efeito.distanciaPrevista = distancia;
    efeito.pesAlvoPrevisto = { x: alvo.x, y: alvo.y };
    if (alcanceAtual < distancia) return true;
    if (!this.hit(p, alvo, efeito.damage)) return false;
    efeito.impacto = {
      x: efeito.x + efeito.direction.x * distancia, y: efeito.y + efeito.direction.y * distancia,
      pesAlvo: efeito.pesAlvoPrevisto, distancia, started: this.time
    };
    return true;
  }
  contatoGranadaPiccolo(origem, direcao, alcance, alvos=this.alvosDeTecnica(origem)) {
    let distancia=alcance, alvo=null;
    for (const mob of alvos) {
      if (!this.alvoValidoFeixe(origem,mob)) continue;
      const contato=entradaDoFeixe(origem,direcao,mob,this.raioMob(mob));
      if (contato<=distancia && (contato<distancia || !alvo)) { distancia=contato; alvo=mob; }
    }
    const obstaculo=this.obstaculoNoTrajeto(origem,direcao,distancia);
    return obstaculo===null ? {distancia,alvo,bloqueado:false} : {distancia:obstaculo,alvo:null,bloqueado:true};
  }
  miraLightGrenade(p, alcance, alvo) {
    if (!this.alvoValidoFeixe(p,alvo)) return null;
    const distancia=Math.max(0,distance(p,alvo)-this.raioMob(alvo));
    if (distancia>alcance) return null;
    const direcao=distance(p,alvo)>0 ? this.aimDirection(p,alvo) : p.facing;
    return this.obstaculoNoTrajeto(p,direcao,distancia)===null ? direcao : null;
  }
  iniciarGranadaPiccolo(p, t, automated) {
    const falha=motivo=>automated?{ok:false}:this.reject(p,motivo);
    if (p.vocacao!=='piccolo' || !formaValidaPiccolo(p.forma) || p.level<t.nivel)
      return falha(t.nome+' libera no nível '+t.nivel+' do Piccolo.');
    const custo=custoTreinado(p,t.id,t.custo);
    if (p.charge || this.time<(p[t.id+'Ready'] ?? 0) || p.ki<custo)
      return falha(t.nome+' em recarga, outra conjuração ativa ou Ki insuficiente.');
    if (this.protegido(p)) return falha('Saia da safe zone para atacar.');
    const alvo=this.alvoPorId(p.targetId);
    const radial=t===HELLZONE;
    const direction=radial ? p.facing : this.miraLightGrenade(p,t.alcance,alvo);
    if (!direction || (radial && automated && !DIRECOES_HELLZONE.some(d=>this.contatoGranadaPiccolo(p,d,t.alcance).alvo)))
      return falha('Nenhum inimigo ao alcance de '+t.nome+'.');
    p.ki-=custo;
    p[t.id+'Ready']=this.time+this.recarga(p,t.recarga,t.id);
    p.moving=false;
    p.facing=direction;
    p.charge={granadaPiccolo:t.id, id:this.uid('piccolo'), direction, targetId:radial ? null : alvo.id,
      started:this.time, until:this.time+t.carga, automated};
    return {ok:true};
  }
  atualizarCargaGranadaPiccolo(p) {
    const carga=p.charge, t=GRANADAS_PICCOLO[carga.granadaPiccolo];
    const radial=t===HELLZONE;
    const direcao=radial ? carga.direction : this.miraLightGrenade(p,t.alcance,this.alvoPorId(carga.targetId));
    if (this.protegido(p) || !formaValidaPiccolo(p.forma) || !direcao) { p.charge=null; return; }
    p.facing=carga.direction=direcao;
    if (this.time+1e-9<carga.until) return;

    const atingidos=new Set();
    const direcoes=radial ? DIRECOES_HELLZONE : [direcao];
    for (const d of direcoes) {
      const s={id:this.uid('s'),kind:'granadaPiccolo',tecnica:t.id,castId:carga.id,owner:p.id,ownerId:p.id,ownerType:'player',
        planet:p.planet,area:p.area,x:p.x,y:p.y,emissor:{x:p.x,y:p.y,forma:p.forma},montaria:p.montaria,
        targetId:carga.targetId,direcaoLancamento:d,
        dx:d.x,dy:d.y,started:this.time,restante:t.alcance,speed:t.velocidade,damage:p.stats.attack*t.dano*danoDaFormaPiccolo(p.forma)*fatorTreinamento(p,t.id,'dano'),ttl:1};
      Object.defineProperty(s,'atingidos',{value:atingidos});
      this.projectiles.push(s);
    }
    p.granadaPiccoloLancada={...carga,liberadaEm:this.time};
    p.charge=null;
  }
  atualizarGranadaPiccolo(s, dt) {
    const p=this.players.get(s.owner);
    if (!s.ttl || !p?.connected || p.hp<=0 || this.protegido(p) || !this.mesmoLugar(p,s)) { s.ttl=0; return; }
    const t=GRANADAS_PICCOLO[s.tecnica];
    let direcao={x:s.dx,y:s.dy}, alvos;
    if (t===LIGHT_GRENADE) {
      const marcado=this.alvoPorId(s.targetId);
      if (!this.alvoValidoFeixe(s,marcado)) { s.ttl=0; return; }
      alvos=[marcado];
      if (distance(s,marcado)>0) direcao=this.aimDirection(s,marcado);
      s.dx=direcao.x; s.dy=direcao.y;
    }
    const alcance=Math.min(s.restante,s.started===this.time ? 0 : s.speed*dt);
    const {distancia,alvo,bloqueado}=this.contatoGranadaPiccolo(s,direcao,alcance,alvos);
    s.x+=s.dx*distancia; s.y+=s.dy*distancia; s.restante-=distancia;
    if (!alvo && !bloqueado && s.restante>1e-8) return;
    s.ttl=0;
    if (!alvo) return;

    const acertar=mob=>{
      if (s.atingidos.has(mob.id)) return;
      s.atingidos.add(mob.id);
      this.hit(p,mob,s.damage);
    };
    const ordemY=alvo.y;
    acertar(alvo);
    if (t.raio) for (const mob of this.alvosDeTecnica(p)) {
      if (mob===alvo || !this.alvoValidoFeixe(s,mob) || distance(s,mob)>t.raio) continue;
      const d=distance(s,mob);
      if (this.obstaculoNoTrajeto(s,norm(mob.x-s.x,mob.y-s.y),d)===null) acertar(mob);
    }
    this.emit('granadaPiccoloImpacto',{tecnica:t.id,castId:s.castId,projetil:s.id,playerId:p.id,
      x:s.x,y:s.y,ordemY,planet:s.planet,area:s.area});
  }
  contatoMysticAttack(p, alvo, direcao) {
    if (!this.alvoValidoFeixe(p, alvo)) return null;
    const distancia = entradaDoFeixe(p, direcao, alvo, this.raioMob(alvo));
    if (distancia > MYSTIC_ATTACK.alcance || this.obstaculoNoTrajeto(p,direcao,distancia) !== null) return null;
    return { x:p.x+direcao.x*distancia, y:p.y+direcao.y*distancia };
  }
  iniciarMysticAttack(p, automated) {
    const t=MYSTIC_ATTACK, falha=mensagem=>automated?{ok:false}:this.reject(p,mensagem);
    if (p.vocacao !== 'piccolo' || !formaValidaPiccolo(p.forma)) return falha('Mystic Attack é exclusivo do Piccolo.');
    if (p.level < t.nivel) return falha('Mystic Attack libera no nível '+t.nivel+'.');
    if (p.charge || (p.mysticAttackReady ?? 0)>this.time || p.ki<custoTreinado(p,t.id,MYSTIC_ATTACK.custo)) return falha('Mystic Attack em recarga ou Ki insuficiente.');
    if (naZonaSegura(p)) return falha('Saia da safe zone para atacar.');
    const alvo=this.targetOf(p) || this.nearestMob(p,t.alcance+48);
    if (!this.alvoValidoFeixe(p,alvo)) return falha('Selecione um inimigo ao alcance de Mystic Attack.');
    const direction=distance(p,alvo)?this.aimDirection(p,alvo):p.facing;
    const fim=this.contatoMysticAttack(p,alvo,direction);
    if (!fim) return falha('O alvo está fora de alcance ou encoberto.');
    p.ki-=custoTreinado(p,t.id,MYSTIC_ATTACK.custo);
    p.mysticAttackReady=this.time+this.recarga(p,t.recarga,t.id);
    p.moving=false;
    p.facing=direction;
    p.charge={mysticAttack:true,id:this.uid('mystic'),targetId:alvo.id,started:this.time,until:this.time+t.duracao,direction,fim,automated};
    return {ok:true};
  }
  mobPresoPorMystic(mob, emRetracao = false) {
    if (!mob.mysticDono) return false;
    const p=this.players.get(mob.mysticDono), carga=p?.charge;
    return Boolean(p?.connected && p.hp>0 && carga?.mysticAttack && carga.puxando && carga.targetId===mob.id &&
      this.time<carga.until && this.mesmoLugar(p,mob) &&
      (!emRetracao || (this.time-carga.started>=MYSTIC_ATTACK.retracao && !carga.retracaoCompleta)));
  }
  atualizarMysticAttack(p) {
    const carga=p.charge, t=MYSTIC_ATTACK, idade=this.time-carga.started;
    const alvo=this.alvoPorId(carga.targetId);
    const expirou=this.time>=carga.until;
    if ((expirou && (!carga.puxando || carga.retracaoCompleta)) || !formaValidaPiccolo(p.forma) || naZonaSegura(p)) {
      p.charge=null;
      return;
    }
    if (!carga.liberada) {
      const direction=alvo && distance(p,alvo)?this.aimDirection(p,alvo):carga.direction;
      const fim=this.contatoMysticAttack(p,alvo,direction);
      if (!fim) { p.charge=null; return; }
      carga.fim=fim;
      p.facing=carga.direction=direction;
      if (idade+1e-8<t.contato) return;
      if (!this.hit(p,alvo,p.stats.attack*t.dano*danoDaFormaPiccolo(p.forma)*fatorTreinamento(p,t.id,'dano'))) { p.charge=null; return; }
      carga.liberada=true;
      if (alvo.hp>0 && !this.players.has(alvo.id) && !alvo.raro && !CHEFES.has(alvo.type) && !this.mobPresoPorMystic(alvo)) {
        carga.puxando=true;
        carga.posicaoOriginal={x:alvo.x,y:alvo.y};
        alvo.mysticDono=p.id;
        alvo.strike=null;
        alvo.telegraph=null;
      }
    }
    if (!carga.puxando) return;
    if (!this.alvoValidoFeixe(p,alvo) || alvo.mysticDono!==p.id) {
      carga.puxando=false;
      if (expirou) p.charge=null;
      return;
    }
    if (idade<t.retracao || carga.retracaoCompleta) return;
    const origem=carga.posicaoOriginal, d=carga.direction;
    const limite=Math.max(t.alcanceMinPuxao,this.raioMob(alvo)+24);
    const progresso=clamp((idade-t.retracao)/(t.dissipacao-t.retracao),0,1);
    const recuo=Math.max(0,distance(p,origem)-limite)*progresso;
    // Só o alvo puxado atravessa outros mobs. Terreno e zona segura continuam bloqueando.
    this.moverMob(alvo,origem.x-d.x*recuo-alvo.x,origem.y-d.y*recuo-alvo.y,false,true);
    carga.retracaoCompleta=progresso===1;
    if (expirou) p.charge=null;
    const fim=this.contatoMysticAttack(p,alvo,distance(p,alvo)?this.aimDirection(p,alvo):carga.direction);
    if (fim) carga.fim=fim;
  }
  iniciarMakankosappo(p, automated) {
    const falha = mensagem => automated ? { ok:false } : this.reject(p, mensagem);
    if (p.vocacao !== 'piccolo' || !formaValidaPiccolo(p.forma)) return falha('Makankosappo é exclusivo do Piccolo.');
    const estagio = estagioMakankosappo(p.level);
    if (!estagio) return falha('Makankosappo libera no nível ' + MAKANKOSAPPO.nivel + '.');
    if (p.charge || this.time < (p.makankosappoReady ?? 0) || p.ki < custoTreinado(p, 'makankosappo', MAKANKOSAPPO.custo)) return falha('Makankosappo indisponível agora.');
    if (naZonaSegura(p)) return falha('Saia da safe zone para atacar.');
    const alvo = this.targetOf(p) || this.nearestMob(p, estagio.alcance + 48);
    if (!this.alvoValidoFeixe(p, alvo) || this.distanciaAoCorpo(p, alvo) > estagio.alcance) return falha('Selecione um inimigo ao alcance do Makankosappo.');
    const direction = distance(p, alvo) ? this.aimDirection(p, alvo) : p.facing;
    if (automated && this.obstaculoNoTrajeto(p, direction, this.distanciaAoCorpo(p, alvo)) !== null) return { ok:false };
    p.ki -= custoTreinado(p, 'makankosappo', MAKANKOSAPPO.custo);
    p.makankosappoReady = this.time + this.recarga(p, MAKANKOSAPPO.recarga, 'makankosappo');
    p.moving = false;
    p.facing = direction;
    p.charge = { makankosappo:true, versao:estagio.versao, targetId:alvo.id, direction, started:this.time, until:this.time+MAKANKOSAPPO.carga, automated };
    return { ok:true };
  }
  atualizarCargaMakankosappo(p) {
    const carga = p.charge;
    const alvo = this.alvoPorId(carga.targetId);
    const estagio = ESTAGIOS_MAKANKOSAPPO[carga.versao-1];
    if (!estagio || !formaValidaPiccolo(p.forma) || naZonaSegura(p) || !this.alvoValidoFeixe(p, alvo) ||
        this.distanciaAoCorpo(p, alvo) > estagio.alcance) {
      p.charge = null;
      return;
    }
    if (distance(p, alvo)) p.facing = carga.direction = this.aimDirection(p, alvo);
    if (this.time + 1e-9 < carga.until) return;
    p.charge = null;
    const feixe={ makankosappo:true, id:this.uid('mak'), owner:p.id, planet:p.planet, area:p.area,
      x:p.x, y:p.y, emissor:{ x:p.x, y:p.y, forma:p.forma }, direction:carga.direction, targetId:alvo.id, versao:estagio.versao,
      alcance:estagio.alcance, automated:carga.automated, started:this.time, damage:p.stats.attack*estagio.dano*danoDaFormaPiccolo(p.forma)*fatorTreinamento(p,MAKANKOSAPPO.id,'dano') };
    p.makankosappoAtivo=feixe;
    this.kamehamehas.push(feixe);
  }
  obstaculoNoTrajeto(origem, direcao, alcance) {
    const passos = Math.ceil(alcance / 6);
    for (let passo = 1; passo <= passos; passo++) {
      const distancia = passo * alcance / passos;
      const x = origem.x + direcao.x * distancia, y = origem.y + direcao.y * distancia;
      if (!pesLivres(origem.planet, x, y, 1, origem.area) || naZonaSegura({ planet:origem.planet, area:origem.area, x, y }))
        return Math.max(0, distancia - alcance / passos);
    }
    return null;
  }
  atualizarMakankosappo(feixe, p) {
    if (feixe.impacto) return this.time - feixe.impacto.started < MAKANKOSAPPO.impactoQuadros * MAKANKOSAPPO.impactoQuadro;
    if (feixe.bloqueadoEm != null) return this.time - feixe.bloqueadoEm < MAKANKOSAPPO.dissipacao;
    if (!p?.connected || p.hp <= 0 || !formaValidaPiccolo(p.forma) || !this.mesmoLugar(p, feixe) || naZonaSegura(p)) return false;
    const marcado = this.alvoPorId(feixe.targetId);
    if (!this.alvoValidoFeixe(p, marcado) || distance(feixe, marcado) - this.raioMob(marcado) > feixe.alcance) return false;
    if (distance(feixe, marcado)) feixe.direction = this.aimDirection(feixe, marcado);
    const direcao = feixe.direction;
    let distancia = feixe.alcance, primeiro = null;
    for (const mob of this.alvosDeTecnica(p)) {
      if (!this.alvoValidoFeixe(p, mob)) continue;
      const d = entradaDoFeixe(feixe, direcao, mob, this.raioMob(mob));
      if (d <= distancia && (d < distancia || !primeiro)) { distancia = d; primeiro = mob; }
    }
    const obstaculo = this.obstaculoNoTrajeto(feixe, direcao, distancia);
    const contato = obstaculo ?? distancia;
    feixe.fim = { x:feixe.x+direcao.x*contato, y:feixe.y+direcao.y*contato, distancia:contato };
    if ((this.time-feixe.started)*MAKANKOSAPPO.velocidade+1e-8 < contato) return true;
    if (obstaculo !== null || !primeiro || !this.hit(p, primeiro, feixe.damage)) {
      feixe.bloqueadoEm = this.time;
    } else feixe.impacto = { ...feixe.fim, started:this.time, ordemY:primeiro.y };
    return true;
  }
  atualizarKamehamehas() {
    this.kamehamehas = this.kamehamehas.filter(k => {
      const p = this.players.get(k.owner);
      if (k.makankosappo) {
        const manter=this.atualizarMakankosappo(k,p);
        if (p?.makankosappoAtivo===k && (!manter || k.impacto || k.bloqueadoEm!=null)) p.makankosappoAtivo=null;
        return manter;
      }
      if (k.galick) return this.atualizarGalick(k, p);
      if (k.finalFlash) {
        const manter = this.atualizarFinalFlash(k, p);
        if (p?.finalFlashAtivo === k && (!manter || k.impacto && this.time - k.impacto.started >= FINAL_FLASH.sustentacao))
          p.finalFlashAtivo = null;
        return manter;
      }
      const g = geometriaKame(k.nivel, this.time - k.started);
      if (!p?.connected || p.hp <= 0 || !this.mesmoLugar(p, k) || naZonaSegura(p)) return false;
      if (k.impacto) return this.time - k.impacto.started < IMPACTO_KAME.quadros * IMPACTO_KAME.quadro;
      if (!g) return false;
      let principal = this.alvoPorId(k.targetId);
      if (!principal || principal.hp <= 0 || !this.mesmoLugar(k, principal) || naZonaSegura(principal)) {
        if (!k.automated) return false;
        principal = this.alvoMaisProximo({ ...p, ...k.emissor }, CONFIG.autoHuntRaio);
        if (!principal) return true;
        k.targetId = principal.id;
      }
      const emissor = k.emissor ?? p;
      k.direction = norm(principal.x - emissor.x, principal.y - emissor.y);
      if (!k.emissor) p.facing = k.direction;
      Object.assign(k, origemKame(emissor, k.direction, principal));
      if (atingidoPeloKame(principal, k, k.direction, g)) {
        const distancia = Math.min(g.alcance, distanciaContatoKame(principal, k, k.direction));
        k.impacto = { x: principal.x, y: principal.y, started: this.time, distancia,
          contatoX: k.x + k.direction.x * distancia, contatoY: k.y + k.direction.y * distancia };
        const secundarios = [...this.alvosDeTecnica(p)].filter(alvo => alvo !== principal && alvo.hp > 0 &&
          this.mesmoLugar(k, alvo) && !naZonaSegura(alvo) && atingidoPeloImpactoKame(alvo, k.impacto, k.direction));
        if (this.hit(p, principal, k.damage)) k.atingidos.add(principal.id);
        for (const alvo of secundarios) {
          if (this.hit(p, alvo, k.damage / secundarios.length)) k.atingidos.add(alvo.id);
        }
      }
      return true;
    });
  }
  // ---- Aggro ----
  // Cada mob guarda uma tabela de ameaça { idDoJogador: { valor, em } }: dano soma ameaça; o mob agressivo também
  // ganha um pouco de ameaça de quem entra no raio dele. O alvo é quem tem mais ameaça, com folga de 20% para não
  // trocar de alvo a toda hora. A ameaça some quando o jogador morre, desconecta, sai do lugar, fica protegido
  // (chegada/Vila) ou se afasta demais sem bater; e o mob larga tudo e volta quando passa do limite de perseguição.
  somarAmeaca(m, p, valor) {
    if (m.hp <= 0 || m.voltando) return;
    if (!m.ameaca) m.ameaca = new Map();
    const a = m.ameaca.get(p.id) || { valor: 0, em: this.time };
    a.valor += valor; a.em = this.time; m.ameaca.set(p.id, a);
  }
  alvoDoCombate(id) {
    const clone = this.combateBoo.clones.get(id);
    return this.players.get(id) || (this.combateBoo.cloneAtivo(clone) ? clone : null);
  }
  *alvosDosMobs() {
    yield* this.players.values();
    for (const c of this.combateBoo.clones.values()) if (this.combateBoo.cloneAtivo(c)) yield c;
  }
  alvoDoMob(m) {
    const valido = p => p && p.connected && p.hp > 0 && this.mesmoLugar(p, m) && this.podeEnfrentarMob(p, m) && !this.protegido(p);
    // Esquece quem não vale mais, ou quem está longe sem bater há 6 s.
    if (m.ameaca) for (const [id, a] of m.ameaca) {
      const p = this.alvoDoCombate(id);
      if (!valido(p) || (distance(p, m) > m.aggro * 2 && this.time - a.em > 6)) m.ameaca.delete(id);
    }
    // Agressivo: quem entra no raio ganha ameaça mínima (proximidade), para o mob notar e perseguir.
    if (m.agressivo) for (const p of this.alvosDosMobs()) {
      if (valido(p) && distance(p, m) < m.aggro && !m.ameaca?.has(p.id)) this.somarAmeaca(m, p, 1);
    }
    if (!m.ameaca?.size) return null;
    let melhor = null, maior = -1;
    for (const [id, a] of m.ameaca) if (a.valor > maior) { maior = a.valor; melhor = this.alvoDoCombate(id); }
    const atual = this.alvoDoCombate(m.alvoId), aAtual = m.ameaca.get(m.alvoId);
    if (atual && aAtual && melhor !== atual && maior < aAtual.valor * 1.2) melhor = atual;
    if (this.combateBoo.clones.size) melhor = this.combateBoo.preferirClone(m, melhor);
    m.alvoId = melhor.id; return melhor;
  }
  // Freeza: troca de forma. Em pé usa os atributos base; na nave, ataque e defesa maiores (`nave` em enemies.mjs).
  formaFreeza(m, forma) {
    const base = mobStats('freezaBoss', m.area), n = base.nave;
    m.forma = forma; m.transicao = null;
    m.attack = forma === 'nave' ? Math.round(base.attack * n.ataque) : base.attack;
    m.defesa = forma === 'nave' ? Math.round(base.defesa * n.defesa) : base.defesa;
    m.speed = forma === 'nave' ? base.speed * n.velocidade : base.speed;
    m.corpo = forma === 'nave' ? n.corpo : base.corpo;
    m.name = forma === 'nave' ? n.nome : base.name;
  }
  // Ataque e troca de forma do Freeza. Devolve true quando cuidou do turno do mob.
  turnoFreeza(m, target, closest, dt) {
    if (!m.forma) this.formaFreeza(m, 'pe');
    if (m.transicao) {   // entrando na nave: parado, invulnerável à troca, sem atacar
      if (this.time >= m.transicao.until) this.formaFreeza(m, 'nave');
      return true;
    }
    if (m.forma === 'pe' && m.hp <= m.maxHp * m.nave.aPartirDe) {
      m.transicao = { started: this.time, until: this.time + 1.2 }; m.telegraph = null; m.strike = null;
      this.emit('freezaNave', { x: m.x, y: m.y, planet: m.planet, area: m.area, mobId: m.id });
      for (const p of this.players.values()) if (p.connected && this.mesmoLugar(p, m)) this.notify(p, 'O Freeza entrou na nave: ele ficou mais forte!');
      return true;
    }
    if (!target) return false;
    const nave = m.forma === 'nave', alcance = nave ? 340 : 300;
    if (closest > alcance) { this.steer(m, target, dt, m.speed); return true; }
    if (this.time < m.attackReady) { if (closest > 150) this.steer(m, target, dt, m.speed); return true; }
    m.facing = norm(target.x - m.x, target.y - m.y);
    if (nave) {   // Supernova: mira o personagem (a área acompanha o alvo até o impacto); a bola cresce, voa e explode nele
      m.telegraph = { kind: 'supernova', alvoId: target.id, x: target.x, y: target.y, ox: m.x, oy: m.y, radius: FREEZA.novaRaio,
        started: this.time, lanca: this.time + FREEZA.novaCarga, until: this.time + FREEZA.novaCarga + FREEZA.novaVoo };
    } else {      // Death Beam: aviso curto na linha, depois o raio fino e rápido
      m.telegraph = { kind: 'shot', beam: true, x: m.x, y: m.y, dx: m.facing.x, dy: m.facing.y, until: this.time + FREEZA.beamAviso, started: this.time, radius: 25 };
    }
    m.strike = { started: this.time, release: nave ? m.telegraph.lanca : m.telegraph.until, until: m.telegraph.until + 0.32, direction: m.facing, kind: nave ? 'supernova' : 'beam' };
    return true;
  }
  // Oozaru Dourado: perto, pancada no chão; longe, bola negra que segue o alvo (carga e voo) e explode nele.
  turnoOozaruDourado(m, target, closest, dt) {
    if (!target) return false;
    const O = OOZARU_DOURADO, perto = 70 + (m.corpo || 0);
    if (this.time < m.attackReady) { if (closest > perto - 10) this.steer(m, target, dt, m.speed); return true; }
    if (closest > O.bolaAlcance) { this.steer(m, target, dt, m.speed); return true; }
    m.facing = norm(target.x - m.x, target.y - m.y);
    if (closest <= perto) {
      const c = { x: m.x + m.facing.x * (m.corpo || 0) * 0.8, y: m.y + m.facing.y * (m.corpo || 0) * 0.8 };
      m.telegraph = { kind: 'pancada', x: c.x, y: c.y, radius: O.pancadaRaio, started: this.time, until: this.time + O.pancadaAviso };
      m.strike = { started: this.time, release: m.telegraph.until, until: m.telegraph.until + 0.32, direction: m.facing, kind: 'area' };
    } else {
      m.telegraph = { kind: 'bolaNegra', alvoId: target.id, x: m.x, y: m.y, tx: target.x, ty: target.y, radius: O.bolaRaio,
        started: this.time, lanca: this.time + O.bolaCarga, until: this.time + O.bolaCarga + O.bolaVoo };
      m.strike = { started: this.time, release: m.telegraph.lanca, until: m.telegraph.lanca + 0.4, direction: m.facing, kind: 'shot' };
    }
    return true;
  }
  dispararProjetilMob(m, alvoId, extra = null) {
    const alvo=this.alvoDoCombate(alvoId),config=m.projetil;
    if(!config || !alvo?.connected || alvo.hp<=0 || !this.mesmoLugar(m,alvo) || this.protegido(alvo))return false;
    if(!(config.velocidade>0) || !Number.isFinite(config.velocidade))return false;
    this.projectiles.push({id:this.uid('s'),kind:'mobKiTarget',owner:m.id,ownerType:'mob',alvoId:alvo.id,
      planet:m.planet,area:m.area,...iniciarVooTarget(m,alvo,extra?.speed?{...config,velocidade:extra.speed}:config,this.time),...(extra?{visual:extra.visual,damage:extra.damage}:{}),...(extra?.emissor?{emissor:extra.emissor}:{})});
    return true;
  }
  // Saga do Cell: cada personagem que está na etapa de um chefe e entra na área dele encontra o próprio chefe
  // (Cell Semiperfeito / Cell Perfeito), num ponto livre a uma distância fixa da chegada. Chefe pessoal de quem saiu,
  // desconectou ou mudou de etapa some. Roda uma vez por segundo.
  sincronizarChefesPessoais() {
    if (this.time < (this.proximaSincroniaSaga || 0)) return; this.proximaSincroniaSaga = this.time + 1;
    const pessoais = [...this.mobs.values()].filter(m => m.dono);
    this.sincronizarSalasSelo();
    for (const m of pessoais) {
      if (mobDeSalaDeChefe(m)) continue;   // Sala do Selo / Sala Infernal: sincronizarSalasSelo
      const p = this.players.get(m.dono), cs = p && p.connected ? this.chefesPendentes(p) : [];
      if (m.teste ? !(p && p.connected) : !cs.some(c => c.type === m.type && c.area === m.area)) this.mobs.delete(m.id);
    }
    for (const p of this.players.values()) {
      if (!p.connected || p.hp <= 0 || p.observacaoCriador) continue;
      for (const c of this.chefesPendentes(p)) {
        if (p.area !== c.area || pessoais.some(m => m.dono === p.id && m.type === c.type && this.mobs.has(m.id))) continue;
        const pt = c.raro ? pontoDeSpawnForaDaSafeZone(c.area, pontoNoCirculo(this.random, c.area, c.type)) : this.pontoDoChefeDaSaga(c);
        const m = this.addMob(c.type, pt.x, pt.y, c.area); m.dono = p.id; m.homeX = m.x; m.homeY = m.y;
        if (c.raro) m.raro = true;
        const lado = Math.abs(m.x - p.x) > Math.abs(m.y - p.y) ? (m.x > p.x ? 'à direita' : 'à esquerda') : (m.y > p.y ? 'abaixo' : 'acima');
        this.notify(p, m.name + (c.type === 'cellPerfeito' ? ' espera por você na arena do laboratório, ' : ' apareceu, ') + lado + ' de você! Só você pode enfrentá-lo.');
      }
    }
  }
  // Jarra Selada (19/12/2026): abrir a jarra numa zona segura leva para a Sala do Selo (cópia só do jogador, com o
  // cenário da Sala de Treino), onde o Rei Piccolo BOSS sai da jarra com a força da hunt do nível de quem abriu.
  // No God Mode o chefe é de teste (não conta para Bestiário, Bosstiário nem proficiência).
  abrirJarraSelada(p) {
    // Zona segura: Depot da Terra, vila (área segura) ou o quadrado de chegada de uma hunt.
    const seguro = Boolean(areaPorId(p.area)?.segura) || naZonaSegura(p);
    const motivo = motivoSemJarra(p, { naZonaSegura: seguro });
    if (motivo) return this.reject(p, motivo);
    const total = p.inventory[JARRA_SELADA.jarra] - 1;
    if (total > 0) p.inventory[JARRA_SELADA.jarra] = total; else delete p.inventory[JARRA_SELADA.jarra];
    p.slots = reconciliarSlots(p);
    const retorno = { planet: p.planet, area: p.area, x: p.x, y: p.y };
    this.levar(p, lugar(idSalaSelo(p.id)));
    p.salaSelo = { tipo: 'jarra', retorno, expira: this.time + JARRA_SELADA.duracao, voltarEm: null };
    const forca = huntDaForca(p.level), atributos = mobStats(JARRA_SELADA.chefe, forca.id);
    const m = this.addMob(JARRA_SELADA.chefe, SALA_SELO.chefe.x, SALA_SELO.chefe.y, p.area);
    Object.assign(m, atributos, { maxHp: atributos.hp, dono: p.id, raro: true, jarra: true, homeX: m.x, homeY: m.y,
      seloReady: this.time + JARRA_SELADA.selo.primeira, ...(p.godmode ? { teste: true } : {}) });
    this.notify(p, 'A jarra se quebrou e o ' + m.name + ' (Nv. ' + m.level + ') está livre! Vença em ' + Math.round(JARRA_SELADA.duracao / 60) + ' minutos ou ele foge.');
    return { ok: true };
  }
  // Passagem Infernal (20/12/2026): usar a passagem numa zona segura leva para a Sala Infernal (cópia só do jogador, com
  // o cenário da Sala de Treino), onde o Super C17 aparece com a força dele (a da Terra da Neve), igual ao da hunt.
  // No God Mode o chefe é de teste (não conta para Bestiário, Bosstiário, saga nem proficiência).
  // Lua Cheia (Lua de Sangue, etapa 5): na zona segura dos Campos de Lava, liga a Lua de quem usou ou soma +2 horas.
  usarLuaCheia(p) {
    const motivo = motivoSemLuaCheia(p, { naZonaSegura: naZonaSegura(p) });
    if (motivo) return this.reject(p, motivo);
    const somou = usarLuaCheia(p, this.agora(), this.luaGlobalRestante());
    const horas = Math.round(luaDeSangueRestante(p, this.agora(), this.luaGlobalRestante()) / 360_000) / 10;
    this.notify(p, (somou ? 'A Lua Cheia somou mais 2 horas à Lua de Sangue: ' : 'A Lua de Sangue nasceu na sua hunt dos Campos de Lava: ') + horas.toLocaleString('pt-BR') + ' h de Lua.');
    return { ok: true };
  }
  usarPassagemInfernal(p) {
    const seguro = Boolean(areaPorId(p.area)?.segura) || naZonaSegura(p);
    const motivo = motivoSemPassagem(p, { naZonaSegura: seguro });
    if (motivo) return this.reject(p, motivo);
    const total = p.inventory[PASSAGEM_INFERNAL.passagem] - 1;
    if (total > 0) p.inventory[PASSAGEM_INFERNAL.passagem] = total; else delete p.inventory[PASSAGEM_INFERNAL.passagem];
    p.slots = reconciliarSlots(p);
    const retorno = { planet: p.planet, area: p.area, x: p.x, y: p.y };
    this.levar(p, lugar(idSalaInfernal(p.id)));
    p.salaSelo = { tipo: 'infernal', retorno, expira: this.time + PASSAGEM_INFERNAL.duracao, voltarEm: null };
    const atributos = mobStats(PASSAGEM_INFERNAL.chefe, PASSAGEM_INFERNAL.areaDaForca);
    const m = this.addMob(PASSAGEM_INFERNAL.chefe, SALA_SELO.chefe.x, SALA_SELO.chefe.y, p.area);
    Object.assign(m, atributos, { maxHp: atributos.hp, dono: p.id, raro: true, infernal: true, homeX: m.x, homeY: m.y,
      ...(p.godmode ? { teste: true } : {}) });
    this.notify(p, 'A passagem se abriu e o ' + m.name + ' (Nv. ' + m.level + ') está esperando! Vença em ' + Math.round(PASSAGEM_INFERNAL.duracao / 60) + ' minutos ou ele foge.');
    return { ok: true };
  }
  // Fim da luta: tira o chefe que sobrou na sala e devolve o jogador ao ponto onde usou a jarra ou a passagem.
  sairDaSalaSelo(p, aviso = null) {
    const sala = p.salaSelo;
    if (!sala) return false;
    for (const [id, m] of this.mobs) if (mobDeSalaDeChefe(m) && m.dono === p.id) this.mobs.delete(id);
    this.projectiles = this.projectiles.filter(s => s.area !== p.area);
    const vivo = p.hp > 0;
    this.levar(p, lugar(sala.retorno.area ?? 'terra'));
    if (vivo || naZonaSegura({ ...sala.retorno })) Object.assign(p, { x: sala.retorno.x, y: sala.retorno.y });
    p.salaSelo = null;
    if (aviso) this.notify(p, aviso);
    return true;
  }
  // Uma vez por segundo: a luta acaba ao vencer (volta depois de alguns segundos), morrer, desconectar ou o tempo acabar.
  sincronizarSalasSelo() {
    for (const m of [...this.mobs.values()]) if (mobDeSalaDeChefe(m) && !this.players.get(m.dono)?.salaSelo) this.mobs.delete(m.id);
    for (const p of this.players.values()) {
      const sala = p.salaSelo; if (!sala) continue;
      const t = textosDaSala(sala);
      if (!p.connected) this.sairDaSalaSelo(p);
      else if (p.hp <= 0) this.sairDaSalaSelo(p, 'O ' + t.chefe + ' venceu: ' + t.item + ' se perdeu.');
      else if (sala.voltarEm !== null) { if (this.time >= sala.voltarEm) this.sairDaSalaSelo(p); }
      else if (this.time >= sala.expira) this.sairDaSalaSelo(p, 'O tempo acabou! O ' + t.chefe + ' fugiu e ' + t.item + ' se perdeu.');
    }
  }
  // Chefes pessoais disponíveis pelos objetivos do personagem.
  chefesPendentes(p) {
    const floresta = chefesFlorestaPendentes(p, objetivoTaskCumprido(p, AREA_FLORESTA));
    return [chefePendente(p), chefeInfernalPendente(p), ...chefesTaskPendentes(p), ...floresta].filter(Boolean);
  }
  // Ponto do chefe pessoal: chão livre e alcançável a `distancia` da chegada (o primeiro achado numa volta em espiral).
  pontoDoChefeDaSaga(c) {
    this.pontosSaga ||= new Map(); const chave = c.type + ':' + c.area;
    if (this.pontosSaga.has(chave)) return this.pontosSaga.get(chave);
    const z = areaPorId(c.area); let pt = null;
    for (let r = c.distancia; r <= c.distancia + 1200 && !pt; r += 60) for (let i = 0; i < 36 && !pt; i++) {
      const a = i * Math.PI / 18, x = z.chegada.x + Math.cos(a) * r, y = z.chegada.y + Math.sin(a) * r;
      if (pesLivres(z.planet, x, y, 40, c.area) && !naZonaSegura({ planet: z.planet, area: c.area, x, y })) {
        const caminho = caminhoPorTerra(z.planet, z.chegada, { x, y }, c.area); if (caminho) pt = { x, y };
      }
    }
    pt ||= pontoDeSpawnForaDaSafeZone(c.area, z.chegada); this.pontosSaga.set(chave, pt); return pt;
  }
  // Cura do chefe sem dano (CURA_CHEFE). Conta pelo relógio, não pelo dt: a cópia de hunt sem ninguém não roda, e quem
  // volta encontra o chefe já curado pelo tempo que ficou fora. O número verde aparece uma vez por segundo.
  curarChefeSemDano(m) {
    if (!CHEFES.has(m.type) || m.ultimoDanoEm == null || m.hp <= 0 || m.hp >= m.maxHp) { m.curaChefe = 0; return; }
    const inicio = Math.max(m.ultimoDanoEm + CURA_CHEFE.espera, m.curadoAte ?? -Infinity), passou = this.time - inicio;
    if (passou <= 0) { m.curaChefe = 0; return; }
    m.curadoAte = this.time;
    const antes = m.hp; m.hp = Math.min(m.maxHp, m.hp + m.maxHp * CURA_CHEFE.porSegundo * passou);
    m.curaChefe = (m.curaChefe || 0) + m.hp - antes;
    if (m.curaChefe >= m.maxHp * CURA_CHEFE.porSegundo * 0.999 || m.hp >= m.maxHp) {
      this.emit('heal', { x: m.x, y: m.y - 40, amount: Math.round(m.curaChefe), targetId: m.id }); m.curaChefe = 0;
    }
  }
  updateMob(m, dt, {invocacaoDeTeste=false}={}) {
    if (m.bonecoTreino) return;
    // Lua de Sangue: o Oozaru da cópia de quem está com a Lua ativa fica mais forte (e volta ao normal quando ela acaba).
    if (mobDaLuaDeSangue(m)) aplicarLuaDeSangue(m, luaDeSangueAtiva(this.players.get(m.instancia || m.dono), this.agora(), this.luaGlobalRestante()));
    m.moving = false;
    if (m.hp <= 0) { if (this.time >= m.deadUntil) { m.hp = m.maxHp; if (m.raro) { m.invocacaoDeTeste = invocacaoDeTeste || this.chefeJa; const pt = pontoNoCirculo(this.random, m.area, m.type); m.homeX = pt.x; m.homeY = pt.y; this.anunciarChefe(m); } const nascimento = pontoDeSpawnForaDaSafeZone(m.area, { x: m.homeX, y: m.homeY }); m.homeX = nascimento.x; m.homeY = nascimento.y; m.x = m.homeX; m.y = m.homeY; m.attackReady = this.time + 1; if (m.type === 'freezaBoss') this.formaFreeza(m, 'pe'); m.strike = null; } return; }
    this.curarChefeSemDano(m);
    if (m.chocolate?.until > this.time || this.mobPresoPorMystic(m)) return;
    if (m.chocolate) m.chocolate = null;
    if (m.mysticDono) m.mysticDono = null;
    // Chefe e subchefe: golpe de área maior, aviso mais longo e alcance maior.
    const grande = CHEFES.has(m.type);
    const casa = { x: m.homeX, y: m.homeY }, longeDeCasa = distance(m, casa);
    // Passou do limite de perseguição: larga o alvo e volta para casa; ao chegar, recupera a vida.
    if (!m.voltando && longeDeCasa > m.perseguicao) { m.voltando = true; m.ameaca = null; m.alvoId = null; }
    if (m.voltando && longeDeCasa < 40) { m.voltando = false; m.hp = m.maxHp; }
    const target = m.voltando ? null : this.alvoDoMob(m), closest = target ? distance(target, m) : Infinity;
    // Freeza: a Supernova segue o alvo durante a carga e o voo (o turno dele roda depois do telegrafo).
    // Oozaru Dourado: a bola acompanha o alvo na carga e no voo (mira o personagem); na carga ele gira junto.
    // A mira acompanha o alvo até a bola chegar (Oozaru Dourado; cauda do Cell Semiperfeito, pedido de 18/12/2026: target direto).
    if ((m.type === 'oozaruDourado' || m.type === 'cellSemiperfeito') && m.telegraph?.kind === 'bolaNegra') { const a = this.alvoDoCombate(m.telegraph.alvoId); if (a && a.hp > 0 && a.connected && this.mesmoLugar(a, m)) { m.telegraph.tx = a.x; m.telegraph.ty = a.y; m.facing = norm(a.x - m.x, a.y - m.y); if (m.strike) m.strike.direction = m.facing; } }
    if (m.type === 'freezaBoss' && m.telegraph?.kind === 'supernova') { const a = this.alvoDoCombate(m.telegraph.alvoId); if (a && a.hp > 0 && a.connected && this.mesmoLugar(a, m)) { m.telegraph.x = a.x; m.telegraph.y = a.y; } }
    // Freeza 3ª Forma: Chuva de Raios da Morte em andamento. Fica parado de frente para o alvo e solta um raio a cada
    // intervalo; cada raio persegue o alvo (projétil target). Alvo que saiu do alcance/morreu: o raio não sai.
    if (m.chuvaRaios) {
      const c = m.chuvaRaios, C = CHUVA_RAIOS_MORTE, a = this.alvoDoCombate(c.alvoId);
      if (a && m.strike) { m.facing = m.strike.direction = norm(a.x - m.x, a.y - m.y); }
      while (c.restantes > 0 && this.time >= c.proximo) {
        this.dispararProjetilMob(m, c.alvoId, { visual: C.visual, damage: m.attack * C.danoTotal / C.raios, speed: C.velocidade });
        c.restantes--; c.proximo += C.intervalo;
      }
      if (c.restantes > 0) { m.moving = false; return; }
      m.chuvaRaios = null;
    }
    if (m.telegraph) {
      if (this.time >= m.telegraph.until) {
        const t = m.telegraph;
        if (t.kind === 'shot' && t.chuvaRaios) m.chuvaRaios = { alvoId: t.alvoId, restantes: CHUVA_RAIOS_MORTE.raios, proximo: this.time };
        else if (t.kind === 'shot' && t.supernovaTerceira) { const S = SUPERNOVA_TERCEIRA; this.dispararProjetilMob(m, t.alvoId, { visual: S.visual, damage: m.attack * S.dano, speed: S.velocidade }); }
        else if (t.kind === 'shot' && t.especial) { const E = ESPECIAIS_ANDROIDES[m.type] || ESPECIAIS_FLORESTA[m.type]; if (E) this.dispararProjetilMob(m, t.alvoId, { visual: E.visual, damage: m.attack * E.dano, speed: E.velocidade }); }
        else if (t.kind === 'shot' && t.kame) { const a = this.alvoDoCombate(t.alvoId); this.dispararProjetilMob(m, t.alvoId, { visual: 'kameCell', damage: m.attack * CELL_PERFEITO.kameDano, speed: Math.max(1, a ? distance(m, a) / CELL_PERFEITO.kameTempoVoo : 520), emissor: { x: m.x, y: m.y } }); }
        else if (t.kind === 'shot' && !t.beam) this.dispararProjetilMob(m,t.alvoId);
        else if (t.kind === 'shot') this.projectiles.push({ id: this.uid('s'), x: m.x, y: m.y, planet: m.planet, area: m.area, dx: t.dx, dy: t.dy, speed: t.beam ? FREEZA.beamVelocidade : 250, owner: m.id, ownerType: 'mob', damage: m.attack * (t.dano || 1), ttl: t.beam ? 0.75 : 2, kind: t.kame ? 'kameCell' : t.beam ? 'deathbeam' : undefined });
        else if (t.kind === 'bolaNegra') {   // a bola chega no alvo e explode em área pequena
          for (const p of this.alvosDosMobs()) if (p.connected && p.hp > 0 && this.mesmoLugar(p, m) && Math.hypot(p.x - t.tx, p.y - t.ty) < t.radius) this.hit(m, p, m.attack * (t.dano || 1.4));
          this.emit('bolaNegra', { x: t.tx, y: t.ty, radius: t.radius, planet: m.planet, area: m.area, mobId: m.id });
        } else if (t.kind === 'pancada') {
          for (const p of this.alvosDosMobs()) if (p.connected && p.hp > 0 && this.mesmoLugar(p, m) && Math.hypot(p.x - t.x, p.y - t.y) < t.radius) this.hit(m, p, m.attack * 1.3);
          this.emit('pancada', { x: t.x, y: t.y, radius: t.radius, planet: m.planet, area: m.area, mobId: m.id });
        }
        else if (t.kind === 'absorcao') {   // C20: suga vida e Ki de quem ainda está ao alcance da mão e se cura com isso
          const a = this.players.get(t.alvoId);
          if (a && a.connected && a.hp > 0 && this.mesmoLugar(a, m) && distance(a, m) <= t.radius + (m.corpo || 0)) {
            const antes = a.hp; this.hit(m, a, m.attack * ABSORCAO_C20.dano);
            const ki = Math.min(a.ki, a.stats.ki * ABSORCAO_C20.ki); a.ki -= ki;
            const cura = Math.round((antes - a.hp) * ABSORCAO_C20.cura + ki + m.maxHp * ABSORCAO_C20.curaVida);
            if (cura > 0) { m.hp = Math.min(m.maxHp, m.hp + cura); this.emit('heal', { x: m.x, y: m.y - 40, amount: cura, targetId: m.id }); }
            this.notify(a, 'O C20 absorveu sua energia!');
          }
        }
        else if (t.kind === 'selo') {
          for (const p of this.alvosDosMobs()) {
            if (!(p.connected && p.hp > 0 && this.mesmoLugar(p, m) && Math.hypot(p.x - t.x, p.y - t.y) < t.radius)) continue;
            this.hit(m, p, m.attack * JARRA_SELADA.selo.dano);
            if (!this.players.has(p.id) || p.hp <= 0) continue;
            p.seladoAte = this.time + JARRA_SELADA.selo.duracao; p.charge = null; p.moving = false;
            this.emit('forja', { playerId: p.id, targetId: p.id, x: p.x, y: p.y - 20, texto: 'Selado!', efeito: 'selo' });
          }
          this.emit('selo', { x: t.x, y: t.y, radius: t.radius, planet: m.planet, area: m.area, mobId: m.id });
        }
        else if (t.kind === 'supernova') {
          for (const p of this.alvosDosMobs()) if (p.connected && p.hp > 0 && this.mesmoLugar(p, m) && Math.hypot(p.x - t.x, p.y - t.y) < t.radius) this.hit(m, p, m.attack * 1.6);
          this.emit('supernova', { x: t.x, y: t.y, radius: t.radius, planet: m.planet, area: m.area, mobId: m.id });
        }
        else for (const p of this.alvosDosMobs()) if (p.connected && p.hp > 0 && this.mesmoLugar(p, m) && Math.hypot(p.x - t.x, p.y - t.y) < t.radius) this.hit(m, p, m.attack);
        m.telegraph = null; m.attackReady = this.time + (t.kind === 'shot' && !t.beam ? m.projetil?.cooldown ?? 0.95 : m.type === 'cellSemiperfeito' && t.kind === 'bolaNegra' ? 1.2 : m.type === 'oozaruDourado' ? OOZARU_DOURADO.bolaRecarga : m.type === 'freezaBoss' ? (m.forma === 'nave' ? FREEZA.novaRecarga : 1.6) : grande ? 1.5 : 0.95);
      }
      return;
    }
    if (m.type === 'freezaBoss' && this.turnoFreeza(m, target, closest, dt)) return;
    if (m.type === 'oozaruDourado' && this.turnoOozaruDourado(m, target, closest, dt)) return;
    if (!target) {
      if (longeDeCasa > 10) this.steer(m, casa, dt, m.voltando ? m.speed * 1.25 : m.speed);
      return;
    }
    // Cell Perfeito (Pedro, 26/11/2026): uma vez, abaixo de 30% da vida, para e se regenera (recupera parte da vida, como
    // no anime); de tempos em tempos dispara o Kamehameha, um raio forte na direção do alvo com aviso antes (como o
    // Death Beam do Freeza). Rajada Dourada é o tiro comum; soco de perto. Números PROVISÓRIOS em CELL_PERFEITO.
    if (m.type === 'cellPerfeito') {
      const C = CELL_PERFEITO;
      if (m.regenerando) { if (this.time >= m.regenerando) { m.regenerando = 0; m.hp = Math.min(m.maxHp, m.hp + m.maxHp * C.regeneraFracao); this.emit('heal', { x: m.x, y: m.y - 40, amount: Math.round(m.maxHp * C.regeneraFracao), targetId: m.id }); } return; }
      if (!m.regenerou && m.hp <= m.maxHp * C.regeneraAbaixo) {
        m.regenerou = true; m.regenerando = this.time + C.regeneraTempo; m.telegraph = null;
        m.strike = { started: this.time, release: m.regenerando, until: m.regenerando + 0.3, direction: m.facing, kind: 'regeneracao' };
        for (const p of this.players.values()) if (p.connected && this.mesmoLugar(p, m)) this.notify(p, 'O Cell Perfeito está se regenerando!');
        return;
      }
      if (closest > 120 && closest <= C.kameAlcance && this.time >= m.attackReady && this.time >= (m.kameReady || 0)) {
        m.facing = norm(target.x - m.x, target.y - m.y); m.kameReady = this.time + C.kameRecarga;
        // Skill TARGET (Pedro, 26/11): o Kamehameha persegue o alvo e acerta, como a rajada de ki dos mobs.
        m.telegraph = { kind: 'shot', kame: true, alvoId: target.id, x: m.x, y: m.y, dx: m.facing.x, dy: m.facing.y, until: this.time + C.kameAviso, started: this.time, radius: 30 };
        m.strike = { started: this.time, release: m.telegraph.until, until: m.telegraph.until + C.kamePose, direction: m.facing, kind: 'kameCell' };
        return;
      }
    }
    // Saga dos Androides: C17 Infernal (rajadas brancas) e Super C17 (Shocking Death Ball). Os dois são TARGET: aviso curto
    // com a animação do golpe e, ao soltar, o projétil persegue o alvo e acerta. Sem distância mínima (lição da cauda do
    // Semiperfeito: o mob que persegue chega perto antes). Números PROVISÓRIOS em ESPECIAIS_ANDROIDES.
    // Freeza 3ª Forma: Supernova (recarga própria): ergue o dedo e carrega; ao soltar, a bola persegue o alvo.
    if (m.type === FREEZA_TERCEIRA && target && closest <= SUPERNOVA_TERCEIRA.alcance && this.time >= m.attackReady && this.time >= (m.supernovaReady ??= this.time + SUPERNOVA_TERCEIRA.primeira)) {
      const S = SUPERNOVA_TERCEIRA, soltar = this.time + S.carga;
      m.facing = norm(target.x - m.x, target.y - m.y); m.supernovaReady = soltar + S.recarga; m.attackReady = soltar + S.recuperacao;
      m.telegraph = { kind: 'shot', supernovaTerceira: true, alvoId: target.id, x: m.x, y: m.y, dx: m.facing.x, dy: m.facing.y, until: soltar, started: this.time, radius: 30 };
      m.strike = { started: this.time, release: soltar, until: soltar + S.recuperacao, direction: m.facing, kind: S.golpe };
      return;
    }
    // Freeza 3ª Forma: começa a Chuva de Raios da Morte (aviso com a pose dos dois dedos; os raios saem em seguida).
    if (m.type === FREEZA_TERCEIRA && target && closest <= CHUVA_RAIOS_MORTE.alcance && this.time >= m.attackReady && this.time >= (m.especialReady || 0)) {
      const C = CHUVA_RAIOS_MORTE, soltar = this.time + C.aviso, fim = soltar + duracaoChuva(C);
      m.facing = norm(target.x - m.x, target.y - m.y); m.especialReady = fim + C.recarga;
      m.telegraph = { kind: 'shot', chuvaRaios: true, alvoId: target.id, x: m.x, y: m.y, dx: m.facing.x, dy: m.facing.y, until: soltar, started: this.time, radius: 30 };
      m.strike = { started: this.time, release: soltar, fimRajada: fim, until: fim + C.recuperacao, direction: m.facing, kind: C.golpe };
      return;
    }
    const especial = ESPECIAIS_ANDROIDES[m.type] || ESPECIAIS_FLORESTA[m.type];
    if (especial && target && closest <= especial.alcance && this.time >= m.attackReady && this.time >= (m.especialReady || 0)) {
      m.facing = norm(target.x - m.x, target.y - m.y); m.especialReady = this.time + especial.recarga;
      m.telegraph = { kind: 'shot', especial: especial.golpe, alvoId: target.id, x: m.x, y: m.y, dx: m.facing.x, dy: m.facing.y, until: this.time + especial.aviso, started: this.time, radius: 30 };
      m.strike = { started: this.time, release: m.telegraph.until, until: m.telegraph.until + 0.35, direction: m.facing, kind: especial.golpe };
      return;
    }
    // Cell Semiperfeito (Pedro, 26/11/2026): carrega uma bola de energia na ponta da cauda e lança no alvo; ela voa até
    // onde ele está (a mira o acompanha até a chegada: target direto, 18/12/2026) e explode numa área pequena. Mesmo
    // mecanismo da bola negra do Oozaru Dourado.
    if (m.type === 'cellSemiperfeito' && closest <= BOLA_CAUDA.alcance && this.time >= m.attackReady && this.time >= (m.caudaReady || 0)) {
      m.facing = norm(target.x - m.x, target.y - m.y); m.caudaReady = this.time + BOLA_CAUDA.recarga;
      m.telegraph = { kind: 'bolaNegra', alvoId: target.id, x: m.x, y: m.y, tx: target.x, ty: target.y, radius: BOLA_CAUDA.raio,
        started: this.time, lanca: this.time + BOLA_CAUDA.carga, until: this.time + BOLA_CAUDA.carga + BOLA_CAUDA.voo, dano: BOLA_CAUDA.dano };
      m.strike = { started: this.time, release: m.telegraph.lanca, until: m.telegraph.lanca + 0.4, direction: m.facing, kind: 'cauda' };
      return;
    }
    // C20 (Saga do Cell): de tempos em tempos agarra quem está perto e suga a energia (folha de absorção, Pedro 25/11/2026).
    // Rei Piccolo BOSS (Jarra Selada): selo em volta dele; quem não sair do círculo a tempo fica paralisado.
    if (m.type === JARRA_SELADA.chefe && target && closest <= JARRA_SELADA.selo.alcance && this.time >= m.attackReady && this.time >= (m.seloReady || 0)) {
      const S = JARRA_SELADA.selo;
      m.facing = norm(target.x - m.x, target.y - m.y);
      m.telegraph = { kind: 'selo', x: m.x, y: m.y, radius: S.raio, started: this.time, until: this.time + S.aviso };
      m.strike = { started: this.time, release: m.telegraph.until, until: m.telegraph.until + 0.4, direction: m.facing, kind: 'area' };
      m.seloReady = this.time + S.aviso + S.recarga;
      return;
    }
    if (m.type === 'c20' && target && this.players.has(target.id) && closest <= ABSORCAO_C20.alcance + (m.corpo || 0) && this.time >= m.attackReady && this.time >= (m.absorcaoReady || 0)) {
      m.facing = norm(target.x - m.x, target.y - m.y); m.absorcaoReady = this.time + ABSORCAO_C20.recarga;
      m.telegraph = { kind: 'absorcao', alvoId: target.id, x: m.x, y: m.y, radius: ABSORCAO_C20.alcance, started: this.time, until: this.time + ABSORCAO_C20.aviso };
      m.strike = { started: this.time, release: m.telegraph.until, until: m.telegraph.until + 0.32, direction: m.facing, kind: 'absorcao' };
      return;
    }
    // Quem soca e atira (Veterano de Namek; Tsufurujins e Hatchiyack no Vegeta) dispara de longe e soca de perto.
    const socaEAtira = SOCA_E_ATIRA.has(m.type);
    // Mob grande soca de mais longe (o braço é maior) e para antes de encostar no centro do alvo.
    const corpo = m.corpo || 0, soco = 62 + corpo;
    const atira = m.type === 'ranged' || (socaEAtira && closest > soco);
    const range = m.type === 'ranged' || socaEAtira ? m.projetil?.alcance ?? 235 + corpo : grande ? 150 : soco;
    // E não fica parado atirando: continua se aproximando até a distância do soco.
    if (socaEAtira && closest > soco - 7 && (closest > range || this.time < m.attackReady)) this.steer(m, target, dt, m.speed);
    else if (closest > range) this.steer(m, target, dt, m.speed);
    else if (this.time >= m.attackReady) {
      if (atira) { const dir = norm(target.x - m.x, target.y - m.y); m.telegraph = { kind: 'shot', alvoId:target.id, x: m.x, y: m.y, dx: dir.x, dy: dir.y, until: this.time + 0.8, started: this.time, radius: 25 }; }
      else m.telegraph = { kind: 'area', x: target.x, y: target.y, radius: m.type === 'boss' ? 125 : m.type === 'oozaruSuper' ? 115 : m.type === 'subboss' ? 95 : 43, until: this.time + (grande ? 1.15 : 0.65), started: this.time };
      m.facing = norm(target.x - m.x, target.y - m.y);
      // Presentation timestamps only: impact, warning duration and cooldown are unchanged.
      m.strike = { started: this.time, release: m.telegraph.until, until: m.telegraph.until + 0.32, direction: m.facing, kind: m.telegraph.kind };
    }
  }
  tick(dt) {
    dt = clamp(dt, 0, 0.1); this.time += dt;
    this.events = this.events.filter(e => this.time - e.at < 2);
    for (const p of this.players.values()) this.updatePlayer(p, dt);
    this.anunciarLuaDeSangue();
    // Safe Trade: cancela a troca que deixou de valer e avisa os dois.
    if (this.trocas.ativas.size) for (const c of this.trocas.verificar(this.players, this.time))
      for (const id of c.ids) { const q = this.players.get(id); if (q) this.notify(q, 'Troca cancelada: ' + c.motivo); }
    this.duelos.sincronizar();
    this.atualizarKamehamehas();
    this.sincronizarChefesPessoais();
    this.sincronizarInstancias();
    this.sincronizarCidades();
    this.sorteioDeChefes(dt);
    this.sincronizarFendas(dt);
    this.combateBoo.atualizarEfeitos(dt);
    this.combateBoo.atualizarClones(dt);
    this.mobsPorLugar = this.agruparMobsPorLugar();
    for (const m of this.mobs.values()) this.updateMob(m, dt);
    this.mobsPorLugar = null;
    this.separarMobs();
    this.atualizarGenkis(dt);
    this.atualizarRyukens(dt);
    for (const s of this.projectiles) {
      if (s.kind === 'genki' || s.kind === 'ryuken') continue;
      if (s.kind === 'chocolateBeam') { this.atualizarRaioChocolate(s, dt); continue; }
      if (s.kind === 'granadaPiccolo') { this.atualizarGranadaPiccolo(s,dt); continue; }
      if (s.kind === 'bigBangAttack') { this.atualizarBigBangAttack(s, dt); continue; }
      if (s.kind === 'purificador') { this.atualizarPurificador(s, dt); continue; }
      if (s.kind === 'bigBangKame') { this.atualizarBigBangKame(s, dt); continue; }
      if (s.kind === 'mobKiTarget') {
        const alvo=this.alvoDoCombate(s.alvoId),dono=this.mobs.get(s.owner);
        if(!dono || !alvo?.connected || alvo.hp<=0 || !this.mesmoLugar(s,alvo) || !this.mesmoLugar(dono,alvo) || this.protegido(alvo)) {s.ttl=0;continue;}
        if(avancarVooTarget(s,alvo,this.time)) {
          s.ttl=0;
          this.hit(dono,alvo,s.damage,{ignorarEsquiva:true});
          // Raio da Morte do Freeza 3ª Forma: cada raio que acerta deixa a explosão rosa no alvo (arte de 09/12/2026).
          if(s.visual===CHUVA_RAIOS_MORTE.visual)this.emit('impactoRaioMorte',{alvoId:alvo.id,x:alvo.x,y:alvo.y,planet:s.planet,area:s.area});
          // Supernova do Freeza 3ª Forma: explode em área em volta do alvo; quem estiver perto leva o mesmo dano.
          if(s.visual===SUPERNOVA_TERCEIRA.visual){
            for(const p of this.alvosDosMobs())if(p!==alvo&&p.connected&&p.hp>0&&this.mesmoLugar(p,alvo)&&!this.protegido(p)&&Math.hypot(p.x-alvo.x,p.y-alvo.y)<SUPERNOVA_TERCEIRA.raio)this.hit(dono,p,s.damage,{ignorarEsquiva:true});
            this.emit('impactoSupernovaTerceira',{alvoId:alvo.id,x:alvo.x,y:alvo.y,radius:SUPERNOVA_TERCEIRA.raio,planet:s.planet,area:s.area});
          }
        }
        continue;
      }
      s.ttl -= dt; const oldX = s.x, oldY = s.y; s.x += s.dx * s.speed * dt; s.y += s.dy * s.speed * dt;
      if (s.ttl <= 0) continue;
      const owner = s.ownerType === 'player' ? this.players.get(s.owner) : this.mobs.get(s.owner);
      if (!owner) { s.ttl = 0; continue; }
      const targets = s.ownerType === 'player' ? [...this.mobs.values(), ...this.players.values()] : [...this.alvosDosMobs()];
      const locais = targets
        .filter(t => t.id !== owner.id && this.mesmoLugar(s, t) && (!this.players.has(t.id) || t.connected));
      for (const t of locais) {
        const hitRadius = 19;
        if (t.hp > 0 && segmentDistance(t.x, t.y, oldX, oldY, s.x, s.y) < hitRadius) {
          if (this.hit(owner, t, s.damage)) {
            s.ttl = 0; break;
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter(s => s.ttl > 0);
    this.loot = this.loot.filter(l => !l.taken && this.time < l.until);
  }
  indiceDeVisibilidade() {
    const porLugar=new Map();
    let ordem=0;
    for(const m of this.mobs.values()){
      if(m.hp<=0)continue;
      const local=lugarCidade(m),id=this.instanciaDe(m),canais=porLugar.get(local)??new Map();
      if(!porLugar.has(local))porLugar.set(local,canais);
      if(!canais.has(id))canais.set(id,[]);
      canais.get(id).push({m,ordem:ordem++});
    }
    return porLugar;
  }
  snapshot(id, saldoPremium = 0, indice = null) {
    const self = this.players.get(id);
    // Mantém o layout dos espaços da mochila coerente com os totais (loot/uso/compra mudam o estoque por fora).
    if (self) reconciliarSlots(self);
    // Cada jogador só recebe o lugar onde está (planeta + área): os outros lugares não existem para ele.
    const alvoObservado = self && this.alvoDaObservacao(self);
    const here = alvoObservado || { id:self?.id, planet:self?.planet ?? 'terra', area:self?.area ?? null };
    const instanciaAqui = this.instanciaDe(here);
    const podeVerAggro = self?.connected && self.hp > 0 && !self.observacaoCriador && !this.protegido(self);
    const aqui = e => this.mesmoLugar(here, e);
    const canais=indice?.get(lugarCidade(here));
    const candidatos=!indice?[...this.mobs.values()]:
      !canais?[]:!instanciaAqui?[...canais.values()].flat().sort((a,b)=>a.ordem-b.ordem).map(x=>x.m):
        [...(canais.get(instanciaAqui)??[]),...(canais.get(null)??[])].sort((a,b)=>a.ordem-b.ordem).map(x=>x.m);
    const mobsVisiveis = candidatos.filter(m => m.hp > 0 && aqui(m) && this.podeEnfrentarMob(alvoObservado || self, m));
    const alvoAtual = podeVerAggro && this.targetOf(self);
    const alvoAtacadoId = podeVerAggro && mobsVisiveis.find(m =>
      m.id === self.mobAtacado?.id && (!alvoAtual || alvoAtual === m) && !m.voltando && m.ameaca?.has(self.id)
    )?.id || null;
    const jogadoresVisiveis = [];
    for (const jogador of this.players.values()) {
      if (!jogador.connected) continue;
      const observacao = jogador.observacaoCriador;
      if (!observacao) {
        if (aqui(jogador)) jogadoresVisiveis.push(jogador);
        continue;
      }
      const alvo = this.alvoDaObservacao(jogador);
      if (jogador !== self && (observacao.invisivel || !alvo || !aqui(alvo))) continue;
      const local = alvo || jogador;
      jogadoresVisiveis.push({
        ...jogador, x:local.x, y:local.y, facing:local.facing, moving:false, observador:true,
        invisivel:observacao.invisivel, forma:'base', montaria:null, charge:null,
      });
    }
    return { time: this.time, selfId: id, planet: here.planet, area: here.area || null, instancia: instanciaAqui,
      ...this.combateBoo.snapshot(here),
      players: jogadoresVisiveis.map(p => ({
        ...(p.observador ? { observador:true, invisivel:p.invisivel } : {}),
        id: p.id, name: p.name, character: p.character, vocacao: p.vocacao, x: p.x, y: p.y, hp: p.hp, maxHp: p.stats.hp, ki: p.ki, maxKi: p.stats.ki,
        montaria:p.montaria,montariaPreferida:p.montariaPreferida,skin:p.skin,level: p.level, moving: p.moving, facing: p.facing, forma: p.forma, transformed: p.transformed,
        barrier: Number.isFinite(p.barrierStarted) ? { started: p.barrierStarted, until: p.barrierUntil } : null,
        heal: Number.isFinite(p.healStarted) ? { started: p.healStarted } : null,
        genkiLancado: Number.isFinite(p.genkiLancado) && p.hp > 0 && !naZonaSegura(p) && this.time-p.genkiLancado < .35 ? p.genkiLancado : null,
        ryuken: p.ryuken ? { started: p.ryuken.started, until: p.ryuken.until, direction: p.ryuken.direction } : null,
        ryukenLancado: !(p.ryukenAutomatizado && p.moving) && Number.isFinite(p.ryukenLancado) ? p.ryukenLancado : null,
        // O Goku segura o soco até o impacto, ou até retomar a caminhada na caça automática.
        ryukenVoando: !(p.ryukenAutomatizado && p.moving) && this.projectiles.some(s => s.kind === 'ryuken' && s.ttl > 0 && s.owner === p.id),
        genkiDirecao: p.genkiDirecao || null,
        purificadorLancado: p.purificadorLancado && this.time - p.purificadorLancado.started < PURIFICADOR.poseDisparo ? p.purificadorLancado : null,
        bigBangKameLancado: p.bigBangKameLancado && this.time - p.bigBangKameLancado.started < BIG_BANG_KAME.poseDisparo ? p.bigBangKameLancado : null,
        bigBangLancado: p.bigBangLancado && this.time - p.bigBangLancado.started < BIG_BANG_ATTACK.poseDisparo ? p.bigBangLancado : null,
        chocolateLancado: p.hp > 0 && !naZonaSegura(p) && p.chocolateLancado && this.time - p.chocolateLancado.started < .24 ? p.chocolateLancado : null,
        booLancado: p.hp > 0 && p.booLancado && this.time - p.booLancado.started < .32 ? p.booLancado : null,
        granadaPiccoloLancada: p.hp>0 && this.time-(p.granadaPiccoloLancada?.liberadaEm ?? -Infinity)<.16 ? p.granadaPiccoloLancada : null,
        charge: p.charge, dashing: this.time < p.dashUntil, dead: p.hp <= 0, selado: p.seladoAte > this.time ? p.seladoAte : null, ...(p.enfraquecido?.ate > this.time ? { enfraquecidoAte: p.enfraquecido.ate } : {}), ...(p.defesaQuebrada?.ate > this.time ? { defesaQuebradaAte: p.defesaQuebrada.ate } : {}) })),
      self: self ? { alvoAtacadoId, enfraquece:enfraquecimento(this.perfilClasses,self), duelo:this.duelos.estado(self), pedidosDuelo:this.duelos.pedidosPara(self), placarDuelo:self.placarDuelo, pedidosEncontro:this.pedidosEncontroPara(self), name:self.name,character:self.character,vocacao:self.vocacao,montaria:self.montaria,montariaPreferida:self.montariaPreferida,velocidadeMovimento:velocidadeMovimento(self,this.agora()),vipMontaria:vipMontariaAtiva(self,this.agora()),huntAnalyzer:resumoHunt(self), perfil:perfilPersonagem(self,this.time,this.agora()),preferencias:self.preferencias,missoes:listarMissoes(self),recompensaDiaria:resumoDaily(self,this.agora()),prey:estadoPrey(self,this.agora(),this.time),missaoAcompanhada:self.missoes.acompanhada,guildasRevisao:this.guildas.revisao,guildasPendentes:[...this.guildas.lista.values()].reduce((n,g)=>n+(g.convites.includes(self.mercadoId)?1:0)+(g.membros.some(m=>m.id===self.mercadoId&&m.cargo!=='membro')?g.solicitacoes.length:0),0),
        naCidade: cidadeInstanciada(self), postoDepot: self.postoDepot?.n ?? null, naZonaSegura: naZonaSegura(self), planet: self.planet, area: self.area || null, seguroRemaining: Math.max(0, self.seguroAte - this.time), level: self.level,
        xp: self.level >= CONFIG.progression.nivelMaximo ? 0 : self.xp,
        xpNext: self.level >= CONFIG.progression.nivelMaximo ? 0 : xpForLevel(self.level), stats: self.stats,
        hotkeysConsumiveis:{...self.hotkeysConsumiveis},lootIgnorado:[...self.lootIgnorado],lootVenda:[...self.lootVenda],autoVenda:self.autoVenda,vendaAtiva:self.bonusPremium.venda?{...self.bonusPremium.venda,pausada:!vendaAutomaticaEmUso(self)}:null,proficiencia:self.proficiencia,troca:this.trocas.resumo(self),barraTecnicas:[...self.barraTecnicas],hp: self.hp, ki: self.ki, zeni: self.zeni, inventory: self.inventory, equipamentos: self.equipamentos, slots: self.slots, mochilaExpandida: self.mochilaExpandida, weight: bagWeight(self.inventory), extensorAtivo: self.bonusPremium.extensor ? { ...self.bonusPremium.extensor } : null, pocaoXpAtiva: self.bonusPremium.xp ? { ...self.bonusPremium.xp, pausada: !pocaoXpEmUso(self) } : null,
        autoAttack: self.autoAttack, autoSkills: self.autoSkills, autoHunt: self.autoHunt, autoFenda: self.autoFenda, comboAutoHunt: self.comboAutoHunt,
        autoHeal: self.autoHeal, healThreshold: self.healThreshold,
        autoHealExtra: self.autoHealExtra, healExtraThreshold: self.healExtraThreshold,
        kiThreshold: self.kiThreshold, energyPotionThreshold: self.energyPotionThreshold, seedThreshold: self.seedThreshold,
        cura: { ...curaPorNivel(self.level), custo: custoTreinado(self, 'heal', curaPorNivel(self.level).custo),
          percentual: curaPorNivel(self.level).percentual * fatorTreinamento(self, 'heal', 'cura'),
          cooldown: CURA.cooldown * fatorTreinamento(self, 'heal', 'recarga'), remaining: Math.max(0, self.healReady - this.time) },
        autoFood: self.autoFood, autoPocaoXp: self.autoPocaoXp, pocaoXpAuto: self.pocaoXpAuto, autoExtensor: self.autoExtensor, extensorAuto: self.extensorAuto, comidaEscolhida: self.comidaEscolhida, autoKi: self.autoKi, autoEnergyPotion: self.autoEnergyPotion, autoSeed: self.autoSeed, targetId: self.targetId,
        foodId: self.foodId, foodRemaining: Math.max(0, self.foodUntil - this.time), seedRemaining: Math.max(0, self.seedReady - this.time),
        kiRemaining: Math.max(0, self.kiReady - this.time), shotRemaining: Math.max(0, self.shotReady - this.time), basicRemaining: Math.max(0, self.basicReady - this.time), seedSelected: self.seedSelected,
        ...Object.fromEntries(Object.keys(TECNICAS_BOO).map(id => [id + 'Remaining', Math.max(0, (self[id + 'Ready'] || 0) - this.time)])),
        ...Object.fromEntries(Object.keys(GRANADAS_PICCOLO).map(id=>[id+'Remaining',Math.max(0,(self[id+'Ready'] ?? 0)-this.time)])),
        mysticAttackRemaining: Math.max(0, (self.mysticAttackReady ?? 0) - this.time),
        regeneracaoNamekuseijinRemaining: Math.max(0,(self.regeneracaoNamekuseijinReady ?? 0)-this.time),
        makankosappoVersao: self.vocacao==='piccolo' ? estagioMakankosappo(self.level)?.versao ?? null : null,
        makankosappoRemaining: Math.max(0, (self.makankosappoReady ?? 0) - this.time),
        chocolateBeamRemaining: Math.max(0, self.chocolateBeamReady - this.time),
        kameRemaining: Math.max(0, self.kameReady - this.time), purificadorRemaining: Math.max(0, (self.purificadorReady || 0) - this.time), bigBangKameRemaining: Math.max(0, (self.bigBangKameReady || 0) - this.time), galickRemaining: Math.max(0, (self.galickReady || 0) - this.time), finalFlashRemaining: Math.max(0, self.finalFlashReady - this.time), bigBangAttackRemaining: Math.max(0, self.bigBangAttackReady - this.time), galickVersao: self.vocacao === 'vegeta' ? estagioGalick(self.level)?.versao ?? null : null, superKameRemaining: Math.max(0, (self.superKameReady || 0) - this.time), dashRemaining: Math.max(0, self.dashReady - this.time),
        kaiokenRemaining: 0, kaiokenActive: self.forma === 'kaioken', forma: self.forma,
        barrierRemaining: Math.max(0, self.barrierReady - this.time), barrierActive: this.time < self.barrierUntil,
        genkiRemaining: Math.max(0, self.genkiReady - this.time), transformRemaining: self.forma === 'gogeta' ? Math.max(0, self.formaAte - this.time) : 0,
        ryukenRemaining: Math.max(0, (self.ryukenReady || 0) - this.time),
        novidades: self.novidades.map(n => ({...n})), mercado:{...this.mercado.resumo(self),saldoPremium,entregasPremium:{...self.entregasPremium}},
        bestiarioRevisao: self.bestiarioRevisao, bosstiarioVersao:self.bosstiario.versao,
        treinamentoVersao: self.treinamento.versao, treinamentoNivel: self.levelReal ?? self.level,
        treinamentoZonaSegura: podeRedistribuir(self),
        treinamento: { ranks: { ...self.treinamento.ranks } },
        salaTreino: estadoSalaTreino(self,this.time), salaSelo: self.salaSelo ? { tipo: self.salaSelo.tipo, retorno: self.salaSelo.retorno.area ?? 'terra', restante: Math.max(0, self.salaSelo.expira - this.time) } : null,
        luaDeSangue: luaDeSangueRestante(self, this.agora(), this.luaGlobalRestante()),
        fenda: self.fenda?.aberta && self.fenda.aberta.area === self.area ? { x: self.fenda.aberta.x, y: self.fenda.aberta.y, type: self.fenda.aberta.type } : null,
        invasaoFenda: self.fenda?.invasao && self.fenda.invasao.area === self.area ? { influenciado: self.fenda.invasao.influenciado, guardiao: Boolean(self.fenda.invasao.guardiao), restante: Math.max(0, self.fenda.invasao.expira - this.time), vivos: self.fenda.invasao.mobs.size } : null,
        transformed: self.transformed, kills: self.kills, bossKills: self.bossKills, godmode: !!self.godmode,
        beneficiosDeTeste:this.beneficiosDeTeste, godmodeOptions:{...self.godmodeOptions}, godmodeLevelMax:CONFIG.progression.nivelMaximo,
        penalidadeMorte: self.hp <= 0 ? self.penalidadeMorte ?? null : null,
        respawnRemaining: Math.max(0, self.respawnAt - this.time) } : null,
      mobs: mobsVisiveis.map(m => ({ id: m.id, type: m.bonecoTreino ? 'bonecoTreino' : m.type, area: m.area, name: m.name, chefe: Boolean(m.raro || CHEFES.has(m.type)), x: m.x, y: m.y, hp: m.hp, maxHp: m.maxHp, moving: m.moving, facing: m.facing, telegraph: m.telegraph, strike: m.strike && this.time < m.strike.until ? m.strike : null, forma: m.forma, transicao: m.transicao, chocolate: m.chocolate?.until > this.time ? m.chocolate : null, ...(m.enfraquecido?.ate > this.time ? { enfraquecidoAte: m.enfraquecido.ate } : {}), ...(m.defesaQuebrada?.ate > this.time ? { defesaQuebradaAte: m.defesaQuebrada.ate } : {}), raioContato: Math.max(19, this.raioMob(m)), ...(m.fenda ? { fenda: m.guardiao ? 'guardiao' : m.influenciado ? 'influenciado' : true } : {}), ...(m.luaDeSangue ? { luaDeSangue: true } : {}) })),
      kamehamehas: this.kamehamehas.filter(aqui).map(({ atingidos, damage, ...k }) => k),
      genkiCharges: this.genkiCharges.filter(aqui).map(({ damage, ...g }) => g),
      genkiExplosions: this.genkiExplosions.filter(aqui),
      ryukenExplosoes: this.ryukenExplosoes.filter(aqui),
      projectiles: this.projectiles.filter(aqui), loot: this.loot.filter(aqui), events: this.events.filter(e => {
        if (e.type === 'mobDeath') return e.instancia === instanciaAqui && aqui(e) && this.podeEnfrentarMob(alvoObservado || self, e);
        if (e.type === 'punchAir') return e.instancia === instanciaAqui && aqui(e);
        if (e.type === 'chatPrivado') return Boolean(self?.connected && (id === e.remetenteId || id === e.destinatarioId));
        if (e.type === 'chat' && e.canal === 'local') return Boolean(self?.connected && !self.observacaoCriador && e.instancia === instanciaAqui && aqui(e));
        if ((e.type === 'message' || e.type === 'xp' || e.type === 'forja') && e.playerId && e.playerId !== id) return false;
        if (e.instancia && e.instancia !== instanciaAqui) return false;
        if (e.planet) return aqui(e);
        return here.planet !== SALA_TREINO.planet || e.playerId === id || e.type === 'chat';
      }) };
  }
}
