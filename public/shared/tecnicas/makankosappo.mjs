import { KAME } from './kamehameha.mjs';

const pasta = '/assets/skills/piccolo/';
export const MAKANKOSAPPO = Object.freeze({
  id:'makankosappo', nome:'Makankosappo', nivel:75, custo:24, recarga:7,
  carga:.65, velocidade:520, sustentacao:.13, dissipacao:.16, alturaContato:28,
  impactoQuadros:16, impactoQuadro:.04, icone:pasta+'piccolo_makankosappo.png'
});

// O alcance em tiles e o dano evoluem por nível. A arte mantém a mesma espessura.
export const ESTAGIOS_MAKANKOSAPPO = Object.freeze([
  [MAKANKOSAPPO.nivel,6,1.55], [100,8,1.85], [300,10,2.30],
  [500,12,2.90], [900,14,3.60]
].map(([nivel,tiles,dano],i)=>Object.freeze({
  nivel,versao:i+1,alcance:tiles*KAME.tile,dano
})));
export const estagioMakankosappo = nivel => ESTAGIOS_MAKANKOSAPPO.findLast(e => nivel >= e.nivel);

export function entradaDoFeixe(origem, direcao, alvo, raio) {
  const x = alvo.x - origem.x, y = alvo.y - origem.y;
  if (!direcao.x && !direcao.y) return Math.hypot(x,y) <= raio ? 0 : Infinity;
  const projecao = x * direcao.x + y * direcao.y;
  const transversal = x * direcao.y - y * direcao.x;
  const delta = raio * raio - transversal * transversal;
  if (delta < 0 || projecao < -Math.sqrt(delta)) return Infinity;
  return Math.max(0, projecao - Math.sqrt(delta));
}
