export const MODALIDADES = ['individual', 'publico', 'cooperativo', 'competitivo', 'global'];
export const CONTRIBUICOES = ['dano', 'cura', 'absorvido', 'abates', 'objetivos', 'recursos', 'atividade'];
export const PREMIOS = ['xp', 'zeni', 'item', 'equipamento', 'consumivel', 'bau', 'material', 'titulo', 'cosmetico', 'montaria', 'fichas'];
export const CRITERIOS = ['participacao', 'faixa', 'ranking', 'objetivo', 'primeira', 'vitoria'];
export const idValido = id => typeof id === 'string' && !Object.hasOwn(Object.prototype,id) && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(id);
export const inteiro = (v, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= min && v <= max;

export function registrarEventos(definicoes) {
  const registro = new Map();
  for (const dados of definicoes) {
    const d = {
      min:1, max:1, anuncioMs:0, aberturaMs:0, desconexao:'retomar', prazoReconexaoMs:60_000,
      agenda:{tipo:'manual'}, requisitos:[], pesos:{objetivos:1}, limites:{}, contribuicaoMinima:1, recompensas:[],
      ...dados,
    };
    if (d.recompensas?.some(r=>r.premios?.some(p=>p.tipo==='medalhas'))) {
      d.recompensas=d.recompensas.map(r=>({...r,premios:r.premios.map(p=>p.tipo==='medalhas'?{...p,tipo:'fichas'}:p)}));
    }
    const erro = campo => { throw new Error('Definição de evento ' + d.id + ' inválida em ' + campo); };
    if (!idValido(d.id) || registro.has(d.id)) erro('id');
    if (!idValido(d.categoria) || !MODALIDADES.includes(d.modalidade)) erro('categoria ou modalidade');
    const texto = v => typeof v === 'string' && Boolean(v.trim());
    for (const campo of ['nome', 'descricao']) if (!(texto(d[campo]) || texto(d[campo]?.['pt-BR']))) erro(campo);
    if (!Array.isArray(d.requisitos) || !d.requisitos.every(v=>texto(v) || texto(v?.['pt-BR']))) erro('requisitos');
    if (d.icone != null && (typeof d.icone !== 'string' || !/^\/assets\/[a-zA-Z0-9/_-]+\.(png|webp|gif)$/.test(d.icone))) erro('icone');
    if ((d.planeta != null && !idValido(d.planeta)) || (d.area != null && !idValido(d.area))) erro('local');
    if (d.nivelMin != null && !inteiro(d.nivelMin,1) || d.nivelMax != null && !inteiro(d.nivelMax,d.nivelMin ?? 1)) erro('nível');
    if (!inteiro(d.min,1,1000) || !inteiro(d.max,d.min,1000) || (d.modalidade === 'individual' && d.max !== 1)) erro('lotação');
    if (!inteiro(d.duracaoMs,1000,86_400_000) || !inteiro(d.aberturaMs,0,604_800_000) || !inteiro(d.anuncioMs,d.aberturaMs,604_800_000)
      || (d.avisoFimMs != null && !inteiro(d.avisoFimMs,1,d.duracaoMs-1))) erro('duração e horários');
    if (!['retomar','desistir'].includes(d.desconexao) || !inteiro(d.prazoReconexaoMs,0,d.duracaoMs + 604_800_000)) erro('reconexão');
    if (d.exclusividade != null && !idValido(d.exclusividade)) erro('exclusividade');
    if (!['manual','mundo','diario','semanal','mensal','aleatorio','sazonal'].includes(d.agenda?.tipo)) erro('agenda');
    const a = d.agenda;
    if (a.desde != null && !inteiro(a.desde,0,8.64e15) || a.ate != null && !inteiro(a.ate,a.desde ?? 0,8.64e15)) erro('vigência');
    if (['diario','semanal','mensal'].includes(a.tipo) && (!inteiro(a.horaUtc ?? 0,0,23) || !inteiro(a.minutoUtc ?? 0,0,59)
      || !inteiro(a.intervalo ?? 1,1,31))) erro('calendário');
    if (a.tipo === 'semanal' && !inteiro(a.diaSemanaUtc,0,6) || a.tipo === 'mensal' && !inteiro(a.diaMes,1,31)
      || a.tipo === 'aleatorio' && !inteiro(a.intervaloMs,d.duracaoMs + d.aberturaMs,31*86_400_000)
      || a.tipo === 'sazonal' && (!Array.isArray(a.horarios) || !a.horarios.every(h => inteiro(h,0,8.64e15)))) erro('recorrência');
    const metricas = k => CONTRIBUICOES.includes(k) || /^especial-[a-z0-9-]{1,50}$/.test(k);
    if (d.especieColecaoWorldBoss!=null && (d.categoria!=='world-boss' || d.teste || !idValido(d.especieColecaoWorldBoss)
      || typeof d.validarContribuicao!=='function' || typeof d.vitoria!=='function' || !inteiro(dados.contribuicaoMinima,1))) erro('coleção oficial de World Boss');
    if (!inteiro(d.contribuicaoMinima,1) || !Object.entries(d.pesos).every(([k,v]) => metricas(k) && Number.isFinite(v) && v>=0 && v<=10000)
      || !Object.entries(d.limites).every(([k,v]) => metricas(k) && inteiro(v,1,1e9))) erro('contribuição');
    if (d.recompensas.length > 50) erro('recompensas');
    const regras = new Set();
    for (const r of d.recompensas) {
      if (!idValido(r.id) || regras.has(r.id) || !CRITERIOS.includes(r.criterio) || !Array.isArray(r.premios) || !r.premios.length || r.premios.length > 20
        || !r.premios.every(p => PREMIOS.includes(p.tipo) && inteiro(p.quantidade,1,999999) && (['xp','zeni','fichas'].includes(p.tipo) || idValido(p.item)))
        || r.criterio === 'ranking' && !inteiro(r.ate,1,1000)
        || r.criterio === 'faixa' && (!inteiro(r.min,1) || r.max != null && !inteiro(r.max,r.min))
        || r.criterio === 'objetivo' && !idValido(r.objetivo)) erro('recompensas');
      regras.add(r.id);
    }
    for (const k of ['entrada','vitoria','derrota','validarContribuicao','retorno','agrupar']) if (d[k] != null && typeof d[k] !== 'function') erro(k);
    registro.set(d.id, Object.freeze(d));
  }
  return registro;
}
