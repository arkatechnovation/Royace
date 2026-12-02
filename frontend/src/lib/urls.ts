const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const localProxy = process.env.NODE_ENV === 'development' &&
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(backendUrl);

export const API_URL = localProxy && typeof window !== 'undefined' ? '/api' : backendUrl;

export const ASSET_URL =
  process.env.NEXT_PUBLIC_ASSET_URL || (localProxy ? '' : backendUrl.replace(/\/api\/?$/, ''));

export function getAssetUrl(path?: string | null) {
  if (!path) return '';
  const trimmed = path.trim();
  if (!trimmed) return '';
  if (/^(https?:|blob:|data:)/.test(trimmed)) return trimmed;
  if (trimmed.startsWith('uploads/')) return `${ASSET_URL}/${trimmed}`;
  if (trimmed.startsWith('/')) return `${ASSET_URL}${trimmed}`;
  return trimmed;
}
