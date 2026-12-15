import { SALA_DO_TEMPO_ID, definirSalaDoTempo, contribuicaoDaOnda } from './sala-do-tempo.mjs';
import { horariosDoEvento } from './agenda.mjs';
import { registrarEventos, idValido, inteiro } from './registro.mjs';
import { distribuirRecompensas, movimentarFichas, rankingDe } from './recompensas.mjs';

import { randomUUID } from 'node:crypto';
import { registrarCondecoracoes, atualizarCondecoracao, condecorarEvento, progressoPorPersonagem, listarCondecoracoes, destaqueObtido, MAX_DESTAQUES } from './condecoracoes.mjs';

export const TRANSICOES = Object.freeze({
  SCHEDULED:['ANNOUNCED','CANCELLED'], ANNOUNCED:['OPEN','CANCELLED'],
  OPEN:['ACTIVE','FAILED','CANCELLED'], ACTIVE:['COMPLETED','FAILED','CANCELLED'],
  COMPLETED:['REWARDING'], FAILED:['REWARDING'], REWARDING:['CLOSED'], CLOSED:[], CANCELLED:[],
});
const vazio = () => ({ versao:1, ocorrencias:{}, recompensas:{}, carteiras:{}, primeiras:{}, condecoracoes:{} });
const finalizado = estado => estado === 'CLOSED' || estado === 'CANCELLED';
const falha = codigo => ({ok:false,codigo});
const objeto = x => x && typeof x==='object' && !Array.isArray(x);
const membros = o => Object.values(o.participantes).filter(p=>p.saiu==null);
const lugarDe = p => ({ planeta:p.planet, area:p.area??null, x:p.x, y:p.y });

export function instanciasLogicas() {
  return {
    reservar(d,o,p) {
      const grupo = d.modalidade==='individual' ? p.personagem : d.agrupar?.(p,o) ?? 'compartilhada';
      if (!idValido(grupo)) return null;
      return { id:o.id+':'+grupo, origem:lugarDe(p) };
    },
    reconectar() { return true; },
    liberar() {},
  };
}

function validarSave(s, registro) {
  if (s === undefined) return;
  const tem = (o, k) => Object.hasOwn(o,k);
  if (s?.versao!==1 || ['ocorrencias','recompensas','carteiras','primeiras'].some(k=>!objeto(s[k])))
    throw new Error('Estado de eventos inválido ou com versão incompatível.');
  const validar = condicao => { if (!condicao) throw new Error('Estado de eventos inválido.'); };
  for (const [id,o] of Object.entries(s.ocorrencias)) {
    validar(objeto(o) && o.id===id && idValido(o.definicao) && tem(TRANSICOES,o.estado) && inteiro(o.inicio,0)
      && inteiro(o.anunciar,0,o.inicio) && inteiro(o.abrir,o.anunciar,o.inicio) && inteiro(o.fim,o.inicio)
      && objeto(o.participantes) && objeto(o.transicoes) && inteiro(o.rev,1));
    if (!finalizado(o.estado) && !registro.has(o.definicao))
      throw new Error('Definição ausente para ocorrência em andamento: '+o.definicao);
    for (const [idPessoa,p] of Object.entries(o.participantes)) {
      validar(objeto(p) && idPessoa===p.personagem && idValido(p.personagem) && idValido(p.conta)
        && objeto(p.bruto) && Object.entries(p.bruto).every(([k,v])=>idValido(k) && inteiro(v,0,1e9))
        && (p.tentativaSala==null || idValido(p.tentativaSala)) && objeto(p.registros) && Array.isArray(p.objetivos) && inteiro(p.entrada,0) && Number.isFinite(p.pontos) && p.pontos>=0 && objeto(p.instancia) && typeof p.instancia.id==='string');
    }
  }
  for (const [id,r] of Object.entries(s.recompensas)) {
    validar(objeto(r) && r.id===id && idValido(r.conta) && idValido(r.personagem) && tem(s.ocorrencias,r.ocorrencia)
      && Array.isArray(r.premios) && r.premios.length>0 && r.premios.every(p=>objeto(p) && idValido(p.tipo) && inteiro(p.quantidade,1,999999))
      && (r.entregueEm===null || inteiro(r.entregueEm,0)));
  }
  if (s.condecoracoes!==undefined) {
    validar(objeto(s.condecoracoes));
    for (const [personagem,dados] of Object.entries(s.condecoracoes)) {
      validar(idValido(personagem) && objeto(dados?.obtidas) && Array.isArray(dados.destaques)
        && dados.destaques.length<=MAX_DESTAQUES && new Set(dados.destaques).size===dados.destaques.length
        && dados.destaques.every(id=>idValido(id) && destaqueObtido(dados,id)));
      for (const [id,r] of Object.entries(dados.obtidas)) validar(idValido(id) && r?.personagem===personagem
        && inteiro(r.progresso,1) && objeto(r.evidencias) && Array.isArray(r.niveis)
        && r.niveis.every((n,i)=>inteiro(n?.meta,(r.niveis[i-1]?.meta??0)+1,r.progresso)
          && inteiro(n?.desbloqueadaEm,0,8.64e15) && inteiro(n.progresso,n.meta,r.progresso)));
    }
  }
  for (const [id,c] of Object.entries(s.carteiras)) {
    validar(idValido(id) && objeto(c) && inteiro(c.saldo,0) && objeto(c.movimentos));
    let saldo=0;
    for (const [idMov,m] of Object.entries(c.movimentos)) {
      validar(objeto(m) && m.id===idMov && Number.isSafeInteger(m.quantidade) && m.quantidade!==0 && inteiro(m.quando,0));
      saldo+=m.quantidade;
    }
    validar(saldo===c.saldo);
  }
}

export class Eventos {
  constructor({ definicoes=[], estado, agora=Date.now, persistir=()=>{}, notificar=()=>{}, instancias, salaDoTempo, condecoracoes=[], assetsCondecoracoes={}, erroAdaptador=()=>{} }={}) {
    if(definicoes.some(d=>d.id===SALA_DO_TEMPO_ID)) throw new Error('Use a configuração autoritativa da Sala do Tempo.');
    const sala=definirSalaDoTempo(salaDoTempo,instancias);
    this.chaveTentativaSala=sala?salaDoTempo.chaveTentativa:null;
    this.registro = registrarEventos(sala?[...definicoes,sala]:definicoes);
    validarSave(estado,this.registro);
    this.estado = structuredClone(estado ?? vazio());
    this.estado.condecoracoes ??= {};
    const especiesWorldBoss=new Set([...this.registro.values()].map(d=>d.especieColecaoWorldBoss).filter(Boolean));
    this.condecoracoes=registrarCondecoracoes(condecoracoes,assetsCondecoracoes,especiesWorldBoss,Boolean(sala));
    this.cacheIndicador=new Map();
    this.revisoesCondecoracoes=new Map();
    for (const r of Object.values(this.estado.recompensas)) for (const premio of r.premios) {
      if (premio.tipo==='medalhas') premio.tipo='fichas';
    }
    this.agora = agora;
    this.persistir = persistir;
    this.notificar = notificar;
    this.instancias = instancias ?? instanciasLogicas();
    this.ativos = new Map();
    this.revisao = 0;
    this.filaAvisos = [];
    this.filaLiberacoes = [];
    this.erroAdaptador = erroAdaptador;
    this.agendados = [];
    this.sujo = false;
    this.reindexar();
    for (const id of this.ativos.keys()) this.desconectar(id);
  }
  reindexar() {
    this.ativos.clear();
    this.agendados=Object.values(this.estado.ocorrencias).filter(o=>!finalizado(o.estado));
    for (const o of this.agendados) {
      if (!['OPEN','ACTIVE'].includes(o.estado)) continue;
      for (const p of membros(o)) if (!p.simulado) this.ativos.set(p.personagem,o.id);
    }
  }
  exportar() { return this.estado; }
  vitoriasBosstiario() {
    const vitorias = new Map();
    for (const o of Object.values(this.estado.ocorrencias)) {
      const definicao = this.registro.get(o.definicao);
      const especie = definicao?.especieColecaoWorldBoss;
      if (!especie || o.teste || o.resultado !== 'COMPLETED' || o.estado !== 'CLOSED') continue;
      for (const p of rankingDe(o)) {
        if (p.pontos < definicao.contribuicaoMinima) continue;
        const porEspecie = vitorias.get(p.personagem) ?? {};
        const id = 'world-boss:' + especie;
        porEspecie[id] = (porEspecie[id] ?? 0) + 1;
        vitorias.set(p.personagem, porEspecie);
      }
    }
    return vitorias;
  }
  gravar() {
    this.persistir();
    this.sujo = false;
    for (const liberar of this.filaLiberacoes.splice(0)) {
      try { liberar(); } catch (e) { this.erroAdaptador(e); }
    }
  }
  mutar(fn) {
    const antes = structuredClone(this.estado), revisao = this.revisao, sujo = this.sujo;
    const conquistasAntes=new Map(this.revisoesCondecoracoes), liberacoesAntes=this.filaLiberacoes.length;
    let r;
    try {
      r = fn();
      if (!r?.ok) return r;
      this.gravar();
    } catch (erro) {
      r?.desfazer?.();
      this.estado = antes;
      this.revisao = revisao;
      this.revisoesCondecoracoes=conquistasAntes;
      this.sujo = sujo;
      this.reindexar();
      this.filaAvisos.length=0;
      this.filaLiberacoes.length=liberacoesAntes;
      throw erro;
    }
    this.revisao++;
    this.cacheIndicador.clear();
    this.reindexar();
    for (const aviso of this.filaAvisos.splice(0)) {
      try { this.notificar(aviso); } catch (e) { this.erroAdaptador(e); }
    }
    r.depois?.();
    return r.valor ?? {ok:true};
  }
  transicao(o, estado, agora, avisar = true) {
    if (!TRANSICOES[o.estado].includes(estado)) throw new Error('Transição de evento inválida.');
    o.estado=estado;
    o.transicoes[estado]=agora;
    o.rev++;
    if (['COMPLETED','FAILED'].includes(estado)) o.resultado=estado;
    if (avisar && ['ANNOUNCED','OPEN','ACTIVE','COMPLETED','FAILED'].includes(estado)) this.filaAvisos.push({tipo:estado,nome:o.nome,teste:o.teste});
  }
  adicionar(d,inicio,chave,agora) {
    const id=d.id+':'+chave;
    if (Object.hasOwn(this.estado.ocorrencias,id)) return null;
    const o={ id, definicao:d.id, nome:d.nome, estado:'SCHEDULED', rev:1, inicio, anunciar:inicio-d.anuncioMs, abrir:inicio-d.aberturaMs, fim:inicio+d.duracaoMs,
      transicoes:{SCHEDULED:agora}, participantes:{}, modalidade:d.modalidade, teste:Boolean(d.teste) };
    this.estado.ocorrencias[id]=o;
    return o;
  }
  agendar(id,{ inicio=this.agora(), chave=String(inicio), origem='manual' }={}) {
    const d=this.registro.get(id);
    if (!d || d.agenda.tipo!==origem || !inteiro(inicio,Math.max(d.anuncioMs,this.agora()-1000),8.64e15-d.duracaoMs) || !idValido(chave)) return falha('agendamento');
    if (this.estado.ocorrencias[id+':'+chave]) return {ok:true,id:id+':'+chave};
    return this.mutar(()=> {
      const o=this.adicionar(d,inicio,chave,this.agora());
      return {ok:true,valor:{ok:true,id:o.id}};
    });
  }
  conflito(o,d) {
    return Object.values(this.estado.ocorrencias).some(a=>a!==o && ['OPEN','ACTIVE'].includes(a.estado) &&
      (a.definicao===o.definicao && d.id!==SALA_DO_TEMPO_ID || (d.exclusividade && this.registro.get(a.definicao)?.exclusividade===d.exclusividade)));
  }
  tick(agora=this.agora()) {
    const novos=[];
    for (const d of this.registro.values()) for (const inicio of horariosDoEvento(d,agora)) {
      if (inicio>=d.anuncioMs && !this.estado.ocorrencias[d.id+':'+inicio]) novos.push([d,inicio]);
    }
    const vencidos=this.agendados.filter(o=>this.temMudanca(o,agora));
    if (!novos.length && !vencidos.length && !this.sujo) return;
    if (!novos.length && !vencidos.length) { this.gravar(); return; }
    this.mutar(()=>{
      for (const [d,inicio] of novos) vencidos.push(this.adicionar(d,inicio,String(inicio),agora));
      vencidos.sort((a,b)=>a.inicio-b.inicio || a.id.localeCompare(b.id));
      for (const o of vencidos) this.avancar(o,this.registro.get(o.definicao),agora);
      return {ok:true};
    });
  }
  temMudanca(o,agora) {
    const d=this.registro.get(o.definicao);
    if (o.estado==='ACTIVE') return agora>=o.fim || (d.avisoFimMs && !o.avisoFim && agora>=o.fim-d.avisoFimMs)
      || membros(o).some(p=>p.offlineDesde!=null && agora>=p.offlineDesde+d.prazoReconexaoMs)
      || d.vitoria?.(o) || d.derrota?.(o);
    return agora >= ({ SCHEDULED:o.anunciar, ANNOUNCED:o.abrir, OPEN:o.inicio }[o.estado] ?? 0)
      || membros(o).some(p=>p.offlineDesde!=null && agora>=p.offlineDesde+d.prazoReconexaoMs);
  }
  avancar(o,d,agora) {
    for (const p of membros(o)) if (p.offlineDesde!=null && agora>=p.offlineDesde+d.prazoReconexaoMs) this.liberar(o,d,p,agora);
    if (o.estado==='SCHEDULED' && agora>=o.anunciar) this.transicao(o,'ANNOUNCED',agora,agora<o.inicio);
    if (o.estado==='ANNOUNCED' && agora>=o.abrir) {
      this.transicao(o,this.conflito(o,d)?'CANCELLED':'OPEN',agora,agora<o.inicio);
      if (o.estado==='CANCELLED') o.motivo='conflito';
    }
    if (o.estado==='OPEN' && agora>=o.inicio)
      this.transicao(o,agora>=o.fim || membros(o).filter(p=>p.offlineDesde==null && !p.invalido).length<d.min?'FAILED':'ACTIVE',agora);
    if (o.estado==='ACTIVE') {
      if (d.derrota?.(o)) this.transicao(o,'FAILED',agora);
      else if (d.vitoria?.(o)) this.transicao(o,'COMPLETED',agora);
      else if (agora>=o.fim) this.transicao(o,'FAILED',agora);
      else if (d.avisoFimMs && !o.avisoFim && agora>=o.fim-d.avisoFimMs) {
        o.avisoFim=agora;
        this.filaAvisos.push({tipo:'AVISO_FIM',nome:o.nome,teste:o.teste});
      }
    }
    if (o.estado==='COMPLETED' || o.estado==='FAILED') this.transicao(o,'REWARDING',agora);
    if (o.estado==='REWARDING') {
      if (!o.teste) distribuirRecompensas(this.estado,d,o,agora,p=>{
        if (condecorarEvento(this.condecoracoes,this.estado.condecoracoes,o,p,agora,d.especieColecaoWorldBoss)) this.marcarCondecoracao(p.personagem);
      });
      for (const p of membros(o)) this.liberarInstancia(d,o,p);
      this.transicao(o,'CLOSED',agora);
      const premiados = new Set(Object.values(this.estado.recompensas).filter(r=>r.ocorrencia===o.id).map(r=>r.personagem));
      for (const personagem of premiados) this.filaAvisos.push({tipo:'RECOMPENSA',nome:o.nome,personagem,teste:o.teste});
    }
  }
  liberarInstancia(d,o,p) {
    this.filaLiberacoes.push(()=>this.instancias.liberar(d,o,p,d.retorno?.(p.instancia?.origem,p,o) ?? p.instancia?.origem));
  }
  liberar(o,d,p,agora) {
    this.liberarInstancia(d,o,p);
    p.saiu=agora;
    this.ativos.delete(p.personagem);
    o.rev++;
  }
  elegibilidade(o,p,agora=this.agora()) {
    const d=this.registro.get(o.definicao);
    if (!d || o.teste && !p.teste || o.estado!=='OPEN' || agora>=o.inicio) return 'fechado';
    if (p.godmode || !p.connected || !p.vivo || d.especieColecaoWorldBoss && p.contaDeTeste) return 'personagem';
    if (p.nivel<(d.nivelMin??1) || p.nivel>(d.nivelMax??Infinity)) return 'nivel';
    if (this.ativos.has(p.personagem) || o.participantes[p.personagem]) return 'participando';
    if (membros(o).length>=d.max) return 'lotado';
    if (o.definicao===SALA_DO_TEMPO_ID) {
      if (p.teste || p.contaDeTeste) return 'personagem';
      const chave=this.chaveTentativaSala(p,agora);
      if(!idValido(chave) || Object.values(this.estado.ocorrencias).some(e=>e.definicao===SALA_DO_TEMPO_ID
        && Object.values(e.participantes).some(a=>a.tentativaSala===chave && !a.simulado))) return 'tentativaSala';
    }
    if (d.entrada && !d.entrada(p,o)) return 'requisitos';
    return null;
  }
  entrar(id,p,{simulado=false}={}) {
    const o=this.ocorrencia(id);
    if (!o || o.definicao===SALA_DO_TEMPO_ID && simulado || !idValido(p.personagem) || !idValido(p.conta)) return falha('indisponivel');
    const agora=this.agora(), razao=this.elegibilidade(o,p,agora);
    if (razao) return falha(razao);
    const d=this.registro.get(o.definicao);
    return this.mutar(()=>{
      const instancia=this.instancias.reservar(d,o,p);
      if (!instancia) return falha('instancia');
      o.participantes[p.personagem]={ personagem:p.personagem, conta:p.conta, nome:p.name,
        entrada:agora, instancia, simulado, bruto:{}, pontos:0, objetivos:[], registros:{}, offlineDesde:null };
      if(o.definicao===SALA_DO_TEMPO_ID) o.participantes[p.personagem].tentativaSala=this.chaveTentativaSala(p,agora);
      o.rev++;
      return {ok:true,desfazer:()=>this.instancias.liberar(d,o,o.participantes[p.personagem])};
    });
  }
  sair(id,p) {
    const o=this.ocorrencia(id), participante=o?.participantes[p.personagem];
    if (!participante || participante.conta!==p.conta || participante.saiu || !['OPEN','ACTIVE'].includes(o.estado)) return falha('indisponivel');
    return this.mutar(()=>{this.liberar(o,this.registro.get(o.definicao),participante,this.agora());return {ok:true};});
  }
  desconectar(personagem) {
    const id=this.ativos.get(personagem), o=this.ocorrencia(id), p=o?.participantes[personagem];
    if (!p || p.offlineDesde!=null) return;
    const d=this.registro.get(o.definicao), agora=this.agora();
    if(d.desconexao==='desistir') this.liberar(o,d,p,agora);
    else p.offlineDesde=agora;
    this.sujo=true;
  }
  reconectar(personagem) {
    const id=this.ativos.get(personagem), o=this.ocorrencia(id), p=o?.participantes[personagem];
    if (!p || p.offlineDesde==null) return;
    const d=this.registro.get(o.definicao), agora=this.agora();
    if (agora>=p.offlineDesde+d.prazoReconexaoMs || agora>=o.fim) this.liberar(o,d,p,agora);
    else if (this.instancias.reconectar(d,o,p)) p.offlineDesde=null;
    this.sujo=true;
  }
  cancelar(id) {
    const o=this.ocorrencia(id);
    if (!o || !TRANSICOES[o.estado]?.includes('CANCELLED')) return falha('indisponivel');
    return this.mutar(()=>{
      for(const p of membros(o)) this.liberar(o,this.registro.get(o.definicao),p,this.agora());
      this.transicao(o,'CANCELLED',this.agora());
      return {ok:true};
    });
  }
  registrarOndaSalaDoTempo(dados) {
    if(this.ocorrencia(dados.ocorrencia)?.definicao!==SALA_DO_TEMPO_ID) return false;
    const contribuicao=contribuicaoDaOnda(dados);
    return contribuicao!==null && this.contribuir(contribuicao);
  }
  registrarMorteSalaDoTempo({ocorrencia,personagem,instancia}) {
    const o=this.ocorrencia(ocorrencia), p=o?.participantes[personagem], agora=this.agora();
    if(o?.definicao!==SALA_DO_TEMPO_ID || o.estado!=='ACTIVE' || agora>=o.fim
      || !p || p.saiu!=null || p.invalido || p.instancia.id!==instancia) return false;
    return this.mutar(()=>{
      this.transicao(o,'FAILED',agora);
      this.avancar(o,this.registro.get(o.definicao),agora);
      return {ok:true,valor:true};
    });
  }
  contribuir({ ocorrencia, personagem, tipo, id, valor, contexto, objetivo }) {
    const o=this.ocorrencia(ocorrencia), p=o?.participantes[personagem];
    if (!o || o.estado!=='ACTIVE' || this.agora()>=o.fim || !p || p.invalido || p.saiu!=null || p.offlineDesde!=null || !idValido(id)) return false;
    if (contexto?.instancia!=null && contexto.instancia!==p.instancia.id) return false;
    const d=this.registro.get(o.definicao);
    if (!Object.hasOwn(d.pesos,tipo) || Object.hasOwn(p.registros,id) || !inteiro(valor,1,1e9)
      || !d.validarContribuicao?.({o,p,tipo,valor,contexto,objetivo})) return false;
    const antes=p.bruto[tipo]??0;
    if (tipo==='objetivos' && objetivo!=null && (!idValido(objetivo) || p.objetivos.includes(objetivo))) return false;
    const total=Math.min(d.limites[tipo]??1e9,antes+valor);
    if (total===antes) return false;
    p.registros[id]=true;
    p.bruto[tipo]=total;
    p.pontos=Object.entries(p.bruto).reduce((pontos,[nome,valor])=>pontos+(nome==='atividade'?0:valor*d.pesos[nome]),0);
    if (tipo==='objetivos' && idValido(objetivo) && !p.objetivos.includes(objetivo)) p.objetivos.push(objetivo);
    o.rev++;
    this.sujo=true;
    return true;
  }
  resgatar(id,p,entregar) {
    const r=Object.hasOwn(this.estado.recompensas,id) ? this.estado.recompensas[id] : null;
    if (!r || r.conta!==p.conta || r.personagem!==p.personagem || !p.connected || p.godmode || this.ocorrencia(r.ocorrencia)?.teste) return falha('indisponivel');
    if (r.entregueEm!==null) return {ok:true,repetido:true};
    return this.mutar(()=>{
      const operacao=entregar(r.premios.filter(x=>x.tipo!=='fichas'));
      if (!operacao.ok) return operacao;
      const agora=this.agora(), quantidade=r.premios.reduce((saldo,x)=>saldo+(x.tipo==='fichas'?x.quantidade:0),0);
      if (quantidade && !movimentarFichas(this.estado,{conta:p.conta,id:r.id,quantidade,motivo:'recompensa',agora})) return falha('fichas');
      try {
        operacao.aplicar?.();
        const pessoa=operacao.pessoaAposEntrega?.();
        if (pessoa) this.aplicarCondecoracoes(pessoa,agora);
      } catch (erro) { operacao.desfazer?.(); throw erro; }
      r.entregueEm=agora;
      return {ok:true,desfazer:operacao.desfazer,depois:()=>{},valor:{ok:true}};
    });
  }
  ocorrencia(id) {
    return typeof id==='string' && Object.hasOwn(this.estado.ocorrencias,id) ? this.estado.ocorrencias[id] : null;
  }
  invalidarParticipacao(personagem) {
    const o=this.ocorrencia(this.ativos.get(personagem));
    if (!o) return;
    const p=o.participantes[personagem];
    if (p.invalido) return;
    p.invalido=true;
    o.rev++;
    this.sujo=true;
  }
  registrarCombate({personagem, ocorrencia, dano, abate, contexto}) {
    const id=randomUUID();
    if (dano>0) this.contribuir({ocorrencia,personagem,id,tipo:'dano',valor:Math.ceil(dano),contexto});
    if (abate) this.contribuir({ocorrencia,personagem,id:id+'-abate',tipo:'abates',valor:1,contexto});
  }
  marcarCondecoracao(id) {
    this.revisoesCondecoracoes.set(id,(this.revisoesCondecoracoes.get(id)??0)+1);
  }
  aplicarCondecoracoes(pessoa,agora,mudancas=progressoPorPersonagem(this.condecoracoes,pessoa,agora,this.estado.condecoracoes)) {
    if (!mudancas.length) return;
    for (const [d,meta] of mudancas) atualizarCondecoracao(this.estado.condecoracoes,d,pessoa.personagem,meta,agora);
    this.marcarCondecoracao(pessoa.personagem);
  }
  gravarComCondecoracoes(pessoas,gravar) {
    if (!pessoas.length) return gravar();
    const anterior=this.estado.condecoracoes, revisoes=this.revisoesCondecoracoes;
    this.estado.condecoracoes=structuredClone(anterior);
    this.revisoesCondecoracoes=new Map(revisoes);
    try {
      const agora=this.agora();
      for (const pessoa of pessoas) this.aplicarCondecoracoes(pessoa,agora);
      return gravar();
    } catch (erro) {
      this.estado.condecoracoes=anterior;
      this.revisoesCondecoracoes=revisoes;
      throw erro;
    }
  }
  sincronizarCondecoracoes(pessoa) {
    const agora=this.agora();
    const mudancas=progressoPorPersonagem(this.condecoracoes,pessoa,agora,this.estado.condecoracoes);
    if (!mudancas.length) return;
    this.mutar(()=>{
      this.aplicarCondecoracoes(pessoa,agora,mudancas);
      return {ok:true};
    });
  }
  perfil(pessoa, operacao, ids) {
    const estado=this.estado.condecoracoes, disponiveis=estado[pessoa.personagem]?.obtidas;
    if (!operacao || operacao==='listar') return listarCondecoracoes(this.condecoracoes,estado,pessoa.personagem,pessoa.criadoEm,this.agora());
    if (operacao!=='destacar' || !Array.isArray(ids) || ids.length>MAX_DESTAQUES || new Set(ids).size!==ids.length
      || ids.some(id=>!idValido(id) || !destaqueObtido(estado[pessoa.personagem],id))) return falha('destaques');
    if (!disponiveis && !ids.length) return listarCondecoracoes(this.condecoracoes,estado,pessoa.personagem,pessoa.criadoEm,this.agora());
    return this.mutar(()=>{
      estado[pessoa.personagem].destaques=[...ids];
      return {ok:true,valor:listarCondecoracoes(this.condecoracoes,estado,pessoa.personagem,pessoa.criadoEm,this.agora())};
    });
  }
  indicador(p) {
    const chave=p.personagem+':'+Boolean(p.teste);
    if (this.cacheIndicador.has(chave)) return this.cacheIndicador.get(chave);
    const visivel=o=>o && (!o.teste || p.teste);
    let estado=null, pendentes=0;
    for (const o of this.agendados) {
      if (!visivel(o)) continue;
      if (o.estado==='ACTIVE') { estado='ativo'; break; }
      if (['ANNOUNCED','OPEN'].includes(o.estado)) estado='anunciado';
    }
    for (const r of Object.values(this.estado.recompensas)) {
      if (r.entregueEm===null && r.conta===p.conta && r.personagem===p.personagem && visivel(this.ocorrencia(r.ocorrencia))) pendentes++;
    }
    const indicador={estado,pendentes};
    if (this.cacheIndicador.size>=4096) this.cacheIndicador.delete(this.cacheIndicador.keys().next().value);
    this.cacheIndicador.set(chave,indicador);
    return indicador;
  }
  resumo(p) {
    const visivel=o=> o && (!o.teste || p.teste);
    const ocorrencias=Object.values(this.estado.ocorrencias).filter(visivel);
    const participacoes=ocorrencias.filter(o=>finalizado(o.estado) && o.participantes[p.personagem]?.conta===p.conta);
    const melhor=participacoes.reduce((pos,o)=>Math.min(pos,o.participantes[p.personagem].colocacao??Infinity),Infinity);
    const recompensas=Object.values(this.estado.recompensas).filter(r=>r.conta===p.conta && r.personagem===p.personagem && visivel(this.estado.ocorrencias[r.ocorrencia]));
    return {
      ok:true, agora:this.agora(), revisao:this.revisao, fichas:this.estado.carteiras[p.conta]?.saldo??0,
      indicador: this.indicador(p), estatisticas:{quantidade:participacoes.length,melhor:Number.isFinite(melhor)?melhor:null},
      eventos:ocorrencias.filter(o=>!finalizado(o.estado)).sort((a,b)=>a.inicio-b.inicio).slice(0,100).map(o=>{
        const d=this.registro.get(o.definicao);
        return { id:o.id,nome:o.nome,descricao:d.descricao,icone:d.icone,categoria:d.categoria,modalidade:o.modalidade,estado:o.estado,inicio:o.inicio, fim:o.fim, requisitos:d.requisitos,
          planeta:d.planeta,area:d.area,nivelMin:d.nivelMin,nivelMax:d.nivelMax,min:d.min,max:d.max, participantes:membros(o).length,
          inscrito:Boolean(o.participantes[p.personagem]&&!o.participantes[p.personagem].saiu), elegibilidade:this.elegibilidade(o,p) };
      }),
      historico:participacoes
        .sort((a,b)=>b.inicio-a.inicio).slice(0,50).map(o=>{const m=o.participantes[p.personagem];return {id:o.id,nome:o.nome,estado:o.resultado??o.estado,inicio:o.inicio,pontos:m.pontos,bruto:m.bruto,colocacao:m.colocacao};}),
      recompensas:recompensas.sort((a,b)=>b.criadaEm-a.criadaEm).filter((r,i)=>r.entregueEm===null||i<50).map(r=>({
        id:r.id,nome:this.estado.ocorrencias[r.ocorrencia].nome, premios:r.premios, entregueEm:r.entregueEm,
      })),
    };
  }
  inspecionar() {
    return { definicoes:[...this.registro.keys()], ocorrencias:Object.values(this.estado.ocorrencias).map(o=>({...o,ranking:rankingDe(o)})),
      pendentes:Object.values(this.estado.recompensas).filter(r=>r.entregueEm===null) };
  }
}
