// O jogo com a identidade das classes desligada (perfil `normal`), para os testes que conferem a conta exata de uma técnica,
// do treino, da Prey ou da Forja, sem o papel da classe por cima. O papel de cada classe é testado em identidade-classes.test.mjs.
import { Game as Base } from '../public/shared/nucleo/game.mjs';
import { PERFIS_CLASSES } from '../public/shared/sistemas/identidade-classes.mjs';
export * from '../public/shared/nucleo/game.mjs';
export class Game extends Base {
  constructor(...args) { super(...args); this.perfilClasses = PERFIS_CLASSES.normal; }
}
