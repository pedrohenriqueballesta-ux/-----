import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { formasDaVocacao } from '../public/shared/tecnicas/formas.mjs';
import { poderCombate } from '../public/shared/sistemas/perfil.mjs';
import { vocacaoDoPersonagem } from '../public/shared/sistemas/vocacoes.mjs';

export function medalhasPublicas(perfil, mostrarPrevia) {
  const porId=new Map();
  for (const d of perfil.colecao) {
    const obtidas=d.obtidas.filter(m=>mostrarPrevia||!m.previa);
    if (!obtidas.length) continue;
    const ultima=obtidas.at(-1);
    const medalha=(arte, obtida)=>({
      id:arte.idArte??arte.id,nome:arte.nome,sprite:arte.sprite??null,raridade:d.raridade,previa:obtida.previa===true,
    });
    const grau=d.niveis.find(n=>n.meta===ultima.meta && n.id);
    const principal=medalha(grau??d,ultima);
    porId.set(d.id,principal);
    porId.set(principal.id,principal);
    for (const n of d.niveis) {
      const obtida=obtidas.find(m=>m.meta===n.meta);
      if (n.id && obtida) porId.set(n.id,medalha(n,obtida));
    }
  }
  const destaques=new Map();
  for (const id of perfil.destaques) {
    const medalha=porId.get(id);
    if (medalha) destaques.set(medalha.id,medalha);
  }
  return [...destaques.values()].slice(0,8);
}

export function perfilPublicoServidor(id,{contas,sessions,stored,eventos,solicitante}) {
  if (typeof id!=='string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) return {ok:false};
  const online=[...sessions.values()].find(p=>p.mercadoId===id && p.connected);
  let save, personagem;
  for (const conta of contas.values()) {
    const c=conta.personagens.find(c=>c.save.mercadoId===id);
    if (c) { save=c.save; personagem=c.id; break; }
  }
  save ??= Object.entries(stored).find(([chave,p])=>!chave.startsWith('__') && p?.mercadoId===id)?.[1];
  const p=online??save;
  if (!p || p.godmode || typeof p.name!=='string') return {ok:false};
  const vocacao=vocacaoDoPersonagem(p).id, nivel=Math.max(1,Math.trunc(Number(p.levelReal??p.level)||1));
  const atributos=statsFor(nivel,vocacao);
  const forma=formasDaVocacao(vocacao).find(f=>f.forma===online?.forma && f.nivel<=nivel)?.forma??'base';
  const skin=vocacao==='goku' && p.skin==='natalino'?'natalino':'base';
  // A resposta pública só usa atributos de base e os destaques escolhidos pelo personagem.
  return {
    ok:true,nome:p.name,vocacao,nivel,aparencia:{forma,skin},
    atributos:{hp:atributos.hp,ataque:atributos.attack,defesa:atributos.defense,poder:poderCombate(atributos)},
    abates:{mobs:Math.max(0,Number(p.kills)||0),chefes:Math.max(0,Number(p.bossKills)||0)},
    medalhas:personagem?medalhasPublicas(eventos.perfil({personagem},'listar'),solicitante===personagem):[],
  };
}
