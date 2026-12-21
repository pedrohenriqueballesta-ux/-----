export const DAILY_REWARD = Object.freeze({
 fuso:'America/Sao_Paulo', hora:0, minuto:0, toleranciaDias:0,
 // Ciclo novo (pedido do Pedro, 16/12/2026). Os bônus de frequência (`marcos`) ficam como estão, para revisar depois.
 // Dia 1: 50 poções somadas, divididas pelo jogador entre energia e Ki (`escolha`).
 // Dias 2 e 5: Prey Card creditado no saldo do personagem.
 // Dia 6: um ponto de treino para o personagem que resgata (`pontoTreino`), gasto onde ele quiser no Treinamento.
 ciclo:[
  {escolha:{itens:['pocao-energia','ki'],total:50},icone:'/assets/inventario/novos/pocao-energia.png'},
  {cardsPrey:1,icone:'/assets/inventario/novos/prey-card.png'},
  {itens:{'pocao-xp-10':1}},
  {itens:{seed15:100}},
  {cardsPrey:1,icone:'/assets/inventario/novos/prey-card.png'},
  {pontoTreino:1,icone:'/assets/inventario/novos/faixa-treino.png'},
  {itens:{'pocao-xp-15':1}}
 ],
 marcos:[{dias:2,tipo:'hp',valor:10},{dias:3,tipo:'ki',valor:10},{dias:4,tipo:'xp',valor:5},
  {dias:5,tipo:'zeni',valor:5},{dias:6,tipo:'loot',valor:5},{dias:7,tipo:'xp',valor:5}],
 condecoracoes:[7,30,90,180,365,730]
});
