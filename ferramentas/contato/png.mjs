// PNG mínimo, só com o zlib do Node (sem dependências), para as imagens de contato dos mapas.
// Lê: tons de cinza, RGB, paleta, cinza+alfa e RGBA, profundidade 1–8 (paleta/cinza) ou 8 (cor), sem entrelaçamento —
// o que Paint, Photoshop, GIMP, Aseprite e o próprio editor do jogo salvam. Escreve: cinza 8 bits ou RGB 8 bits.
import { deflateSync, inflateSync } from 'node:zlib';

const ASSINATURA = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const TABELA_CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = TABELA_CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function bloco(tipo, dados) {
  const t = Buffer.from(tipo, 'ascii'), tam = Buffer.alloc(4), crc = Buffer.alloc(4);
  tam.writeUInt32BE(dados.length); crc.writeUInt32BE(crc32(Buffer.concat([t, dados])));
  return Buffer.concat([tam, t, dados, crc]);
}

// Devolve { largura, altura, rgba } (Uint8Array, 4 bytes por pixel).
export function lerPng(buf) {
  if (!buf.subarray(0, 8).equals(ASSINATURA)) throw new Error('não é um PNG');
  let p = 8, ihdr = null, paleta = null, transp = null; const idat = [];
  while (p < buf.length) {
    const tam = buf.readUInt32BE(p), tipo = buf.toString('ascii', p + 4, p + 8), dados = buf.subarray(p + 8, p + 8 + tam);
    if (tipo === 'IHDR') ihdr = { w: dados.readUInt32BE(0), h: dados.readUInt32BE(4), prof: dados[8], cor: dados[9], entrelacado: dados[12] };
    else if (tipo === 'PLTE') paleta = dados;
    else if (tipo === 'tRNS') transp = dados;
    else if (tipo === 'IDAT') idat.push(dados);
    else if (tipo === 'IEND') break;
    p += 12 + tam;
  }
  const { w, h, prof, cor, entrelacado } = ihdr;
  if (entrelacado) throw new Error('PNG entrelaçado não é aceito: salve sem "interlace"');
  const canais = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[cor];
  if (!canais || (cor !== 0 && cor !== 3 && prof !== 8)) throw new Error(`PNG de cor ${cor} com ${prof} bits não é aceito`);
  const bpp = Math.max(1, (canais * prof) >> 3), linha = Math.ceil(w * canais * prof / 8);
  const cru = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(linha * h);
  for (let y = 0; y < h; y++) {
    const filtro = cru[y * (linha + 1)], ent = cru.subarray(y * (linha + 1) + 1, (y + 1) * (linha + 1)), o = y * linha;
    for (let i = 0; i < linha; i++) {
      const a = i >= bpp ? px[o + i - bpp] : 0, b = y ? px[o - linha + i] : 0, c = y && i >= bpp ? px[o - linha + i - bpp] : 0;
      let v = ent[i];
      if (filtro === 1) v += a; else if (filtro === 2) v += b; else if (filtro === 3) v += (a + b) >> 1;
      else if (filtro === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[o + i] = v & 0xff;
    }
  }
  const rgba = new Uint8Array(w * h * 4), max = (1 << prof) - 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = (y * w + x) * 4;
    if (prof < 8) {
      const bit = x * prof, v = (px[y * linha + (bit >> 3)] >> (8 - prof - (bit & 7))) & max;
      if (cor === 3) { rgba.set(paleta.subarray(v * 3, v * 3 + 3), d); rgba[d + 3] = transp && v < transp.length ? transp[v] : 255; }
      else { const g = Math.round(v * 255 / max); rgba[d] = rgba[d + 1] = rgba[d + 2] = g; rgba[d + 3] = 255; }
      continue;
    }
    const s = y * linha + x * canais;
    if (cor === 0) { rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s]; rgba[d + 3] = 255; }
    else if (cor === 2) { rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2]; rgba[d + 3] = 255; }
    else if (cor === 3) { const v = px[s]; rgba.set(paleta.subarray(v * 3, v * 3 + 3), d); rgba[d + 3] = transp && v < transp.length ? transp[v] : 255; }
    else if (cor === 4) { rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s]; rgba[d + 3] = px[s + 1]; }
    else { rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2]; rgba[d + 3] = px[s + 3]; }
  }
  return { largura: w, altura: h, rgba };
}

// `canais` 1 (cinza) ou 3 (RGB); `px` com largura × altura × canais bytes.
export function escreverPng(largura, altura, canais, px) {
  const linha = largura * canais, cru = Buffer.alloc((linha + 1) * altura);
  for (let y = 0; y < altura; y++) { cru[y * (linha + 1)] = 0; Buffer.from(px.buffer, px.byteOffset + y * linha, linha).copy(cru, y * (linha + 1) + 1); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largura, 0); ihdr.writeUInt32BE(altura, 4); ihdr[8] = 8; ihdr[9] = canais === 1 ? 0 : 2;
  return Buffer.concat([ASSINATURA, bloco('IHDR', ihdr), bloco('IDAT', deflateSync(cru, { level: 9 })), bloco('IEND', Buffer.alloc(0))]);
}
