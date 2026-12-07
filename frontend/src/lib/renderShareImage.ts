import sharp from 'sharp';
import path from 'node:path';

type ShareDetails = { category?: string; name?: string; finish?: string; lightSource?: string };

function label(value: string, limit: number) {
  const text = value.length > limit ? value.slice(0, limit - 1) + '…' : value;
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function renderShareImage(photo?: Buffer, details: ShareDetails = {}) {
  const publicPath = path.join(process.cwd(), 'public');
  const words = (details.category?.trim() || 'Lighting collection').split(/\s+/);
  const split = Math.ceil(words.length / 2);
  const lines = [words.slice(0, split).join(' '), words.slice(split).join(' ')].filter(Boolean);
  const size = Math.min(74, 650 / Math.min(23, Math.max(...lines.map(line => line.length))));
  const heading = lines.map((line, i) =>
    `<text x="77" y="${lines.length === 1 ? 270 : 232 + i * 73}" font-size="${size}">${label(line, 23)}</text>`).join('');
  const name = details.name?.trim() || '';
  const finish = [details.finish, details.lightSource].filter(Boolean).join(' · ');
  const detailLines: string[] = [];
  for (const word of finish.replace(/\+/g, ' + ').split(/\s+/).filter(Boolean)) {
    const last = detailLines.length - 1;
    if (last >= 0 && detailLines[last].length + word.length < 34) detailLines[last] += ' ' + word;
    else detailLines.push(word);
  }
  const caption = detailLines.slice(0, 3).map((line, i) =>
    `<text x="78" y="${431 + i * 24}" font-family="Arial,sans-serif" font-size="21" fill="#483b31">${label(line, 34)}</text>`).join('');
  const pillWidth = Math.min(365, Math.max(176, name.length * 15 + 42));
  const ornament = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <path d="M78 128H350 M78 504H165" stroke="#d9aa5f" stroke-width="2"/>
    <path d="m350 124 4 4-4 4-4-4Z" fill="#d9aa5f"/>
    <g font-family="Georgia,serif" fill="#452e21">${heading}</g>
    ${name ? `<rect x="77" y="348" width="${pillWidth}" height="42" rx="21" fill="none" stroke="#deae67" stroke-width="1.5"/>
    <text x="${77 + pillWidth / 2}" y="377" text-anchor="middle" font-family="Arial,sans-serif" font-size="${Math.min(24, 490 / Math.min(name.length, 27))}" letter-spacing="2" fill="#473325">${label(name, 27)}</text>` : ''}
    ${caption}
    <text x="77" y="543" font-family="Arial,sans-serif" font-size="21" letter-spacing="3" fill="#473325">ROYACE.IN</text></svg>`);
  const mask = await sharp(path.join(publicPath, 'royace-logo.png')).trim().resize(209).png().toBuffer({ resolveWithObject: true });
  const logo = await sharp({ create: { width: 209, height: mask.info.height, channels: 4, background: '#442e22' } })
    .composite([{ input: mask.data, blend: 'dest-in' }]).png().toBuffer();
  const photoLayer: sharp.OverlayOptions[] = [];
  if (photo) {
    const { data, info } = await sharp(photo).rotate()
      .trim({ background: '#ffffff', threshold: 3 }).resize(550, 505, { fit: 'inside' })
      .toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const corners = [0, info.width - 1, info.width * (info.height - 1), info.width * info.height - 1];
    const whiteCorners = corners.filter(pixel => {
      const i = pixel * 4;
      return data[i + 3] === 255 && Math.min(data[i], data[i + 1], data[i + 2]) >= 247;
    });
    if (whiteCorners.length >= 3) {
      // Key just the near-white studio sweep, retaining glass edges, shadows and metal tones.
      for (let i = 0; i < data.length; i += 4) {
        const white = Math.min(data[i], data[i + 1], data[i + 2]);
        if (white > 247) data[i + 3] = Math.round(data[i + 3] * Math.max(0, 251 - white) / 4);
      }
    }
    const fixture = await sharp(data, { raw: info }).png().toBuffer();
    photoLayer.push({ input: fixture, left: Math.round(819 - info.width / 2), top: Math.round(312 - info.height / 2) });
  }
  const background = path.join(publicPath, 'images/royace-share-template.webp');
  const card = await sharp(background).composite([...photoLayer,
    { input: ornament }, { input: logo, left: 77, top: 60 }]).png().toBuffer();
  return sharp(card).resize(1000, 525).jpeg({ quality: 75, progressive: false }).toBuffer();
}
