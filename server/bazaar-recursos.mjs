import { dadosDaFicha } from './comunidade-portal.mjs';
import { ITENS_NEGOCIAVEIS } from '../public/shared/sistemas/itens-negociaveis.mjs';
import { formasDaVocacao } from '../public/shared/tecnicas/formas.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { restaurarProficiencia } from '../public/shared/sistemas/proficiencia.mjs';
import { vincularPasseConta } from '../public/shared/sistemas/battle-pass.mjs';
import { vincularDailyReward } from '../public/shared/sistemas/daily-reward.mjs';
import { totaisDoDeposito } from '../public/shared/sistemas/deposito.mjs';
import { listarMissoes, restaurarMissoes } from '../public/shared/sistemas/missoes.mjs';
import { restaurarSagaCell } from '../public/shared/sistemas/saga-cell.mjs';
import { restaurarSagaAndroides } from '../public/shared/sistemas/saga-androides.mjs';
import { destaqueObtido } from './eventos/condecoracoes.mjs';

const diaria = 'frequencia-diaria';
const descrever = (id, quantidade) => {
  const item = Object.hasOwn(ITENS_NEGOCIAVEIS, id) && ITENS_NEGOCIAVEIS[id];
  return { nome: item?.nome ?? id, icone: item?.icone ?? null, quantidade };
};

export function fotografiaBazaar(c, eventos) {
  const p = c.save;
  const { nome, vocacao, vocacaoNome, nivel, xp, skills, proficiencias, medalhas, valores } = dadosDaFicha(p, c, {
    perfil: () => {
      const perfil = eventos.perfil({ personagem: c.id, criadoEm: c.criadoEm }, 'listar');
      return { ...perfil, colecao: perfil.colecao.filter(m => m.id !== diaria) };
    }
  });
  const attrs = statsFor(nivel, vocacao, p.equipamentos ?? {}, 0, p.treinamento, restaurarProficiencia(p.proficiencia));
  const montaria = p.montaria === 'nimbus' ? 'Nimbus' : null;
  const progressoMissoes = restaurarMissoes(p.missoes);
  const missoes = listarMissoes({
    ...p, level: nivel, vocacao, missoes: progressoMissoes,
    sagaCell: restaurarSagaCell(p.sagaCell), sagaAndroides: restaurarSagaAndroides(p.sagaAndroides, progressoMissoes)
  }).filter(m => ['concluida', 'resgatada', 'andamento', 'em-andamento', 'emAndamento'].includes(m.estado) || m.atual > 0)
    .map(m => ({ nome: m.titulo ?? m.nome, estado: m.estado, atual: m.atual ?? null, meta: m.meta ?? null }));
  return {
    nome, vocacao, vocacaoNome, nivel, xp, skills, proficiencias, medalhas, criadoEm: c.criadoEm ?? null,
    aparencia: { forma: 'base', skin: 'base' }, online: false, transformacao: null, guilda: null,
    formas: formasDaVocacao(vocacao).filter(f => nivel >= f.nivel).map(f => f.nome),
    equipamentos: Object.values(p.equipamentos ?? {}).filter(Boolean).map(id => descrever(id, 1)),
    inventario: Object.entries(p.inventory ?? {}).filter(([, qtd]) => qtd > 0).map(([id, qtd]) => descrever(id, qtd)),
    deposito: Object.entries(totaisDoDeposito(p.deposito)).map(([id, qtd]) => descrever(id, qtd)),
    entregas: Object.entries(p.entregasPremium ?? {}).filter(([, qtd]) => qtd > 0).map(([id, qtd]) => descrever(id, qtd)),
    montarias: ['Nimbus'], montaria, mortes: [], posicoes: [], missoes,
    progresso: { bestiario: valores.bestiario, bosstiario: valores.bosstiario, treino: Object.values(p.treinamento?.ranks ?? {}).reduce((n, v) => n + v, 0) },
    atributos: { vida: attrs.hp, ki: attrs.ki, ataque: attrs.attack, defesa: attrs.defense },
    zeni: p.zeni ?? 0
  };
}

export function separarRecursosDaConta(alterar, vendedor, c, eventos) {
  // Materializa os legados no vendedor antes de remover a cópia usada pelas migrações.
  if (!vendedor.battlePass) {
    const copia = { personagens: vendedor.personagens };
    vincularPasseConta(copia, { battlePass: c.save.battlePass });
    alterar(vendedor, 'battlePass', copia.battlePass);
  }
  if (!vendedor.dailyReward) {
    const copia = { personagens: vendedor.personagens };
    vincularDailyReward(copia, {});
    alterar(vendedor, 'dailyReward', copia.dailyReward);
  }
  alterar(c, 'save', { ...c.save, battlePass: undefined, skin: 'base',
    ...(c.save.montaria === 'nimbus-vip' && { montaria: null }),
    ...(c.save.montariaPreferida === 'nimbus-vip' && { montariaPreferida: 'nimbus' }),
    ...(c.save.missoes && { missoes: { ...c.save.missoes, ultimoResgateDiario: null } }) });
  const dic = eventos.estado.condecoracoes, registro = dic[c.id];
  if (registro?.obtidas[diaria]) {
    alterar(vendedor, 'medalhasBazaarConta', {
      ...vendedor.medalhasBazaarConta, [c.id]: registro.obtidas[diaria]
    });
    const obtidas = { ...registro.obtidas };
    delete obtidas[diaria];
    const reduzido = { ...registro, obtidas };
    reduzido.destaques = registro.destaques.filter(id => destaqueObtido(reduzido, id));
    alterar(dic, c.id, reduzido);
  }
}
