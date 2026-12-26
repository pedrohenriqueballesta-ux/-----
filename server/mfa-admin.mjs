import { createHmac, timingSafeEqual } from 'node:crypto';

const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const periodo = 30_000;
export const DURACAO_MFA = 8 * 60 * 60_000;

function decodificar(s) {
  if (typeof s !== 'string' || !/^[A-Z2-7]{32,104}$/.test(s)) throw Error('Segredo TOTP administrativo inválido.');
  let bits=0, total=0;
  const bytes=[];
  for(const c of s){
    bits=(bits<<5)|alfabeto.indexOf(c);
    total+=5;
    if(total>=8){total-=8;bytes.push((bits>>>total)&255);}
  }
  if(total&&(bits&((1<<total)-1)))throw Error('Segredo TOTP administrativo inválido.');
  return Buffer.from(bytes);
}

// RFC 6238, HMAC-SHA1, janela de 30 s e 6 dígitos, compatível com aplicativos autenticadores.
function codigo(chave, passo) {
  const b=Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(passo));
  const h=createHmac('sha1',chave).update(b).digest(), i=h.at(-1)&15;
  return Buffer.from(String((h.readUInt32BE(i)&0x7fffffff)%1_000_000).padStart(6,'0'));
}

export function carregarMfa(dados) {
  if(!dados||typeof dados!=='object'||Array.isArray(dados))throw Error('Configuração TOTP administrativa inválida.');
  const mapa=new Map();
  for(const [id,segredo] of Object.entries(dados)){
    if(!/^[0-9a-f-]{36}$/i.test(id))throw Error('Identificador TOTP administrativo inválido.');
    mapa.set(id,decodificar(segredo));
  }
  return (conta,otp,agora)=>{
    const chave=mapa.get(conta.id);
    if(!chave)return {configurado:false,passo:null};
    if(typeof otp!=='string'||!/^\d{6}$/.test(otp))return {configurado:true,passo:null};
    const entrada=Buffer.from(otp), centro=Math.floor(agora/periodo);
    for(const passo of [centro,centro-1,centro+1]){
      if(passo<0||passo<=(conta.ultimoPassoMfa??-1))continue;
      if(timingSafeEqual(entrada,codigo(chave,passo)))return {configurado:true,passo};
    }
    return {configurado:true,passo:null};
  };
}
