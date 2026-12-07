import { getProduct } from '@/lib/shareProduct';
import { renderShareImage } from '@/lib/renderShareImage';
import { API_URL, ASSET_URL, getAssetUrl } from '@/lib/urls';

type Asset = { isPrimary?: boolean; order?: number; url?: string; webpUrl?: string };

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return new Response(null, { status: 404 });

  const assets: Asset[] = [...(product.imageAssets || [])].sort(
    (a, b) => Number(!!b.isPrimary) - Number(!!a.isPrimary) || (a.order || 0) - (b.order || 0),
  );
  const photo = [product.primaryImage, ...assets.map(a => a.webpUrl || a.url),
    ...(product.images || []), product.image].find(value => typeof value === 'string' && value.trim());
  const details = { category: product.category?.name, name: product.name, finish: product.finish, lightSource: product.lightSource };
  let image: Buffer | undefined;
  if (photo) {
    try {
      const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://royace.in';
      const origins = [site, API_URL, ASSET_URL, 'https://api.royace.in']
        .filter(Boolean).map(value => new URL(value, site).origin);
      const url = new URL(getAssetUrl(photo), ASSET_URL || API_URL);
      if (origins.includes(url.origin)) {
        const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
        if (response.ok) image = await renderShareImage(Buffer.from(await response.arrayBuffer()), details);
      }
    } catch {
      // Keep the branded preview available when a catalog photo cannot be loaded.
    }
  }
  return new Response(new Uint8Array(image || await renderShareImage(undefined, details)), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300' },
  });
}
