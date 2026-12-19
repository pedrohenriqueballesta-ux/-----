// `titulo`: o nome da sala (a Sala do Selo da Jarra Selada usa o mesmo piso).
export function desenharPisoTreino(ctx, mundo, titulo = 'Sala de Treino') {
  const { w, h } = mundo;
  ctx.fillStyle = '#0b1b2c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#18344a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 40; x < w; x += 40) { ctx.moveTo(x, 0);ctx.lineTo(x, h); }
  for (let y = 40; y < h; y += 40) { ctx.moveTo(0, y);ctx.lineTo(w, y); }
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#52778b';
  ctx.strokeRect(12, 12, w-24, h-24);
  ctx.strokeStyle = '#ca9956';
  ctx.strokeRect(w/2-245, 190, 490, 270);
  ctx.fillStyle = '#f5d79d';
  ctx.font = 'bold 25px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(titulo.toLocaleUpperCase('pt-BR'), w/2, 128);
}

export function desenharBonecoTreino(ctx, x, y, selecionado, atingido) {
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle = '#02071288';
  ctx.beginPath();ctx.ellipse(0,2,24,9,0,0,Math.PI*2);ctx.fill();
  if (selecionado) {
    ctx.strokeStyle = '#f3c47b';ctx.lineWidth = 2;
    ctx.beginPath();ctx.ellipse(0,2,28,12,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.fillStyle = '#8e5731';ctx.fillRect(-5,-57,10,53);ctx.fillRect(-18,-7,36,6);
  for (const [raio,cor] of [[24,'#71462b'],[20,'#dca963'],[14,'#a53738'],[9,'#f2c779'],[4,atingido?'#fff8d4':'#882f37']]) {
    ctx.fillStyle=cor;ctx.beginPath();ctx.arc(0,-53,raio,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
