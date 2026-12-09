import { TIPOS_CHEFE } from './recompensas-mobs.mjs';
import { restaurarAbatesBestiario, metaDrops } from './progresso-bestiario.mjs';

export function abatesCacadorDoSave(save) {
  if (Number.isSafeInteger(save?.abatesCacador) && save.abatesCacador>=0) return save.abatesCacador;
  // O Bestiário só guarda o mínimo confirmado para abrir os drops. O total antigo
  // de kills mistura monstros, chefes e abates feitos em God Mode.
  return Object.entries(restaurarAbatesBestiario(save?.bestiarioAbates)).reduce((total,[chave,quantidade])=>{
    const tipo=chave.split(':')[1];
    return TIPOS_CHEFE.has(tipo)?total:total+Math.min(quantidade,metaDrops({type:tipo}));
  },0);
}

export function registrarAbateCacador(p,mob) {
  if (!mob.area || mob.teste || mob.raro || TIPOS_CHEFE.has(mob.type) || p.godmode || p.abatesCacador>=Number.MAX_SAFE_INTEGER) return false;
  p.abatesCacador++;
  return true;
}
