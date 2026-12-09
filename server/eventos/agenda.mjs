import { createHash } from 'node:crypto';

const DIA = 86_400_000;
const EPOCA_SEMANA = Date.UTC(1970,0,4);
const modulo = (n, d) => ((n % d) + d) % d;

// Recalcula a ocorrência a partir da janela UTC. Uma reinicialização nunca sorteia outra hora para a mesma janela.
export function horariosDoEvento(d, agora) {
  const a = d.agenda;
  const de = Math.max(a.desde ?? 0, agora - d.duracaoMs);
  const ate = a.ate ?? Infinity;
  if (ate < de || ['manual','mundo'].includes(a.tipo)) return [];
  if (a.tipo === 'sazonal') return [...new Set(a.horarios)].filter(h => h >= de && h <= ate).sort((x,y)=>x-y).slice(0,2);
  const candidatos = [];
  const adicionar = h => { if (h >= de && h <= ate) candidatos.push(h); };
  const intervalo = a.intervalo ?? 1;
  const hora = ((a.horaUtc ?? 0) * 60 + (a.minutoUtc ?? 0)) * 60_000;
  if (a.tipo === 'mensal') {
    const dataDe = new Date(de);
    const mesInicial = (dataDe.getUTCFullYear() - 1970) * 12 + dataDe.getUTCMonth();
    for (let n=mesInicial-modulo(mesInicial,intervalo); candidatos.length<2 && n<=mesInicial+8*intervalo; n+=intervalo) {
      const h = Date.UTC(1970+Math.floor(n/12),modulo(n,12),a.diaMes);
      if (new Date(h).getUTCDate()===a.diaMes) adicionar(h+hora);
    }
  } else {
    const largura = a.tipo==='aleatorio' ? a.intervaloMs : (a.tipo==='semanal'?7:1)*intervalo*DIA;
    const ancora = a.tipo==='semanal' ? EPOCA_SEMANA + a.diaSemanaUtc * DIA : (a.tipo==='diario' ? Math.floor((a.desde??0)/DIA)*DIA : a.desde??0);
    const bloco = Math.floor((de-ancora)/largura);
    for (let n=bloco; n<=bloco+2 && candidatos.length<2; n++) {
      const deslocamento = a.tipo==='aleatorio'
        ? createHash('sha256').update(d.id+':'+n).digest().readUInt32BE(0) % (largura-d.duracaoMs-d.aberturaMs+1)
        : hora;
      adicionar(ancora+n*largura+deslocamento);
    }
  }
  return candidatos;
}
