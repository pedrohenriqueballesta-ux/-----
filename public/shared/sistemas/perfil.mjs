import { vendaAutomaticaEmUso } from './venda-automatica.mjs';
import { bonusXpPremium, pocaoXpEmUso, XP_VIP_PERCENTUAL } from './bonus-premium.mjs';
import { multiplicadorDaForma, nomeDaForma } from '../tecnicas/formas.mjs';
import {bonusDoExtensor,statsFor,fatorArma,xpForLevel} from '../nucleo/characters.mjs';
import {taxasRegeneracao} from './regeneracao.mjs';
import {bonusAtributosTreino} from '../tecnicas/treinamento-config.mjs';
import {ITENS_NEGOCIAVEIS} from './itens-negociaveis.mjs';
import {CONFIG} from '../nucleo/config.mjs';
import {bonusDaily} from './daily-reward.mjs';
import {bonusDefesaDaForma,fatorDanoDaForma,fatorMagiasDaForma,PERFIL_PADRAO,PERFIS_CLASSES} from './identidade-classes.mjs';
const dataVip = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });
const numeroBonus = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export function poderCombate(s){return Math.round(s.hp/10+s.ki/10+s.attack*5+s.defense*3);}
export function perfilPersonagem(p,tempo=0,agora=Date.now()){
 const base=statsFor(p.level,p.vocacao),kaioken=p.forma==='kaioken',multiplicador=multiplicadorDaForma(p.forma,'soco'),fatorDaArma=fatorArma(p.stats.atkArma);
 const taxas = taxasRegeneracao(p, tempo, agora);
 const nomeComida = ITENS_NEGOCIAVEIS[p.foodId]?.nome ?? 'Presunto';
 const regeneracao = {
   hp: {
     total: taxas.hpComida + taxas.hpEquipamento,
     ilimitada: p.hp > 0 && p.godmode && p.godmodeOptions?.hpInfinite !== false,
     fontes: [['Equipamentos', taxas.hpEquipamento], [nomeComida, taxas.hpComida]].filter(([, taxa]) => taxa !== 0)
   },
   ki: {
     total: taxas.kiNatural + taxas.kiEquipamento + taxas.kiComida - taxas.drenoForma,
     ilimitada: p.hp > 0 && p.godmode && p.godmodeOptions?.kiInfinite !== false,
     fontes: [
       ['Recuperação natural', taxas.kiNatural],
       ['Equipamentos', taxas.kiEquipamento],
       [nomeComida, taxas.kiComida],
       [nomeDaForma(p.forma), -taxas.drenoForma]
     ].filter(([, taxa]) => taxa !== 0)
   }
 };
 const efeitos = [];
 const daily=bonusDaily(p,agora);
 for(const [tipo,rotulo] of [['ki','recuperação natural de Ki'],['xp','XP de combate'],['zeni','Zeni de combate'],['loot','chance relativa de loot'],['xpTemporario','XP temporário de combate']]){
  if(daily[tipo])efeitos.push('Recompensa diária · '+rotulo+' +'+daily[tipo]+'%.');
 }
 if (p.vipAte > agora) efeitos.push('VIP: +' + XP_VIP_PERCENTUAL + '% de XP até ' + dataVip.format(p.vipAte) + '.');
 const pocao = p.bonusPremium?.xp;
 if (pocao) {
   const segundos = Math.ceil(pocao.segundos);
   const prazo = [Math.floor(segundos / 3600), Math.floor(segundos / 60) % 60, segundos % 60]
     .map(n => String(n).padStart(2, '0')).join(':');
   efeitos.push('Poção: +' + pocao.percentual + '% de XP · ' + prazo + (pocaoXpEmUso(p) ? ' restantes.' : ' restantes (pausada).'));
 }
 const extensor = bonusDoExtensor(p);
 if (extensor) {
   const segundos = Math.ceil(p.bonusPremium.extensor.segundos);
   const prazo = [Math.floor(segundos / 3600), Math.floor(segundos / 60) % 60, segundos % 60]
     .map(n => String(n).padStart(2, '0')).join(':');
   efeitos.push('Extensor de mochila: +' + extensor + '% na capacidade de peso · ' + prazo + ' restantes.');
 }
 const venda = p.bonusPremium?.venda;
 if (venda) {
   const segundos = Math.ceil(venda.segundos);
   const prazo = [Math.floor(segundos / 3600), Math.floor(segundos / 60) % 60, segundos % 60]
     .map(n => String(n).padStart(2, '0')).join(':');
   efeitos.unshift('Venda automática de loot · ' + prazo + (vendaAutomaticaEmUso(p) ? ' restantes.' : ' restantes (pausada).'));
 }
 const capacidadeRetida = p.bonusPremium?.capacidadeRetida || 0;
 if (capacidadeRetida) efeitos.push('Limite de peso retido: ' + numeroBonus.format(capacidadeRetida) + ' kg. Diminui conforme você libera peso.');
 // A defesa treinada fica fora da linha de equipamentos: comparamos com a defesa da vocação já treinada.
 const treinada = statsFor(p.level, p.vocacao, null, 0, p.treinamento);
 const bonusDefesa = p.stats.defense - treinada.defense, bonusAtaque = p.stats.attack - base.attack;
 const treino = bonusAtributosTreino(p.treinamento), pct = v => numeroBonus.format(v * 100) + '%';
 const ganhosTreino = [treino.vida && '+' + pct(treino.vida) + ' vida máxima', treino.kiMaximo && '+' + pct(treino.kiMaximo) + ' Ki máximo',
   treino.defesa && '+' + pct(treino.defesa) + ' defesa', treino.capacidade && '+' + pct(treino.capacidade) + ' capacidade',
   treino.velocidade && '+' + numeroBonus.format(treino.velocidade) + ' velocidade a pé'].filter(Boolean);
 const defesaForma = bonusDefesaDaForma(PERFIS_CLASSES[PERFIL_PADRAO], p), danoForma = fatorDanoDaForma(PERFIS_CLASSES[PERFIL_PADRAO], p);
 if (defesaForma) efeitos.push('Transformação (' + nomeDaForma(p.forma) + '): +' + pct(defesaForma) + ' defesa.');
 const magias = fatorMagiasDaForma(PERFIS_CLASSES[PERFIL_PADRAO], p);
 if (magias !== 1) efeitos.push('Transformação (' + nomeDaForma(p.forma) + '): −' + pct(1 - magias) + ' de dano nas magias.');
 if (danoForma !== 1) efeitos.push('Transformação (' + nomeDaForma(p.forma) + '): ' + (danoForma < 1 ? '−' : '+') + pct(Math.abs(danoForma - 1)) + ' de dano causado.');
 if (ganhosTreino.length) efeitos.push('Treinamento: ' + ganhosTreino.join(' · ') + '.');
 const ganhos = [bonusAtaque > 0 && '+' + numeroBonus.format(bonusAtaque) + ' ataque',
   bonusDefesa > 0 && '+' + numeroBonus.format(bonusDefesa) + ' defesa'].filter(Boolean);
 if (ganhos.length) efeitos.push('Equipamentos: ' + ganhos.join(' · ') + '.');
 if (p.stats.atkArma) efeitos.push('Arma: Atk ' + p.stats.atkArma + ' · ataque físico ×' + numeroBonus.format(fatorDaArma) + '.');
 const xpExtra = bonusXpPremium(p, agora);
 if (xpExtra) efeitos.unshift('XP extra atual: +' + xpExtra + '%.');
 const noTeto=p.level>=CONFIG.progression.nivelMaximo;
 return{nome:p.name,personagem:p.character||'Goku',nivel:p.level,forma:p.forma==='base'?'Base':nomeDaForma(p.forma),xp:noTeto?0:p.xp,xpNext:noTeto?0:xpForLevel(p.level),hp:p.hp,ki:p.ki,
 base,stats:{...p.stats},ataqueAtual:p.stats.attack*multiplicador*fatorDaArma,bonusAtaque:p.stats.attack*(multiplicador*fatorDaArma-1),poder:poderCombate(p.stats),
 buffs:[...efeitos,...(p.transformed?[nomeDaForma(p.forma)+': ataque físico ×'+String(multiplicadorDaForma(p.forma,'soco')).replace('.',',')+'; disparo de Ki ×'+String(multiplicadorDaForma(p.forma,'rajada')).replace('.',',')+' (base ×1,4).']:[]),...(kaioken?['Kaioken: ataque físico e disparo de Ki ×1,4.']:[]),...(tempo<p.barrierUntil?['Barreira: dano recebido ×0,28 antes da defesa.']:[])],
 regeneracao,kills:p.kills,bossKills:p.bossKills,godmode:p.godmode===true};
}
