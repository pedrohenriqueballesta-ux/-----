import { cartao, data, el, link, lista, numero } from './ficha-personagem.mjs';

const rota=location.pathname, q=new URLSearchParams(location.search);
const area=rota.startsWith('/mercado')?'mercado':rota.startsWith('/guildas')?'guildas':'gestao';
const painel=document.querySelector('#painel'), titulo=document.querySelector('#titulo');
const titulos={'/mercado':'Mercado de itens','/mercado/item':'Histórico de preços','/mercado/minhas':'Minhas negociações',
  '/guildas':'Guildas','/guildas/perfil':'Perfil da guilda','/guildas/recrutamento':'Recrutamento','/guildas/gerenciar':'Gerenciar guilda','/operacoes/admin':'Administração'};
const vocacoes=[['goku','Goku'],['vegeta','Vegeta'],['boo','Majin Boo'],['piccolo','Piccolo']];
const cargos={membro:'Membro',oficial:'Oficial',vice:'Vice-líder',lider:'Líder'};
const grau={membro:0,oficial:1,vice:2,lider:3};
const emblemas=['★','龍','☀','⚡'].map(e=>[e,e]);
const z=n=>numero.format(n)+' Z';
const hora=n=>n?data.format(n):'Data indisponível';
const url=(path,campos)=>path+'?'+new URLSearchParams(campos);
const mensagens={sessaoExpirada:'Entre no portal para continuar.',bloqueioBazaar:'Este personagem está anunciado no Bazaar.',
  personagemEmJogo:'Encerre a sessão deste personagem no jogo antes de negociar.',personagemEmTeste:'Desative o God Mode antes de negociar.',
  permissaoNegada:'A conta não tem permissão para esta ação.',senhaAtualInvalida:'Senha atual incorreta.',
  limiteTentativas:'O limite de solicitações foi atingido. Aguarde e tente novamente.',
  persistenciaOperacao:'O servidor não gravou a operação. Tente novamente.',funcaoPausada:'Esta funcionalidade está temporariamente suspensa.',
  itemNaoEncontrado:'Este item não está disponível no mercado.',guildaNaoEncontrada:'Guilda não encontrada.',
  requisicaoInvalida:'Confira os campos antes de continuar.',ofertaIndisponivel:'A oferta foi vendida, cancelada ou expirou.'};
titulo.textContent=titulos[rota];
document.title=titulo.textContent+' — DBZ Evolution';
document.querySelector('#secao').textContent=area==='mercado'?'Economia':'Comunidade';
const atalhos=area==='mercado'?['/mercado','/mercado/minhas']:['/guildas','/guildas/recrutamento','/guildas/gerenciar'];
for(const path of atalhos){
  const a=link(titulos[path],path);
  if(path===rota)a.setAttribute('aria-current','page');
  document.querySelector('#atalhos').append(a);
}

async function api(qual,caminho='',dados) {
  const r=await fetch('/api/operacoes/'+qual+caminho,dados===undefined?{}:{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)
  });
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(mensagens[d.error]??d.reason??'O servidor não concluiu a consulta.');
  if(d.demonstracao)document.querySelector('#ambiente-demo').hidden=false;
  return d;
}

function campo(nome,rotulo,opcoes={}) {
  const label=el('label',rotulo,'account-field'), input=el('input');
  Object.assign(input,{name:nome,...opcoes});label.append(input);return label;
}
function select(nome,rotulo,itens,atual) {
  const label=el('label',rotulo,'account-field'), input=el('select');
  input.name=nome;
  for(const [v,t] of itens){const o=el('option',t);o.value=v;o.selected=v===(atual??'');input.append(o);}
  label.append(input);return label;
}
const senha=()=>campo('senha','Senha atual',{type:'password',required:true,autocomplete:'current-password'});
const numeroCampo=(id,titulo,valor,min=1)=>campo(id,titulo,{type:'number',min,required:true,value:valor??''});
const texto=(id,titulo,valor='',limit=80)=>campo(id,titulo,{maxLength:limit,value:valor});
function formulario(campos,rotulo,funcao,classe='account-form') {
  const f=el('form',null,classe), btn=el('button',rotulo,'button gold small'), status=el('p','','account-feedback');
  status.role='alert';btn.type='submit';f.append(...campos,btn,status);
  f.addEventListener('submit',async e=>{
    e.preventDefault();if(btn.disabled)return;btn.disabled=true;status.textContent='';
    try{await funcao(Object.fromEntries(new FormData(f)));}
    catch(e){status.textContent=e.message;}finally{btn.disabled=false;}
  });
  return f;
}
function comando(qual,base,rotulo,campos=[],map=v=>v,nums=[]) {
  let ultima,chave;
  return formulario(campos,rotulo,async v=>{
    const d={...base,...map(v)};
    for(const k of nums)d[k]=d[k]===''?null:Number(d[k]);
    const s=JSON.stringify(d);
    if(s!==ultima){ultima=s;chave=crypto.randomUUID();}
    await api(qual,'/acao',{...d,chave});
    location.reload();
  });
}
function buscar(campos) {
  return formulario(campos,'Buscar',v=>{
    const params={...Object.fromEntries(q),...v};delete params.pagina;
    location.assign(url(rota,Object.entries(params).filter(([,x])=>x!=='')));
  },'public-filters bazaar-filters');
}
function paginar(d) {
  const nav=el('nav',null,'pagination'), href=p=>url(rota,{...Object.fromEntries(q),pagina:p});
  if(d.pagina>1)nav.append(link('← Anterior',href(d.pagina-1)));
  nav.append(el('span','Página '+d.pagina+' de '+d.paginas));
  if(d.pagina<d.paginas)nav.append(link('Próxima →',href(d.pagina+1)));
  return nav;
}
function escolher(personagens) {
  return formulario([select('personagem','Personagem',personagens.map(p=>[p.id,p.nome+(p.bloqueado?' · Bazaar':p.online?' · Em jogo':'')]),q.get('personagem'))],
    'Selecionar',v=>location.assign(url(rota,{...Object.fromEntries(q),...v})));
}
function denunciar(tipo,alvo){
  return comando('gestao',{operacao:'denunciar',tipo,alvo},'Enviar denúncia',[campo('texto','Motivo',{required:true,minLength:8,maxLength:500})]);
}
function item(i) {
  const box=el('div',null,'portal-item'), icone=el('span',null,'portal-item-icone');
  if(i.raridade)icone.dataset.raridadeItem=i.raridade;
  if(i.icone){const img=el('img');img.src=i.icone;img.alt='';img.width=54;img.height=54;icone.append(img);}
  const t=el('div');
  t.append(link(i.nome,url('/mercado/item',{item:i.id})),el('p',[i.categoriaNome,i.raridade,i.nivel&&'Nv. '+i.nivel,i.vocacao].filter(Boolean).join(' · ')),el('p',i.detalhes,'portal-item-detalhes'));
  box.append(icone,t);return box;
}
function ofertas(linhas,personagem=null) {
  if(!linhas.length)return cartao('Ofertas',el('p','Nenhuma oferta para esta consulta.'));
  const grade=el('div',null,'vault-list');
  for(const o of linhas) {
    const a=el('article',null,'vault-entry account-card'), preco=el('div');
    const horas=o.expiraEm?Math.max(1,Math.ceil((o.expiraEm-Date.now())/3600000)):0;
    preco.append(el('strong',z(o.unitario)+' / unidade','account-value'),el('p',o.quantidade+' disponíveis · '+z(o.total)+' pelo lote'),
      el('p',o.expirada?'Expirada · devolução pendente':o.expiraEm?'Restam '+horas+' h · até '+hora(o.expiraEm):'Sem vencimento'));
    let acao;
    if(personagem)acao=comando('mercado',{operacao:'cancelar',personagem,id:o.id},o.expirada?'Recuperar reserva':'Cancelar');
    else{
      acao=el('div');
      const d=el('details');d.append(el('summary','Denunciar'),denunciar('oferta',o.id));
      acao.append(link('Comprar',url('/mercado/minhas',{oferta:o.id}),'button outline small'),d);
    }
    a.append(item(o.item),preco,acao);grade.append(a);
  }
  return grade;
}
function grafico(pontos,dias) {
  if(pontos.length<2)return el('p','Histórico insuficiente para traçar uma variação de preços.');
  const canvas=el('canvas');
  canvas.width=Math.min(780,Math.max(200,innerWidth-90));
  canvas.height=240;
  canvas.className='grafico-mercado';
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Variação do preço médio ponderado por quantidade.');
  const ctx=canvas.getContext('2d'), max=Math.max(...pontos.map(p=>p.preco)), min=Math.min(...pontos.map(p=>p.preco));
  const xMin=pontos[0].quando,xMax=pontos.at(-1).quando;
  const esquerda=68, direita=canvas.width-12, largura=direita-esquerda;
  const rotulo=new Intl.DateTimeFormat('pt-BR',dias===1?{hour:'2-digit',minute:'2-digit'}:{day:'2-digit',month:'2-digit'});
  ctx.font='13px system-ui';ctx.fillStyle='#d5cebf';ctx.strokeStyle='#4a4138';
  for(let i=0;i<=4;i++){
    const y=197-i*41;ctx.beginPath();ctx.moveTo(esquerda,y);ctx.lineTo(direita,y);ctx.stroke();
    ctx.fillText(z(Math.round(min+(max-min)*i/4)),8,y+4,esquerda-14);
  }
  ctx.fillText(rotulo.format(xMin),esquerda,222);
  ctx.textAlign='right';ctx.fillText(rotulo.format(xMax),direita,222);
  ctx.strokeStyle='#ffbf58';ctx.lineWidth=3;ctx.beginPath();
  for(const p of pontos)ctx.lineTo(esquerda+largura*(p.quando-xMin)/(xMax-xMin),max===min?115:197-164*(p.preco-min)/(max-min));
  ctx.stroke();return canvas;
}
async function mercado() {
  if(rota==='/mercado/item'){
    const d=await api(area,'?'+q), periodos=el('nav',null,'account-actions');
    for(const [dias,label] of [[1,'24 horas'],[7,'7 dias'],[30,'30 dias'],[90,'90 dias']])
      periodos.append(link(label,url(rota,{item:d.item.id,dias}),dias===d.dias?'button gold small':'button outline small'));
    return [cartao('Ficha do item',item(d.item),periodos),
      cartao('Preço e volume',el('p','Menor oferta atual · '+(d.menor==null?'—':z(d.menor))),el('p','Preço médio · '+(d.media==null?'—':z(d.media))),
        el('p','Quantidade negociada · '+numero.format(d.quantidade)),grafico(d.serie,d.dias)),
      cartao('Últimas transações',lista(d.ultimas,'Nenhuma transação registrada neste período.',t=>hora(t.quando)+' · '+t.quantidade+' × '+z(t.preco))),
      ofertas(d.linhas),paginar(d)];
  }
  if(rota==='/mercado'){
    const d=await api(area,'?'+q);
    const campos=[texto('q','Nome',q.get('q')??''),select('categoria','Categoria',[['','Todas'],...d.categorias],q.get('categoria')),
      select('raridade','Raridade',[['','Todas'],...d.raridades],q.get('raridade')),
      select('vocacao','Vocação',[['','Todas'],...vocacoes],q.get('vocacao')),
      select('ordem','Ordenar',[['','Recentes'],['preco','Menor preço'],['quantidade','Maior quantidade'],['raridade','Maior raridade']],q.get('ordem')),
      select('tipo','Oferta',[['','Venda'],['compra','Compra (indisponível)']],q.get('tipo')),select('servidor','Servidor',[['principal','DBZ Evolution']],q.get('servidor')),
      texto('atributos','Atributos e bônus',q.get('atributos')??'')];
    for(const [k,n] of [['nivelMin','Nível mínimo'],['nivelMax','Nível máximo'],['precoMin','Preço mínimo'],['precoMax','Preço máximo']])
      campos.push(campo(k,n,{type:'number',min:0,value:q.get(k)??''}));
    const escolherItem=formulario([select('item','Histórico por item',d.catalogo.map(i=>[i.id,i.nome]))],'Ver preços',v=>location.assign(url('/mercado/item',v)));
    return [buscar(campos),ofertas(d.linhas),paginar(d),cartao('Histórico de preços',escolherItem)];
  }
  const id=q.get('personagem'), d=await api(area,'/privado'+(id?'?personagem='+encodeURIComponent(id):''));
  const partes=[cartao('Personagem',escolher(d.personagens))];
  if(!id)return partes;
  const c=d.personagens.find(p=>p.id===id), base={personagem:id};
  partes.push(cartao('Saldos',el('p','Zeni disponível · '+z(d.zeni)),el('p','Zeni de vendas a receber · '+z(d.credito)),el('p','Moedas premium · '+numero.format(d.premium)),
    ...(c.online||c.bloqueado?[]:[comando(area,{...base,operacao:'receber'},'Recolher Zeni de vendas')])));
  if(c.online||c.bloqueado)return [...partes,cartao('Personagem indisponível',el('p',c.online?mensagens.personagemEmJogo:mensagens.bloqueioBazaar))];
  if(q.get('oferta'))try{
    const a=await api(area,'?oferta='+encodeURIComponent(q.get('oferta')));
    partes.push(cartao('Confirmar compra',item(a.item),el('p',z(a.unitario)+' por unidade · entrega direta no Depot'),
      comando(area,{...base,operacao:'comprar',id:a.id,precoEsperado:a.unitario},'Comprar',
        [campo('quantidade','Quantidade',{type:'number',min:1,max:a.quantidade,value:1,required:true})],v=>v,['quantidade'])));
  }catch(e){partes.push(cartao('Compra',el('p',e.message)));}
  const estoque=d.estoque.map(s=>[s.origem+':'+s.item.id,s.item.nome+' · Depot ×'+s.quantidade]);
  if(d.premium>0)estoque.push(['moeda:zeni-dourado','Zeni Dourado · Carteira premium']);
  if(!d.estoque.length)partes.push(cartao('Itens para vender',el('p','Só dá para anunciar o que está guardado no Depot. Guarde o item no jogo e volte aqui.')));
  if(estoque.length)partes.push(cartao('Criar oferta de venda',comando(area,{...base,operacao:'anunciar'},'Reservar e anunciar',
    [select('produto','Item e origem',estoque),numeroCampo('quantidade','Quantidade',1),numeroCampo('preco','Preço unitário em Zeni',1),
      select('dias','Validade',[['','Sem vencimento'],['1','24 horas'],['7','7 dias'],['30','30 dias']])],v=>{
      const [origem,item]=v.produto.split(':');return {origem,item,dias:v.dias,quantidade:v.quantidade,preco:v.preco};
    },['dias','quantidade','preco'])));
  partes.push(el('h2','Ofertas e reservas'),ofertas(d.ofertas,id),
    cartao('Minhas movimentações',lista(d.historico,'Nenhum movimento registrado.',h=>hora(h.quando)+' · '+h.tipo+(h.item?' · '+h.item:'')+
      (h.quantidade?' × '+h.quantidade:'')+(h.total?' · '+z(h.total):''))));
  return partes;
}

const guildaUrl=(id)=>url('/guildas/perfil',{id});
const privado=(id)=>api(area,'/privado'+(id?'?personagem='+encodeURIComponent(id):''));
const vocacaoNome=(id)=>vocacoes.find(([v])=>v===id)?.[1]??id;

function fichaGuilda(g,perfil=false) {
  const emblema=el('span',g.emblema,'guilda-emblema');
  emblema.setAttribute('aria-hidden','true');
  const titulo=el('div',null,'guilda-titulo');
  titulo.append(emblema,perfil?el('strong',g.sigla):link(g.nome+' ['+g.sigla+']',guildaUrl(g.id)));
  return [titulo,el('p',g.descricao||'Sem descrição.'),
    el('p',numero.format(g.total)+' membros · '+(g.recrutando?'Recrutando':'Recrutamento fechado')+
      (g.posicao?' · '+g.posicao+'º no ranking':'')),
    el('p','Líder · '+(g.lider??'Perfil privado')+' | Fundação · '+hora(g.criadaEm))];
}

const ingresso=(p,g,operacao,rotulo,aceitar)=>comando(area,{personagem:p,guilda:g,operacao,...(aceitar!==undefined&&{aceitar})},rotulo);

async function guildas() {
  if(rota==='/guildas'||rota==='/guildas/recrutamento'){
    const d=await api(area,url('',{...Object.fromEntries(q),...(rota.endsWith('recrutamento')&&{recrutando:1})}));
    return [buscar([texto('q','Buscar guilda por nome ou sigla',q.get('q')??'',60)]),
      ...(d.linhas.length?d.linhas.map(g=>{
        const card=el('article',null,'account-card');
        card.append(...fichaGuilda(g),...(g.recrutando?
          [el('p','Nível mínimo '+g.requisito+' · '+(g.vocacoes.map(vocacaoNome).join(', ')||'Todas as vocações'))]:[]));
        return card;
      }):
        [cartao('Guildas',el('p','Nenhuma guilda encontrada.'))]),paginar(d)];
  }
  const id=q.get('personagem');
  if(rota==='/guildas/perfil'){
    const g=await api(area,'?id='+encodeURIComponent(q.get('id')??''));
    titulo.textContent=g.nome;
    const membros=[...g.membros].sort((a,b)=>grau[b.cargo]-grau[a.cargo]).map(m=>{
      const linha=el('li');
      linha.append(m.nome?link(m.nome,url('/personagem',{nome:m.nome,...(m.demo&&{demo:1})})):el('span','Perfil privado'));
      linha.append(el('span',' · '+cargos[m.cargo]+(m.nivel?' · Nv. '+m.nivel+' · '+m.vocacao:'')+
        (m.online===null?'':m.online?' · Online':' · Offline')));
      return linha;
    });
    const pessoas=el('ul',null,'icon-list');pessoas.append(...membros);
    const partes=[cartao('Sobre a guilda',...fichaGuilda(g,true),
      ...(g.abates==null?[]:[el('p','Abates elegíveis ao ranking · '+numero.format(g.abates))])),
      cartao('Integrantes',pessoas)];
    let d;
    try{d=await privado(id);}catch{}
    if(g.recrutando){
      partes.push(cartao('Recrutamento',el('p',g.apresentacao||'Inscrições abertas.'),
        el('p','Nível mínimo '+g.requisito+' · '+(g.vocacoes.map(vocacaoNome).join(', ')||'Todas as vocações')),
        d?(id?d.atual?el('p','O personagem já faz parte de uma guilda.'):
          d.solicitacoes.some(s=>s.id===g.id)?el('p','Solicitação enviada.'):
            ingresso(id,g.id,'solicitar','Solicitar ingresso'):escolher(d.personagens)):link('Entre para se inscrever','/minha-conta')));
    }
    if(d){
      const detalhe=el('details');
      detalhe.append(el('summary','Denunciar guilda'),denunciar('guilda',g.id));
      partes.push(detalhe);
    }
    return partes;
  }
  const d=await privado(id), partes=[cartao('Personagem',escolher(d.personagens))];
  if(!id)return partes;
  if(d.personagens.find(p=>p.id===id)?.bloqueado)return [...partes,cartao('Personagem indisponível',el('p',mensagens.bloqueioBazaar))];
  const base={personagem:id}, g=d.atual;
  const nivel=(n)=>campo('requisito','Nível mínimo',{type:'number',min:1,max:100,value:n,required:true});
  if(d.respostas?.length)partes.push(cartao('Histórico de recrutamento',lista(d.respostas,'Nenhuma resposta registrada.',r=>
    hora(r.quando)+' · '+(r.operacao==='responderConvite'?'Convite':'Candidatura')+' · '+r.nomeGuilda+' · '+(r.aceitou?'Aceito':'Recusado'))));
  if(!g){
    partes.push(cartao('Criar guilda',comando(area,{...base,operacao:'criar'},'Criar guilda',
      [texto('nome','Nome','',40),texto('sigla','Sigla','',5),texto('descricao','Descrição','',300),
        select('emblema','Emblema',emblemas),nivel(1)],v=>v,['requisito'])),
      cartao('Solicitações enviadas',lista(d.solicitacoes,'Nenhuma solicitação pendente.',s=>s.nome)));
    for(const c of d.convites)partes.push(cartao('Convite de '+c.nome,
      ingresso(id,c.id,'responderConvite','Aceitar convite',true),ingresso(id,c.id,'responderConvite','Recusar convite',false)));
    return partes;
  }
  const autor=grau[g.cargo], alvo={...base,guilda:g.id};
  partes.push(cartao(g.nome,link('Ver perfil público',guildaUrl(g.id)),el('p','Seu cargo · '+cargos[g.cargo]),el('p',g.aviso)));
  if(autor>=2){
    const checks=vocacoes.map(([v,n])=>campo('v_'+v,n,{type:'checkbox',checked:g.vocacoes.includes(v)}));
    partes.push(cartao('Configuração e recrutamento',comando(area,{...alvo,operacao:'editar'},'Salvar',
      [texto('descricao','Descrição',g.descricao,300),select('emblema','Emblema',emblemas,g.emblema),nivel(g.requisito),
        texto('apresentacao','Mensagem de apresentação',g.apresentacao,400),
        campo('recrutando','Recrutamento aberto',{type:'checkbox',checked:g.recrutando}),...checks],
      v=>({descricao:v.descricao,emblema:v.emblema,requisito:v.requisito,apresentacao:v.apresentacao,
        recrutando:Boolean(v.recrutando),vocacoes:vocacoes.filter(([k])=>v['v_'+k]).map(([k])=>k)}),['requisito'])));
  }
  if(autor>=1){
    if(d.candidatos.length)partes.push(cartao('Convidar',comando(area,{...alvo,operacao:'convidar'},'Enviar convite',
      [select('alvo','Personagem',d.candidatos.map(c=>[c.id,c.nome+' · Nv. '+c.nivel]))])));
    const pendentes=g.solicitacoes.map(s=>cartao(s.nome,...[true,false].map(aceitar=>comando(area,
      {...alvo,operacao:'responderSolicitacao',alvo:s.id,aceitar},aceitar?'Aceitar candidatura':'Recusar candidatura'))));
    partes.push(el('h2','Candidaturas'),...(pendentes.length?pendentes:[el('p','Nenhuma candidatura pendente.')]));
  }
  partes.push(el('h2','Membros'));
  for(const m of g.membros){
    const a={...alvo,alvo:m.id}, acoes=[];
    if(m.id!==d.conta&&autor>=2&&grau[m.cargo]<autor)acoes.push(
      comando(area,{...a,operacao:'cargo'},'Salvar cargo',[select('cargo','Cargo',
        Object.entries(cargos).filter(([k])=>grau[k]<autor),m.cargo),senha()]),
      comando(area,{...a,operacao:'expulsar'},'Confirmar remoção',[senha()]));
    if(m.id!==d.conta&&autor===3)acoes.push(comando(area,{...a,operacao:'transferir'},'Confirmar transferência',[senha()]));
    partes.push(cartao(m.nome,el('p',cargos[m.cargo]+' · Nv. '+m.nivel),...acoes));
  }
  if(autor===3)partes.push(cartao('Dissolver guilda',comando(area,{...alvo,operacao:'dissolver'},'Confirmar dissolução',[senha()])));
  else partes.push(cartao('Sair da guilda',comando(area,{...alvo,operacao:'sair'},'Confirmar saída')));
  return partes;
}

async function gestao() {
  const d=await privado();
  const pausar=Object.entries(d.pausas).map(([alvo,ativo])=>comando(area,{operacao:'pausar',alvo,ativo:!ativo},
    (ativo?'Reativar ':'Suspender ')+alvo,[senha()]));
  const moderar=d.guildas.length?[comando(area,{operacao:'moderarGuilda'},'Salvar moderação',
    [select('alvo','Guilda',d.guildas.map(g=>[g.id,g.nome])),texto('nome','Nome','',40),texto('descricao','Descrição','',300),
      select('emblema','Emblema',emblemas),campo('texto','Motivo',{required:true,maxLength:500}),senha()])]:[];
  const denuncias=d.denuncias.map(r=>cartao(r.tipo+' · '+r.alvo,el('p',hora(r.quando)+' · '+r.situacao),el('p',r.texto),
    ...(r.situacao==='aberta'?[comando(area,{operacao:'resolver',alvo:r.id},'Resolver denúncia',
      [campo('texto','Parecer',{required:true,maxLength:500}),senha()])]:[el('p',r.resposta)])));
  const registro=(h)=>[hora(h.quando),h.operacao??h.tipo,h.item,h.quantidade,h.total&&z(h.total),h.personagem,h.vendedor,h.alvo,h.conta,h.texto].filter(Boolean).join(' · ');
  return [cartao('Disponibilidade',...pausar),cartao('Moderar guildas',...moderar),el('h2','Denúncias'),...denuncias,
    cartao('Ofertas em reserva',lista(d.ofertas,'Nenhuma oferta.',o=>o.id+' · '+o.item?.nome+' · '+o.vendedor+' · '+z(o.total))),
    cartao('Movimentações recentes',lista(d.negociacoes,'Nenhuma movimentação.',registro)),
    cartao('Auditoria de guildas e administração',lista(d.auditoria,'Nenhuma ação registrada.',registro))];
}

let atualizando=false, versao='';
async function atualizar(primeira=false) {
  if(atualizando)return;
  atualizando=true;
  try {
    const partes=await (area==='mercado'?mercado():area==='guildas'?guildas():gestao());
    const nova=partes.map(p=>p.outerHTML).join('');
    if(nova!==versao&&(primeira||!painel.contains(document.activeElement))){
      painel.replaceChildren(...partes);
      versao=nova;
    }
  } catch(e) {
    if(primeira)painel.replaceChildren(cartao('Consulta indisponível',el('p',e.message),link('Minha conta','/minha-conta')));
  } finally {
    atualizando=false;
    painel.setAttribute('aria-busy','false');
  }
}
await atualizar(true);
if(rota==='/mercado/item'){
  let timer;
  addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>void atualizar(),200);});
}
if(!rota.startsWith('/operacoes'))setInterval(()=>{
  if(!document.hidden&&!painel.contains(document.activeElement))void atualizar();
}, 20000);
