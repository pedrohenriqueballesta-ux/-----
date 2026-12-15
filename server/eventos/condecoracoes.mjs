import { SALA_DO_TEMPO_ID, ondasConcluidas } from './sala-do-tempo.mjs';
import { DAILY_REWARD } from '../../public/shared/sistemas/daily-reward-config.mjs';
import { idValido, inteiro } from './registro.mjs';
import manifestoServico from '../../public/assets/condecoracoes/01-tempo-de-servico/manifesto.json' with { type:'json' };

import manifestoNivel from '../../public/assets/condecoracoes/02-progressao-de-nivel/manifesto.json' with { type:'json' };

import manifestoCacador from '../../public/assets/condecoracoes/03-cacador-de-monstros/manifesto.json' with { type:'json' };

import manifestoChefesRaros from '../../public/assets/condecoracoes/04-matador-de-chefes-raros/manifesto.json' with { type:'json' };

import manifestoWorldBoss from '../../public/assets/condecoracoes/05-world-boss/manifesto.json' with { type:'json' };

import manifestoSalaDoTempo from '../../public/assets/condecoracoes/06-sala-do-tempo/manifesto.json' with { type:'json' };

import manifestoInvasoes from '../../public/assets/condecoracoes/07-invasoes-planetarias/manifesto.json' with { type:'json' };

import manifestoEsferas from '../../public/assets/condecoracoes/08-esferas-do-dragao/manifesto.json' with { type:'json' };

import manifestoFendas from '../../public/assets/condecoracoes/09-fendas-dimensionais/manifesto.json' with { type:'json' };

const pastaEsferas='/assets/condecoracoes/08-esferas-do-dragao/';
const definicoesEsferas=manifestoEsferas.medals.map(d=>{
  const estrelas=d.stars;
  const singular=estrelas===1;
  return {id:d.id,categoria:'esferas-do-dragao',raridade:'comum',raridadePendente:true,
    sprite:d.id,fonte:'pendente',habilitada:false,niveis:[],
    nome:{'pt-BR':d.name,...d.translations},
    descricao:{
      'pt-BR':'Shenlong com a Esfera de '+estrelas+(singular?' estrela.':' estrelas.'),
      en:'Shenron with the '+estrelas+'-Star Dragon Ball.',
      es:'Shenlong con la Esfera de '+estrelas+(singular?' estrella.':' estrellas.'),
    }};
});

const pastaSalaDoTempo='/assets/condecoracoes/06-sala-do-tempo/';
const nomesSalaDoTempo={
  time_chamber_01:['Apprentice of Time','Aprendiz del Tiempo'],
  time_chamber_02:['Warrior of Time','Guerrero del Tiempo'],
  time_chamber_03:['Master of Time','Maestro del Tiempo'],
  time_chamber_04:['Guardian of Time','Guardián del Tiempo'],
  time_chamber_05:['Lord of Time','Señor del Tiempo'],
  time_chamber_06:['Beyond Time','Más Allá del Tiempo'],
};
const definicoesSalaDoTempo=habilitada=>manifestoSalaDoTempo.medals.map(d=>{
  const meta=d.requirement.value,[en,es]=nomesSalaDoTempo[d.id];
  return {id:d.id,categoria:SALA_DO_TEMPO_ID,raridade:'comum',raridadePendente:true,
    sprite:d.id,fonte:'evento',evento:SALA_DO_TEMPO_ID,criterio:'melhor-onda',habilitada,
    nome:{'pt-BR':d.name,en,es},
    descricao:{'pt-BR':d.description,en:'Clear wave '+meta+' in the Time Chamber.',
      es:'Completa la oleada '+meta+' en la Habitación del Tiempo.'},
    niveis:[{meta}]};
});

const pastaCacador='/assets/condecoracoes/03-cacador-de-monstros/';
const nomesCacador={
  hunter_1000:['Novice Hunter','Cazador Principiante'],
  hunter_10000:['Experienced Hunter','Cazador Experimentado'],
  hunter_100000:['Elite Hunter','Cazador de Élite'],
  hunter_250000:['Relentless Hunter','Cazador Implacable'],
  hunter_500000:['Supreme Hunter','Cazador Supremo'],
  hunter_1000000:['Legendary Hunter','Leyenda de la Caza'],
};
const estagiosCondecoracoes={
  Bronze:{'pt-BR':'Bronze',en:'Bronze',es:'Bronce'}, Prata:{'pt-BR':'Prata',en:'Silver',es:'Plata'},
  Ouro:{'pt-BR':'Ouro',en:'Gold',es:'Oro'}, Platina:{'pt-BR':'Platina',en:'Platinum',es:'Platino'},
  Diamante:{'pt-BR':'Diamante',en:'Diamond',es:'Diamante'}, 'Lendária':{'pt-BR':'Lendária',en:'Legendary',es:'Legendaria'},
};
const pastaFendas='/assets/condecoracoes/09-fendas-dimensionais/';
const nomesFendas={
  rift_01:['Dimensional Explorer','Explorador Dimensional'],
  rift_02:['Dimensional Traveler','Viajero Dimensional'],
  rift_03:['Reality Trailblazer','Pionero de Realidades'],
  rift_04:['Guardian of Dimensions','Guardián de las Dimensiones'],
  rift_05:['Master of the Multiverse','Maestro del Multiverso'],
  rift_06:['Beyond Reality','Más Allá de la Realidad'],
};
const definicoesFendas=manifestoFendas.medalhas.map(d=>{
  const [en,es]=nomesFendas[d.id];
  return {id:d.id,categoria:'fendas-dimensionais',raridade:'comum',raridadePendente:true,
    estagio:estagiosCondecoracoes[d.estagio],sprite:d.id,fonte:'pendente',habilitada:false,niveis:[],
    nome:{'pt-BR':d.nome,en,es},
    descricao:{'pt-BR':'Condecoração da coleção de exploração de Fendas Dimensionais.',
      en:'Decoration from the Dimensional Rifts exploration collection.',
      es:'Condecoración de la colección de exploración de Grietas Dimensionales.'}};
});

const pastaInvasoes='/assets/condecoracoes/07-invasoes-planetarias/';
const definicoesInvasoes=manifestoInvasoes.medals.map(d=>{
  const meta=d.unlock.threshold;
  const singular=meta===1;
  return {id:d.id,categoria:'invasoes-planetarias',raridade:'comum',raridadePendente:true,
    estagio:estagiosCondecoracoes[d.material],sprite:d.id,fonte:'pendente',habilitada:false,
    nome:{'pt-BR':d.name,en:'Planetary Defender '+d.order,es:'Defensor Planetario '+d.order},
    descricao:{
      'pt-BR':'Condecoração por participar de defesas planetárias bem-sucedidas.',
      en:'Decoration for taking part in successful planetary defenses.',
      es:'Condecoración por participar en defensas planetarias exitosas.',
    },
    requisitos:[{
      'pt-BR':meta+(singular?' defesa planetária bem-sucedida':' defesas planetárias bem-sucedidas'),
      en:meta+(singular?' successful planetary defense':' successful planetary defenses'),
      es:meta+(singular?' defensa planetaria exitosa':' defensas planetarias exitosas'),
    }],
    niveis:[{meta}]};
});

const definicoesCacador=manifestoCacador.medalhas.map(d=>{
  const meta=d.requisito.quantidade,[en,es]=nomesCacador[d.id];
  const valor=idioma=>new Intl.NumberFormat(idioma,{useGrouping:'always'}).format(meta);
  return {id:d.id,categoria:'mobs',raridade:'comum',estagio:estagiosCondecoracoes[d.estagio],sprite:d.id,fonte:'estatistica',
    nome:{'pt-BR':d.nome,en,es},
    descricao:{'pt-BR':d.descricao,en:'Defeat '+valor('en')+' monsters with this character.',es:'Derrota '+valor('es')+' monstruos con este personaje.'},
    medir:p=>p.estatisticas?.abatesCacador>=meta?meta:0,niveis:[{meta}]};
});
const marcosCacador=new Set(definicoesCacador.map(d=>d.niveis[0].meta));
export const atingiuMarcoCacador=total=>marcosCacador.has(total);

const pastaChefesRaros='/assets/condecoracoes/04-matador-de-chefes-raros/';
const nomesChefesRaros={
  rare_boss_10:['Boss Slayer I','Matador de Jefes I'],
  rare_boss_50:['Boss Slayer II','Matador de Jefes II'],
  rare_boss_100:['Boss Slayer III','Matador de Jefes III'],
  rare_boss_250:['Boss Slayer IV','Matador de Jefes IV'],
  rare_boss_500:['Boss Slayer V','Matador de Jefes V'],
  rare_boss_1000:['Titan Executioner','Verdugo de Titanes'],
};
const definicoesChefesRaros=manifestoChefesRaros.medalhas.map(d=>{
  const meta=d.requisito.quantidade,[en,es]=nomesChefesRaros[d.id];
  const valor=idioma=>new Intl.NumberFormat(idioma,{useGrouping:'always'}).format(meta);
  return {id:d.id,categoria:'chefes',raridade:'comum',estagio:estagiosCondecoracoes[d.estagio],sprite:d.id,fonte:'estatistica',
    nome:{'pt-BR':d.nome,en,es},
    descricao:{'pt-BR':d.descricao,en:'Defeat '+valor('en')+' rare bosses in regular hunts.',es:'Derrota '+valor('es')+' jefes raros en cacerías tradicionales.'},
    medir:p=>p.estatisticas?.abatesChefesRarosHunt>=meta?meta:0,niveis:[{meta}]};
});
const marcosChefesRaros=new Set(definicoesChefesRaros.map(d=>d.niveis[0].meta));
export const atingiuMarcoChefeRaro=total=>marcosChefesRaros.has(total);

const pastaWorldBoss='/assets/condecoracoes/05-world-boss/';
const nomesWorldBoss={
  world_boss_1:['Facing the Titans','Enfrentando a los Titanes'],
  world_boss_10:['Titan Challenger','Desafiante de Titanes'],
  world_boss_50:['Titan Destroyer','Destructor de Titanes'],
  world_boss_100:['Scourge of the Titans','Azote de los Titanes'],
  world_boss_250:['World Executioner','Verdugo Mundial'],
  world_boss_500:['Legend of the Titans','Leyenda de los Titanes'],
  world_boss_first_place:['World Dominator','Dominador Mundial'],
  world_boss_all:['Legend Slayer','Matador de Leyendas'],
};
// O catálogo pode exibir as artes aprovadas antes da integração oficial do evento.
const definicoesWorldBoss=especies=>manifestoWorldBoss.medalhas.map(d=>{
  const [en,es]=nomesWorldBoss[d.id];
  if(d.requisito.tipo==='world_boss_especies_distintas') {
    const descricao={
      'pt-BR':d.descricao,
      en:'Defeat every World Boss in an official collection and become a true Legend Slayer.',
      es:'Derrota a todos los World Boss de una colección oficial y conviértete en un verdadero Matador de Leyendas.',
    };
    return {id:d.id,categoria:'world-boss',raridade:d.raridade,
      estagio:{'pt-BR':d.estagio,en:'Special',es:'Especial'},
      sprite:d.id,nome:{'pt-BR':d.nome,en,es},descricao,requisitos:[descricao],
      fonte:'colecao-world-boss',habilitada:especies.size>0,especies,
      niveis:especies.size?[{meta:especies.size}]:[]};
  }
  const primeiro=d.requisito.tipo==='world_boss_primeiro_lugar';
  const meta=primeiro?d.requisito.posicao:d.requisito.quantidade;
  const descricao=primeiro?{
    'pt-BR':d.descricao,
    en:'Place first in the contribution ranking of a World Boss event.',
    es:'Alcanza el primer puesto en la clasificación de contribución de un World Boss.',
  }:{
    'pt-BR':meta===1?'Participar de 1 vitória em World Boss.':d.descricao,
    en:'Participate in '+meta+(meta===1?' World Boss victory.':' World Boss victories.'),
    es:'Participa en '+meta+(meta===1?' victoria de World Boss.':' victorias de World Boss.'),
  };
  return {id:d.id,categoria:'world-boss',raridade:'comum',raridadePendente:true,
    estagio:primeiro?{'pt-BR':'Especial',en:'Special',es:'Especial'}:estagiosCondecoracoes[d.estagio],
    sprite:d.id,fonte:'pendente',habilitada:false,nome:{'pt-BR':d.nome,en,es},descricao,
    requisitos:[descricao],niveis:[{meta}]};
});

const pastaNivel='/assets/condecoracoes/02-progressao-de-nivel/';
const nomesNivel={
  level_100:['Awakened Warrior','Guerrero Despertado'],
  level_300:['Ascending Warrior','Guerrero Ascendente'],
  level_500:['Divine Warrior','Guerrero Divino'],
  level_700:['Celestial Warrior','Guerrero Celestial'],
  level_900:['Supreme Warrior','Guerrero Supremo'],
  level_1000:['Legendary Warrior','Guerrero Legendario'],
};
const definicoesNivel=manifestoNivel.medalhas.map(d=>{
  const meta=d.requisito.nivel,[en,es]=nomesNivel[d.id];
  return {id:d.id,categoria:'nivel',raridade:'comum',raridadePendente:true,sprite:d.id,fonte:'estatistica',
    nome:{'pt-BR':d.nome,en,es},
    descricao:{'pt-BR':d.descricao,en:'Reach level '+meta+' with the character.',es:'Alcanza el nivel '+meta+' con el personaje.'},
    medir:p=>p.estatisticas?.nivel>=meta?meta:0,niveis:[{meta}]};
});
export const cruzouMarcoNivel=(anterior,atual)=>definicoesNivel.some(d=>anterior<d.niveis[0].meta && atual>=d.niveis[0].meta);

const pastaServico='/assets/condecoracoes/01-tempo-de-servico/';
const fundadorServico=manifestoServico.medalhas.find(d=>d.id==='service_founder');
const nomesServico={
  service_3_months:['3 months of service','3 meses de servicio'],
  service_6_months:['6 months of service','6 meses de servicio'],
  service_1_year:['1-year veteran','Veterano de 1 año'],
  service_2_years:['2-year veteran','Veterano de 2 años'],
  service_3_years:['3-year veteran','Veterano de 3 años'],
  service_5_years:['5-year legend','Leyenda de 5 años'],
  service_10_years:['Immortal Warrior · 10 years','Guerrero Inmortal · 10 años'],
};
const grausServico=manifestoServico.medalhas.filter(d=>d.requisito.tipo==='idade_personagem_meses').map(d=>{
  const meta=d.requisito.meses, [en,es]=nomesServico[d.id];
  return { id:d.id, meta, nome:{'pt-BR':d.nome,en,es}, sprite:pastaServico+d.arquivo,
    descricao:{'pt-BR':d.descricao,en:'Complete '+meta+' months since character creation.',es:'Completa '+meta+' meses desde la creación del personaje.'} };
});

export const CATEGORIAS_CONDECORACOES = Object.freeze([
  'servico','fundacao','nivel','mobs','chefes','world-boss','eventos-coletivos',SALA_DO_TEMPO_ID,'invasoes-planetarias','esferas-do-dragao','fendas-dimensionais',
  'eventos-individuais','exploracao','bestiario','transformacoes','missoes','colecionaveis','pvp','guildas','sazonais','frequencia-diaria',
]);
export const RARIDADES_CONDECORACOES = Object.freeze(['comum','incomum','rara','epica','lendaria']);
export const ASSETS_CONDECORACOES = Object.freeze({ servico:null, fundador:pastaServico+fundadorServico.arquivo, evento:null, daily:null,
  ...Object.fromEntries(manifestoNivel.medalhas.map(d=>[d.id,pastaNivel+d.arquivo])),
  ...Object.fromEntries(manifestoCacador.medalhas.map(d=>[d.id,pastaCacador+d.arquivo])),
  ...Object.fromEntries(manifestoChefesRaros.medalhas.map(d=>[d.id,pastaChefesRaros+d.arquivo])),
  ...Object.fromEntries(manifestoWorldBoss.medalhas.map(d=>[d.id,pastaWorldBoss+d.arquivo])),
  ...Object.fromEntries(manifestoSalaDoTempo.medals.map(d=>[d.id,pastaSalaDoTempo+d.asset])),
  ...Object.fromEntries(manifestoInvasoes.medals.map(d=>[d.id,pastaInvasoes+d.asset])),
  ...Object.fromEntries(manifestoEsferas.medals.map(d=>[d.id,pastaEsferas+d.asset])),
  ...Object.fromEntries(manifestoFendas.medalhas.map(d=>[d.id,pastaFendas+d.asset])) });
export const MARCOS_SERVICO = Object.freeze(grausServico.map(d=>d.meta));
export const MAX_DESTAQUES = 8;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const texto = valor => typeof valor === 'string' ? Boolean(valor.trim()) : Boolean(valor?.['pt-BR']?.trim?.());

export function registrarCondecoracoes(adicionais=[], assets={}, especiesWorldBoss=new Set(), salaDoTempoHabilitada=false) {
  const sprites={...ASSETS_CONDECORACOES,...assets};
  const registro = new Map();
  const base = [
    { id:'tempo-de-servico', categoria:'servico', raridade:'comum', sprite:'servico', fonte:'servico',
      nome:{'pt-BR':'Tempo de serviço',en:'Years of service',es:'Tiempo de servicio'},
      descricao:{'pt-BR':'Idade do personagem desde a criação.',en:'Age of the character since creation.',es:'Edad del personaje desde su creación.'},
      niveis:grausServico },
    { id:'fundador', categoria:'fundacao', raridade:'lendaria', sprite:'fundador', fonte:'fundacao',
      nome:{'pt-BR':'Fundador',en:'Founder',es:'Fundador'},
      descricao:{'pt-BR':'Criou o personagem durante a janela de fundação.',en:'Created the character during the founding period.',es:'Creó el personaje durante el período de fundación.'},
      disponibilidade:'limitada', habilitada:false, niveis:[{meta:1}] },
    { id:'frequencia-diaria',categoria:'frequencia-diaria',raridade:'comum',sprite:'daily',fonte:'estatistica',
      nome:{'pt-BR':'Frequência Diária',en:'Daily Streak',es:'Racha diaria'},
      descricao:{'pt-BR':'Maior sequência de resgates diários da conta.',en:'Longest daily claim streak on the account.',es:'Mayor racha de recompensas diarias de la cuenta.'},
      medir:pessoa=>pessoa.estatisticas?.frequenciaDiaria??0,niveis:DAILY_REWARD.condecoracoes.map(meta=>({meta})) },
  ];
  for (const dados of [...base,...definicoesNivel,...definicoesCacador,...definicoesChefesRaros,...definicoesWorldBoss(especiesWorldBoss),...definicoesSalaDoTempo(salaDoTempoHabilitada),...definicoesInvasoes,...definicoesEsferas,...definicoesFendas,...adicionais]) {
    const d={disponibilidade:'permanente',habilitada:true,requisitos:[],...dados};
    const conhecida=registro.has(d.id) && d.id!=='fundador';
    if (!idValido(d.id) || conhecida || !texto(d.nome) || !texto(d.descricao)
      || !CATEGORIAS_CONDECORACOES.includes(d.categoria) || !RARIDADES_CONDECORACOES.includes(d.raridade)
      || !Object.hasOwn(sprites,d.sprite) || !['servico','fundacao','evento','estatistica','pendente','colecao-world-boss'].includes(d.fonte)
      || !['permanente','limitada'].includes(d.disponibilidade) || typeof d.habilitada!=='boolean'
      || !Array.isArray(d.requisitos) || !d.requisitos.every(texto)
      || !Array.isArray(d.niveis) || !d.niveis.length && !['pendente','colecao-world-boss'].includes(d.fonte) || d.niveis.some((n,i)=>!inteiro(n?.meta,(d.niveis[i-1]?.meta??0)+1))
      || d.condicao!=null && typeof d.condicao!=='function'
      || d.fonte==='pendente' && d.habilitada
      || d.fonte==='colecao-world-boss' && (!(d.especies instanceof Set) || (d.niveis[0]?.meta??0)!==d.especies.size
        || d.habilitada!==(d.especies.size>0))
      || d.fonte==='estatistica' && typeof d.medir!=='function'
      || d.fonte==='evento' && (!idValido(d.evento) || !['participacao','vitoria','ranking','objetivo','melhor-onda'].includes(d.criterio)
        || d.criterio==='melhor-onda' && d.evento!==SALA_DO_TEMPO_ID
        || d.criterio==='ranking' && !inteiro(d.ate,1,1000) || d.criterio==='objetivo' && !idValido(d.objetivo))
      || d.habilitada && (d.disponibilidade==='limitada' || d.fonte==='fundacao') && (!inteiro(d.desde,1) || !inteiro(d.ateEm,d.desde+1,8.64e15))) {
      throw new Error('Definição de condecoração inválida: '+d.id);
    }
    const sprite=sprites[d.sprite];
    if (sprite!=null && (typeof sprite!=='string' || !/^\/assets\/[a-zA-Z0-9/_-]+\.(png|webp)$/.test(sprite))) throw new Error('Asset de condecoração inválido: '+d.sprite);
    registro.set(d.id,Object.freeze({...d,sprite,niveis:Object.freeze(d.niveis.map(n=>Object.freeze({...n})))}));
  }
  return registro;
}

// O importador legado conhecia apenas a data da importação e usava um identificador hexadecimal de 32 caracteres.
export function criacaoConfiavel(conta, personagem, agora) {
  if (conta?.usuario==='dev' || !uuid.test(personagem?.id ?? '') || !inteiro(conta?.criadoEm,1,agora)
    || !inteiro(personagem?.criadoEm,conta.criadoEm,agora)) return null;
  return personagem.criadoEm;
}
function aniversario(data, meses) {
  const origem = new Date(data), marco = new Date(data);
  marco.setUTCDate(1);
  marco.setUTCMonth(marco.getUTCMonth()+meses);
  const maximo = new Date(Date.UTC(marco.getUTCFullYear(),marco.getUTCMonth()+1,0)).getUTCDate();
  marco.setUTCDate(Math.min(origem.getUTCDate(),maximo));
  return +marco;
}
function mesesCompletos(criacao,agora) {
  if (criacao==null) return 0;
  const de=new Date(criacao), ate=new Date(agora);
  const meses=(ate.getUTCFullYear()-de.getUTCFullYear())*12+ate.getUTCMonth()-de.getUTCMonth();
  return Math.max(0,meses-(agora<aniversario(criacao,meses)?1:0));
}
const novo = ()=>({obtidas:{},destaques:[]});

const especiesDerrotadas=(d,r)=>[...d.especies].filter(id=>Object.hasOwn(r?.evidencias??{},id)).length;

export function atualizarCondecoracao(estado,d,personagem,progresso,agora,evidencia) {
  if (!inteiro(progresso,1) || !idValido(personagem)) return false;
  const atual=estado[personagem]?.obtidas[d.id];
  const anterior=atual?.progresso??0;
  const repetida=evidencia && Object.hasOwn(atual?.evidencias??{},evidencia);
  const total=evidencia ? anterior+(repetida?0:progresso) : progresso;
  // Uma edição futura pode reduzir a lista oficial. A próxima vitória reavalia as espécies já registradas.
  const completouComHistorico=d.fonte==='colecao-world-boss' && repetida && !atual.niveis.length
    && especiesDerrotadas(d,atual)>=d.niveis[0].meta;
  if (total<=anterior && !completouComHistorico) return false;
  const dados=estado[personagem]??=novo();
  const r=dados.obtidas[d.id]??={personagem,progresso:0,niveis:[],evidencias:{}};
  if (evidencia) r.evidencias[evidencia]=true;
  r.progresso=total;
  for (const {meta} of d.niveis.slice(r.niveis.length)) {
    const alcance=d.fonte==='colecao-world-boss'?especiesDerrotadas(d,r):total;
    if (meta>alcance) break;
    r.niveis.push({meta,desbloqueadaEm:agora,progresso:total});
  }
  return true;
}
const disponivel=(d,t)=>d.habilitada && (d.disponibilidade==='permanente' || t>=d.desde && t<d.ateEm);

export function progressoPorPersonagem(registro, pessoa, agora, estado) {
  if (pessoa.godmode || pessoa.teste || pessoa.contaDeTeste) return [];
  const avanços=[];
  for (const d of registro.values()) {
    const criacao=pessoa.criadoEm;
    if (d.fonte==='evento' || d.fonte==='colecao-world-boss' || !disponivel(d,d.fonte==='fundacao'?criacao:agora) || (d.condicao && !d.condicao(pessoa))) continue;
    let meta=0;
    if (d.fonte==='servico' && criacao!=null) {
      meta=d.niveis.filter(n=>agora>=aniversario(criacao,n.meta)).at(-1)?.meta??0;
    } else if (d.fonte==='fundacao' && criacao!=null && criacao>=d.desde && criacao<d.ateEm) meta=1;
    else if (d.fonte==='estatistica') meta=d.medir(pessoa);
    if (inteiro(meta,1) && meta>(estado[pessoa.personagem]?.obtidas[d.id]?.progresso??0)) avanços.push([d,meta]);
  }
  return avanços;
}

export function condecorarEvento(registro,estado,o,p,agora,especieWorldBoss) {
  if (o.teste || p.simulado || p.invalido) return false;
  let mudou=false;
  for (const d of registro.values()) {
    if(d.fonte==='colecao-world-boss') {
      if(d.habilitada && p.saiu==null && o.resultado==='COMPLETED' && d.especies.has(especieWorldBoss)
        && atualizarCondecoracao(estado,d,p.personagem,1,agora,especieWorldBoss)) mudou=true;
      continue;
    }
    if (d.fonte!=='evento' || d.evento!==o.definicao || !disponivel(d,agora) || (d.condicao && !d.condicao({ocorrencia:o,participante:p}))) continue;
    if(d.criterio==='melhor-onda') {
      if (atualizarCondecoracao(estado,d,p.personagem,ondasConcluidas(p),agora)) mudou=true;
      continue;
    }
    const qualificado={
      participacao:true, vitoria:o.resultado==='COMPLETED',
      ranking:p.colocacao<=d.ate, objetivo:p.objetivos.includes(d.objetivo),
    }[d.criterio];
    if (qualificado && atualizarCondecoracao(estado,d,p.personagem,1,agora,o.id)) mudou=true;
  }
  return mudou;
}

export function destaqueObtido(dados,id) {
  if (id==='service_founder') return Boolean(dados?.obtidas?.fundador?.niveis?.length);
  const grau=grausServico.find(g=>g.id===id);
  return grau ? Boolean(dados?.obtidas?.['tempo-de-servico']?.niveis?.some(n=>n.meta===grau.meta))
    : Boolean(dados?.obtidas?.[id]?.niveis?.length);
}

export function listarCondecoracoes(registro,estado,id,criacao,agora) {
  const dados=estado[id]??novo();
  return {ok:true,criacaoConhecida:criacao!=null,destaques:dados.destaques,colecao:[...registro.values()].filter(d=>d.habilitada || d.categoria===SALA_DO_TEMPO_ID || ['pendente','colecao-world-boss'].includes(d.fonte) || d.id==='fundador' || dados.obtidas[d.id]?.niveis.length).map(d=>{
    const r=dados.obtidas[d.id];
    return {id:d.id,idArte:d.id==='fundador'?fundadorServico.id:undefined,habilitada:d.habilitada,nome:d.nome,descricao:d.descricao,categoria:d.categoria,raridade:d.raridade,raridadePendente:d.raridadePendente===true,estagio:d.estagio,sprite:d.sprite,
      requisitos:d.requisitos,fonte:d.fonte,niveis:d.niveis,
      progresso:d.fonte==='colecao-world-boss'?especiesDerrotadas(d,r):Math.max(r?.progresso??0,d.fonte==='servico'?mesesCompletos(criacao,agora):0),obtidas:r?.niveis??[]};
  })};
}
