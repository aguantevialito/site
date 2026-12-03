// Genera public/badge.png: el escudo completo con fondo transparente (se quita solo el blanco exterior).
const sharp = require("sharp");

(async () => {
  const { data, info } = await sharp("public/logo.jpg").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const px = (x, y) => (y * w + x) * 4;
  const isLight = (i) => Math.min(data[i], data[i + 1], data[i + 2]) > 225;

  // 1) Relleno desde los bordes: todo el blanco conectado con el exterior pasa a transparente.
  const seen = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h || seen[y * w + x]) return;
    if (!isLight(px(x, y))) return;
    seen[y * w + x] = 1;
    stack.push(x, y);
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const y = stack.pop(), x = stack.pop();
    data[px(x, y) + 3] = 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }

  // 2) Limpia el halo: pixeles de borde grisaceos/claros (poco saturados) que quedaron junto a lo transparente.
  const transparentAt = (x, y) => x < 0 || y < 0 || x >= w || y >= h || data[px(x, y) + 3] === 0;
  for (let pass = 0; pass < 3; pass++) {
    const kill = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = px(x, y);
        if (data[i + 3] === 0) continue;
        if (!(transparentAt(x + 1, y) || transparentAt(x - 1, y) || transparentAt(x, y + 1) || transparentAt(x, y - 1))) continue;
        const max = Math.max(data[i], data[i + 1], data[i + 2]);
        const min = Math.min(data[i], data[i + 1], data[i + 2]);
        if (max - min < 45 && max > 70) kill.push(i); // gris/blanco de antialiasing, no negro ni dorado
      }
    }
    for (const i of kill) data[i + 3] = 0;
  }

  // 3) Recorte ajustado al contenido.
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[px(x, y) + 3] > 0) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  }
  const pad = 6;
  const left = Math.max(minX - pad, 0), top = Math.max(minY - pad, 0);
  const cw = Math.min(maxX - minX + 1 + pad * 2, w - left), ch = Math.min(maxY - minY + 1 + pad * 2, h - top);

  await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width: cw, height: ch })
    .resize({ height: 640 })
    .png({ compressionLevel: 9 })
    .toFile("public/badge.png");
  const meta = await sharp("public/badge.png").metadata();
  console.log("badge.png", meta.width + "x" + meta.height, "bbox", { minX, minY, maxX, maxY });
})();
