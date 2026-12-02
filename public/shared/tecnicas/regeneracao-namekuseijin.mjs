export const REGENERACAO_NAMEKUSEIJIN = Object.freeze({
  id:'regeneracaoNamekuseijin', nome:'Regeneração Namekuseijin', nivel:250,
  ki:.14, cura:.30, recarga:12, pulso:.7, pose:1.6, limiteAuto:.60,
  imagem:'/assets/skills/piccolo/regeneracao_rgba.png',
  icone:'/assets/skills/piccolo/piccolo_regeneracao_namekuseijin.png'
});
export const custoRegeneracaoNamekuseijin = kiMaximo => Math.ceil(kiMaximo * REGENERACAO_NAMEKUSEIJIN.ki);
