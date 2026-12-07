import { PUBLIC_API_URL } from './publicCategories';

export async function getProduct(id: string) {
  try {
    const res = await fetch(
      `${PUBLIC_API_URL}/products/${encodeURIComponent(id)}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.data || data;
  } catch {
    return null;
  }
}
