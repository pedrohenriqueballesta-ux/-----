import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const pasta = await mkdtemp(join(tmpdir(), 'dbz-bazaar-demo-'));
const senha = 'BazaarDemo!3100';
const jogo = await createGameServer({ port: Number(process.env.DBZ_DEMO_GAME_PORT ?? 3203), dataDir: pasta,
  ambiente: 'development', bazaarDemonstracao: true, portalDemonstracao: true, checkoutDemonstracao:true });
const base = 'http://127.0.0.1:' + jogo.port;
const site = criarServidorSite({ jogo: 'http://localhost:' + jogo.port + '/', backend: base });
const sitePort = Number(process.env.DBZ_SITE_PORT ?? 3100);

try {
  async function criarConta(usuario) {
    const r = await jogo.autenticacao.registrar({ usuario, senha }, 'demo');
    r.conta.teste = true;
    jogo.economiaPremium.carteira(r.conta).saldo = 4_000;
    return r;
  }
  const vendedor = await criarConta('bazaar_vendedor');
  const comprador = await criarConta('bazaar_comprador');
  const outro = await criarConta('bazaar_lances');
  const admin = await criarConta('bazaar_admin_demo');
  admin.conta.administrador = true;
  const segundaVendedora = await criarConta('bazaar_vendedor2');
  const exemplos = [
    ['Akira Bazaar', 'goku', 610, 'espada-z', 'skill:kame:dano', 'direta', 420],
    ['Taro Bazaar', 'boo', 355, 'bastao-magico', 'skill:supernova:dano', 'misto', 180],
    ['Yumi Bazaar', 'piccolo', 475, 'espada-tao-pai-pai', 'skill:makankosappo:dano', 'leilao', 240],
    ['Kairo Bazaar', 'vegeta', 520, 'luvas-super-c17', 'skill:galick:dano', 'direta', 320]
  ];
  async function req(token, path, body) {
    const r = await fetch(base + '/api/bazaar' + path, {
      method: body ? 'POST' : 'GET', headers: { Cookie: 'dbi_session=' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify({ chave: randomUUID(), ...body }) : undefined
    });
    const d = await r.json();
    if (!r.ok) throw new Error('Falha na configuração da demonstração: ' + (d.error ?? r.status));
    return d;
  }
  for (const [i, [nome, vocacao, level, arma, skill, modalidade, valor]] of exemplos.entries()) {
    const v = i < 2 ? vendedor : segundaVendedora;
    const c = jogo.autenticacao.criarPersonagem(v.conta, { nome, vocacao });
    c.teste = true;
    c.demonstracaoPortal = true;
    Object.assign(c.save, { level, xp: 180000, zeni: 28500, inventory: { seed15: 18, food: 4, [arma]: 1 },
      equipamentos: { arma }, treinamento: { ranks: { [skill]: 3 } },
      proficiencia: { armas: { [arma]: { xp: 780000 } } },
      bestiarioAbates: { 'terra-cachoeira:triceratops': 5300, 'terra-neve:superC17': 24 } });
    const p = await req(v.token, '/privado?personagem=' + c.id);
    const anuncio = await req(v.token, '/publicar', { senha, personagem: c.id, modalidade, valor,
      fotoVersao: p.fotoVersao, taxaEsperada: p.config.taxa, comissaoEsperada: p.config.comissaoBps, horas: 24,
      ...(i === 1 && { compraImediata: 590 }), ...(i === 2 && { inicio: Date.now() + 6 * 3_600_000 }) });
    if (i === 1) await req(outro.token, '/lance', { id: anuncio.id, revisao: 1, valor: 190 });
    if (i === 3) await req(comprador.token, '/comprar', { id: anuncio.id, revisao: 1, valor });
  }
  for (const nome of ['Nara Bazaar', 'Rin Bazaar']) {
    const reserva = jogo.autenticacao.criarPersonagem(segundaVendedora.conta, { nome, vocacao: 'goku' });
    reserva.teste = true;
    reserva.demonstracaoPortal = true;
    reserva.save.level = 75;
  }
  const aco = await criarConta('mercado_aco_demo');
  const jade = await criarConta('mercado_jade_demo');
  const luz = await criarConta('guilda_luz_demo');
  const criarFicha = (conta,nome,vocacao)=> {
    const c=jogo.autenticacao.criarPersonagem(conta.conta,{nome,vocacao});
    c.teste=true;
    c.demonstracaoPortal=true;
    Object.assign(c.save,{level:80,zeni:240000,equipamentos:{},inventory:{}});
    return {...conta,personagem:c.id,mercadoId:c.save.mercadoId,save:c.save};
  };
  const comerciante=criarFicha(aco,'Aco do Mercado','vegeta');
  const viajante=criarFicha(jade,'Jade do Mercado','goku');
  const guardia=criarFicha(luz,'Luz da Cidade','piccolo');
  Object.assign(comerciante.save.inventory,{seed15:80,seed30:15,'espada-yamcha':3,'bastao-magico':2,'espada-z':2,'luvas-super-c17':2});
  async function operar(p,area,operacao,dados={}){
    const r=await fetch(base+'/api/operacoes/'+area+'/acao',{method:'POST',
      headers:{Cookie:'dbi_session='+p.token,'Content-Type':'application/json'},
      body:JSON.stringify({chave:randomUUID(),personagem:p.personagem,operacao,...dados})});
    const d=await r.json();
    if(!r.ok||!d.ok)throw Error('Falha na demonstração de '+area+': '+(d.error??d.reason??r.status));
    return d;
  }
  for(const [dias,preco,quantidade] of [[6,240,8],[4,310,5],[2,280,6],[0,360,9]]){
    const a=await operar(comerciante,'mercado','anunciar',{item:'seed15',preco,quantidade});
    await operar(viajante,'mercado','comprar',{id:a.id,precoEsperado:preco,quantidade});
    // Negociações executadas neste SQLite descartável, datadas para exercitar o gráfico da prévia.
    jogo.game.mercado.historico.at(-1).quando-=dias*86400000;
  }
  for(const [item,preco,quantidade] of [['seed15',390,30],['espada-yamcha',6200,2],['bastao-magico',9400,1],
    ['espada-z',37000,1],['luvas-super-c17',82000,1],['seed30',860,10]]){
    await operar(comerciante,'mercado','anunciar',{item,quantidade,preco,dias:7});
  }
  await operar(comerciante,'guildas','criar',{nome:'Guarda da Cidade do Oeste',sigla:'GCO',descricao:'Grupo de exploração e comércio na Terra.',emblema:'★',requisito:25});
  await operar(comerciante,'guildas','editar',{apresentacao:'Procuramos jogadores para explorar hunts e ajudar nas primeiras missões.',vocacoes:['goku','vegeta']});
  await operar(viajante,'guildas','solicitar',{guilda:'guilda-1'});
  await operar(comerciante,'guildas','responderSolicitacao',{alvo:viajante.mercadoId,aceitar:true});
  await operar(guardia,'guildas','criar',{nome:'Patrulha de Namekusei',sigla:'PNK',descricao:'Exploração de Namekusei e caçadas em grupo.',emblema:'龍',requisito:45});
  const moderador=await criarConta('portal_atendente_demo');
  async function central(conta,area,acao,dados={}) {
    const r=await fetch(base+'/api/central/'+area+'/acao',{
      method:'POST',headers:{Cookie:'dbi_session='+conta.token,'Content-Type':'application/json'},
      body:JSON.stringify({acao,...dados})
    });
    const d=await r.json();
    if(!r.ok)throw Error('Falha no portal de demonstração: '+area+' · '+(d.error??r.status));
    return d;
  }
  const dia=86400000, agora=Date.now(), antes=new Date(agora-60_000).toISOString();
  const gestao=(acao,dados)=>central(admin,'admin',acao,{senha,...dados});
  await gestao('papel',{conta:moderador.conta.id,papeis:['moderador','atendente']});
  await gestao('cupom',{codigo:'OESTE10',tipo:'percentual',valor:10,total:100,porConta:2,produtos:['moedas-250'],
    inicio:antes,fim:new Date(agora+7*dia).toISOString(),publico:true,campanha:'Semana de demonstração'});
  await gestao('cupom',{codigo:'JADE25',tipo:'bonus',valor:25,total:50,porConta:1,produtos:['moedas-250'],
    inicio:antes,fim:new Date(agora+7*dia).toISOString(),campanha:'Parceiros da prévia'});
  const pago=await central(jade,'pedidos','criar',{chave:randomUUID(),produto:'moedas-250',valor:990,metodo:'pix',cupom:'OESTE10'});
  await central(jade,'pedidos','simular',{pedido:pago.id,status:'aprovado'});
  const recusado=await central(jade,'pedidos','criar',{chave:randomUUID(),produto:'moedas-50',valor:249,metodo:'cartao'});
  await central(jade,'pedidos','simular',{pedido:recusado.id,status:'recusado'});
  await central(jade,'forum','perfil',{apelido:'JadeDoMercado'});
  await central(aco,'forum','perfil',{apelido:'AcoDoMercado'});
  const topico=await central(jade,'forum','criar',{categoria:'Guias e tutoriais',titulo:'Como funcionam as ofertas do mercado?',
    texto:'A oferta criada no mercador do jogo aparece também na Store? Quero entender onde consulto minhas vendas e como recebo o Zeni.'});
  await central(aco,'forum','responder',{topico:topico.id,texto:'@JadeDoMercado consulte Mercado de itens → Minhas negociações. As vendas no portal e dentro do jogo usam o mesmo saldo de Zeni.'});
  await central(moderador,'admin','moderarTopico',{senha,topico:topico.id,medida:'fixado',ativo:true});
  await central(aco,'forum','criar',{categoria:'Vocações e builds',titulo:'O que priorizar na proficiência de armas?',
    texto:'Estou testando as opções de dano e sobrevivência antes de seguir para a próxima hunt.'});
  const ticket=await central(jade,'suporte','abrir',{titulo:'Dúvida sobre o comprovante de teste',categoria:'Pagamento',pedido:pago.id,
    personagem:viajante.personagem,texto:'Concluí uma recarga simulada e gostaria de localizar o comprovante e confirmar a entrega.'});
  await central(moderador,'suporte','responder',{ticket:ticket.id,texto:'Abra Minha conta → Meus pedidos. O comprovante fica no histórico do pedido, junto com a referência de teste.'});
  await central(jade,'criadores','candidatar',{nome:'Jade da Cidade do Oeste',bio:'Demonstração do perfil e do código promocional para criadores.',
    youtube:'https://www.youtube.com/@DBZEvolutionDemo'});
  const perfil=await (await fetch(base+'/api/central/criadores/privado',{headers:{Cookie:'dbi_session='+jade.token}})).json();
  await gestao('aprovarCriador',{id:perfil.perfil.id,codigo:'JADE25'});
  await gestao('noticia',{titulo:'Prévia do portal oficial',tipo:'noticia',data:antes,publicado:true,destaque:true,mural:true,
    texto:'Nesta prévia, você pode testar a Store, o checkout simulado, os pedidos, o fórum e a central de suporte.',
    resumo:'Conheça a Store, o fórum e a central de suporte em um ambiente isolado.',capa:'/media/gameplay.webp'});
  await gestao('evento',{titulo:'Manutenção de demonstração',tipo:'manutencao',data:antes,publicado:true,
    inicio:new Date(agora+dia).toISOString(),fim:new Date(agora+dia+3600000).toISOString(),
    texto:'Entrada de demonstração do calendário. A janela existe somente neste banco isolado.',regras:'Nenhuma ação necessária.',
    requisitos:'Nenhum requisito.'});
  site.listen(sitePort, '127.0.0.1');
  await once(site, 'listening');
  console.log('Portal isolado em http://localhost:' + sitePort + '/mercado');
  console.log('Servidor de demonstração em http://localhost:' + jogo.port + '/');
  const fechar = async () => {
    await new Promise(resolve => site.close(resolve));
    await jogo.close();
    process.exit(0);
  };
  process.once('SIGINT', fechar);
  process.once('SIGTERM', fechar);
} catch (e) {
  await jogo.close();
  throw e;
}
