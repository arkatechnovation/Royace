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
  const size = Math.min(74, 680 / Math.min(23, Math.max(...lines.map(line => line.length))));
  const heading = lines.map((line, i) =>
    `<text x="270" y="${lines.length === 1 ? 376 : 336 + i * 78}" font-size="${size}">${label(line, 23)}</text>`).join('');
  const name = details.name?.trim() || '';
  const finish = [details.finish, details.lightSource].filter(Boolean).join(' · ');
  const gold = '<linearGradient id="gold" x2=".86" y2="1"><stop stop-color="#6f4414"/><stop offset=".13" stop-color="#ffecaa"/><stop offset=".27" stop-color="#b88739"/><stop offset=".46" stop-color="#fff0bc"/><stop offset=".65" stop-color="#a06d2b"/><stop offset=".81" stop-color="#f7d78e"/><stop offset="1" stop-color="#80521c"/></linearGradient>';
  const svg = (body: string) => Buffer.from(`<svg width="1200" height="900" xmlns="http://www.w3.org/2000/svg">${body}</svg>`);
  const ornament = svg(`<defs>${gold}</defs>
    <g fill="url(#gold)" stroke="url(#gold)"><path d="M86 224H450 M96 684H448"/><path d="m268 213 11 11-11 11-11-11Z"/><path d="m269 686-20-13 20 9-13-20 14 16 1-25 3 25 13-18-10 22 19-10-23 15Z"/></g>
    <g font-family="Georgia,serif" text-anchor="middle" fill="#f9e8ba">${heading}
    ${name ? `<path d="M117 479l18-24h270l18 24-18 24H135Z" fill="url(#gold)" stroke="#f5d589" stroke-width="2"/><path d="M122 479l15-20h266l15 20-15 20H137Z" fill="none" stroke="#805622"/><text x="270" y="489" fill="#173125" font-size="${Math.min(32, 420 / Math.min(name.length, 27))}">${label(name, 27)}</text>` : ''}
    <text x="270" y="563" font-size="${Math.min(27, 645 / Math.max(1, Math.min(43, finish.length)))}" font-style="italic">${label(finish, 43)}</text>
    <text x="270" y="746" font-size="24" letter-spacing="6">ROYACE.IN</text></g>`);
  const mask = await sharp(path.join(publicPath, 'royace-logo.png')).trim().resize(318).png().toBuffer({ resolveWithObject: true });
  const logo = await sharp(Buffer.from(`<svg width="318" height="${mask.info.height}"><defs>${gold}</defs><rect width="318" height="100%" fill="url(#gold)"/></svg>`)).composite([{ input: mask.data, blend: 'dest-in' }]).png().toBuffer();
  const gallery = await sharp(photo || path.join(publicPath, 'images/homepage-img/showcase.jfif')).rotate()
    .resize(618, 655, { fit: 'contain', background: 'white' }).flatten({ background: 'white' }).png().toBuffer();
  return sharp(path.join(publicPath, 'images/royace-share-template.webp')).composite([ { input: gallery, left: 542, top: 117, blend: 'multiply' },
    { input: ornament }, { input: logo, left: 111, top: 112 }]).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
}
