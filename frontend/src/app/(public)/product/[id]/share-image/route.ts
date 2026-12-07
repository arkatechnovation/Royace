import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getProduct } from '@/lib/shareProduct';
import { renderShareImage } from '@/lib/renderShareImage';
import { API_URL, ASSET_URL, getAssetUrl } from '@/lib/urls';

type Asset = { originalName?: string; width?: number; height?: number; isPrimary?: boolean; order?: number; url?: string; webpUrl?: string };

function photoRank(asset: Asset) {
  const name = asset.originalName || '';
  const secondary = /(?:detail|close[ _-]?up|collage|dimensions?|diagram|drawing|swatch|spec[ _-]?sheet)/i.test(name);
  const front = /(?:front|hero|full[ _-]?view)/i.test(name);
  const undersized = Boolean(asset.width && asset.height && Math.max(asset.width, asset.height) < 360);
  return (secondary ? -8 : 0) + (undersized ? -4 : 0) + (front ? 2 : 0) + (asset.isPrimary ? 1 : 0);
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return fallbackCard();

  const assets: Asset[] = [...(product.imageAssets || [])].sort(
    (a, b) => photoRank(b) - photoRank(a) || (a.order || 0) - (b.order || 0),
  );
  const candidates = new Set<string>([
    ...assets.flatMap(asset => [asset.webpUrl, asset.url]), product.primaryImage,
    ...(product.images || []), product.image,
  ].filter((value): value is string => typeof value === 'string' && Boolean(value.trim())));
  const details = { category: product.category?.name, name: product.name, finish: product.finish, lightSource: product.lightSource };
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://royace.in';
  const base = new URL(ASSET_URL || API_URL, site);
  const origins = [site, API_URL, ASSET_URL, 'https://api.royace.in']
    .filter(Boolean).map(value => new URL(value, site).origin);
  const deadline = Date.now() + 5000;
  let image: Buffer | undefined;
  for (const candidate of candidates) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    try {
      const url = new URL(getAssetUrl(candidate), base);
      if (!origins.includes(url.origin)) continue;
      const response = await fetch(url, {
        redirect: 'error', signal: AbortSignal.timeout(Math.min(remaining, 2000)),
      });
      if (!response.ok) continue;
      image = await renderShareImage(Buffer.from(await response.arrayBuffer()), details);
      break;
    } catch {
      // A missing or unreadable photo should not hide the remaining catalog views.
    }
  }
  const jpeg = image || await renderShareImage(undefined, details).catch(() => null);
  if (!jpeg) return fallbackCard();
  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Content-Length': String(jpeg.length), 'Cache-Control': 'public, max-age=300, s-maxage=3600' },
  });
}

async function fallbackCard() {
  const jpeg = await readFile(path.join(process.cwd(), 'public/images/royace-social.jpg'));
  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' },
  });
}
