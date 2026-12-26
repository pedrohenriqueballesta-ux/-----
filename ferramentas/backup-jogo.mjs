import { backup, DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdir, copyFile, readFile, readdir, realpath, writeFile, lstat } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const arquivosFixos=['jogo.db','ambiente-dbz','manutencoes-site.json','entrada-conteudo.json'];
const incluir=rel=>arquivosFixos.includes(rel)||/^telemetria\/eventos-\d{4}-\d{2}-\d{2}\.jsonl$/.test(rel);
const sha=v=>createHash('sha256').update(v).digest('hex');
const normal=obj=>{
  if(Array.isArray(obj))return obj.map(normal);
  if(obj&&typeof obj==='object')return Object.fromEntries(Object.keys(obj).sort().map(k=>[k,normal(obj[k])]));
  return obj;
};
const contem=(pasta,caminho)=>{const rel=relative(pasta,caminho);return rel===''||!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep);};

export function inventarioSQLite(caminho) {
  const db=new DatabaseSync(caminho,{readOnly:true});
  try{
    const check=db.prepare('PRAGMA integrity_check').all();
    if(check.length!==1||Object.values(check[0])[0]!=='ok')throw Error('A verificação de integridade do SQLite falhou.');
    const linhas=db.prepare('SELECT chave, valor FROM estado ORDER BY chave').all().map(({chave,valor})=>[chave,normal(JSON.parse(valor))]);
    const valores=new Map(linhas), contas=valores.get('__auth')?.contas??[];
    return {
      esquema:db.prepare("SELECT valor FROM meta WHERE chave='schemaVersion'").get()?.valor,
      hash:sha(JSON.stringify(linhas)),chaves:linhas.length,
      contas:contas.length,personagens:contas.reduce((n,a)=>n+(a.personagens?.length??0),0),
      ofertas:(valores.get('__mercado')?.ofertas??[]).length,guildas:(valores.get('__guildas')?.guildas??[]).length,
      pedidos:Object.keys(valores.get('__centralPortal')?.pedidos??{}).length,
      bazaar:Object.keys(valores.get('__bazaar')?.anuncios??{}).length
    };
  }finally{db.close();}
}

async function destinoNovo(origem,destino) {
  const pasta=resolve(destino), pai=await realpath(dirname(pasta));
  const efetivo=join(pai,basename(pasta));
  if(contem(origem,efetivo)||contem(efetivo,origem))throw Error('Escolha um destino novo fora da origem.');
  await mkdir(efetivo,{mode:0o700});
  return efetivo;
}

async function arquivosDeConfiguracao(dir) {
  const candidatos=arquivosFixos.filter(x=>x!=='jogo.db');
  try{
    if((await lstat(join(dir,'telemetria'))).isDirectory()){
      for(const nome of await readdir(join(dir,'telemetria')))candidatos.push('telemetria/'+nome);
    }
  }catch(e){if(e.code!=='ENOENT')throw e;}
  const lista=[];
  for(const rel of candidatos.filter(incluir)){
    try{if((await lstat(join(dir,rel))).isFile())lista.push(rel);}
    catch(e){if(e.code!=='ENOENT')throw e;}
  }
  return lista;
}

export async function criarBackup(origem,destino) {
  const fonte=await realpath(origem);
  const arquivo=join(fonte,'jogo.db');
  if(!(await lstat(arquivo)).isFile())throw Error('O banco de origem precisa ser um arquivo SQLite regular.');
  const pasta=await destinoNovo(fonte,destino);
  const db=new DatabaseSync(arquivo,{readOnly:true});
  try{await backup(db,join(pasta,'jogo.db'),{rate:80});}finally{db.close();}
  const arquivos=['jogo.db',...await arquivosDeConfiguracao(fonte)];
  for(const rel of arquivos.slice(1)){
    await mkdir(dirname(join(pasta,rel)),{recursive:true,mode:0o700});
    if(rel.startsWith('telemetria/')){
      const dados=await readFile(join(fonte,rel));
      await writeFile(join(pasta,rel),dados.subarray(0,dados.lastIndexOf(10)+1),{mode:0o600,flag:'wx'});
    }else await copyFile(join(fonte,rel),join(pasta,rel));
  }
  const inventario=inventarioSQLite(join(pasta,'jogo.db'));
  const manifesto={versao:1,criadoEm:new Date().toISOString(),inventario,arquivos:{}};
  for(const rel of arquivos)manifesto.arquivos[rel]=sha(await readFile(join(pasta,rel)));
  await writeFile(join(pasta,'manifesto.json'),JSON.stringify(manifesto,null,2)+'\n',{mode:0o600,flag:'wx'});
  return {pasta,inventario};
}

export async function restaurarBackup(origem,destino) {
  const fonte=await realpath(origem);
  const m=JSON.parse(await readFile(join(fonte,'manifesto.json'),'utf8'));
  if(m.versao!==1||!m.arquivos?.['jogo.db'])throw Error('Manifesto de backup inválido.');
  for(const [rel,verificacao] of Object.entries(m.arquivos)){
    const arquivo=join(fonte,rel);
    if(!incluir(rel)||!(await lstat(arquivo)).isFile()||!contem(fonte,await realpath(arquivo))||sha(await readFile(arquivo))!==verificacao)
      throw Error('Arquivo divergente no backup.');
  }
  const inventario=inventarioSQLite(join(fonte,'jogo.db'));
  if(inventario.hash!==m.inventario?.hash)throw Error('O inventário do banco divergiu do manifesto.');
  const pasta=await destinoNovo(fonte,destino);
  for(const rel of Object.keys(m.arquivos)){
    await mkdir(dirname(join(pasta,rel)),{recursive:true,mode:0o700});
    await copyFile(join(fonte,rel),join(pasta,rel));
  }
  if(inventarioSQLite(join(pasta,'jogo.db')).hash!==inventario.hash)throw Error('O banco restaurado divergiu do backup.');
  return {pasta,inventario};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [, ,op,origem,destino]=process.argv;
  try {
    if(op==='inventario'&&origem)console.log(JSON.stringify(inventarioSQLite(origem),null,2));
    else if(['criar','restaurar'].includes(op)&&origem&&destino){
      const agir=op==='criar'?criarBackup:restaurarBackup;
      console.log(JSON.stringify(await agir(origem,destino),null,2));
    }else throw Error('Uso: backup-jogo.mjs criar|restaurar <origem> <destino-novo> ou inventario <jogo.db>.');
  }catch(e){console.error(e.message);process.exitCode=1;}
}
