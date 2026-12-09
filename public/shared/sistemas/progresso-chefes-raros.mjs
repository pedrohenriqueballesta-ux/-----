export function abatesChefesRarosDoSave(save) {
  // O total antigo também registra chefes pessoais e invocações de teste.
  const registrado=save?.abatesChefesRarosHunt;
  return Number.isSafeInteger(registrado) && registrado>=0 ? registrado : 0;
}

export function registrarAbateChefeRaro(p,mob) {
  if (!mob.chefeRaroDeHunt || !mob.raro || mob.dono || mob.teste || mob.invocacaoDeTeste ||
      mob.eventoOcorrenciaId || mob.eventoInstanciaId || mob.worldBoss || p.godmode ||
      p.abatesChefesRarosHunt>=Number.MAX_SAFE_INTEGER) return false;
  p.abatesChefesRarosHunt++;
  return true;
}
