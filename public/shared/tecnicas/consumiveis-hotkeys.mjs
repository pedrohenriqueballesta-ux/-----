import {CONFIG} from '../nucleo/config.mjs';
import {consumivelPremium} from '../sistemas/itens-premium.mjs';
import {CONSUMIVEIS_LOOT} from './consumiveis-loot.mjs';
// Comida comum (pedido de 29/12/2026): cresce com o nível só até CONFIG.foodHealMaximo de vida por segundo (perto do nível 50). Sem o
// teto, 12 zeni curavam mais que a vida por segundo de qualquer set. Valor PROVISÓRIO.
export const curaComidaComum = stats => Math.min(CONFIG.foodHealMaximo, CONFIG.foodHealPerSecond * (stats?.healing ?? 1));
export const efeitoComida = p => p.foodId && p.foodId !== 'food'
  ? CONSUMIVEIS_LOOT[p.foodId] : { hpPorSegundo: curaComidaComum(p.stats), kiPorSegundo: 0 };
// Se só um recurso estiver baixo, preserve as carnes que recuperam os dois.
const COMIDAS_VIDA = ['food', 'carne-dinossauro'];
const COMIDAS_KI = ['fruta-namek'];
const COMIDAS_MISTAS = {
  hp: ['carne-porunga', 'carne-oozaru'],
  ki: ['carne-oozaru', 'carne-porunga']
};

// Todas as comidas que a comida automática pode usar ('food' é a comida comum).
export const COMIDAS = Object.freeze(['food', ...Object.keys(CONSUMIVEIS_LOOT).filter(id => CONSUMIVEIS_LOOT[id].tipo === 'comida')]);
export const comidaValida = id => typeof id === 'string' && COMIDAS.includes(id);

// Com HP ou Ki baixo, come a comida escolhida pelo jogador na aba Consumíveis (20/12/2026). Sem escolha, ou se
// ela acabou na mochila, a ordem automática decide (decisão: "passa para outra" e avisa).
export function escolherComidaAutomatica(p) {
  const hp = p.hp / p.stats.hp, ki = p.ki / p.stats.ki;
  const faltaHp = hp <= CONFIG.autoFoodLimiteHp, faltaKi = ki <= CONFIG.autoFoodLimiteKi;
  if (!faltaHp && !faltaKi) return null;
  if (comidaValida(p.comidaEscolhida) && p.inventory[p.comidaEscolhida] > 0) return p.comidaEscolhida;

  const priorizarHp = faltaHp && (!faltaKi || hp <= ki);
  const principal = priorizarHp ? COMIDAS_VIDA : COMIDAS_KI;
  const secundaria = priorizarHp ? COMIDAS_KI : COMIDAS_VIDA;
  const mistas = COMIDAS_MISTAS[priorizarHp ? 'hp' : 'ki'];
  const ordem = faltaHp && faltaKi ? [...mistas, ...principal, ...secundaria] : [...principal, ...mistas];
  return ordem.find(id => p.inventory[id] > 0) ?? null;
}
export const consumivelValido=id=>Object.hasOwn(CONSUMIVEIS_LOOT,id)||consumivelPremium(id)||['food','ki',...CONFIG.seedPotencies.map(n=>'seed'+n)].includes(id);
export function hotkeysConsumiveisValidas(valor,semente=15){return Object.fromEntries([7,8].map(n=>[n,valor?.[n]===null?null:consumivelValido(valor?.[n])?valor[n]:n===7?'seed'+(CONFIG.seedPotencies.includes(semente)?semente:15):'ki']));}
export function acaoConsumivel(id){return id==='food'?{type:'food'}:id==='ki'?{type:'potion'}:(Object.hasOwn(CONSUMIVEIS_LOOT,id)||consumivelPremium(id))?{type:'usarConsumivel',item:id}:consumivelValido(id)?{type:'seed',potency:Number(id.slice(4))}:null;}
