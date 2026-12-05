import { defaultOfferTitle, discountPercent } from '@/lib/productOffer';

interface OfferProduct {
  retailPrice: number;
  sellingPrice: number;
  offerTitle?: string;
  hideOfferText?: boolean;
}

export default function ProductOffer({ product, compact = false }: { product: OfferProduct; compact?: boolean }) {
  const savings = product.retailPrice - product.sellingPrice;
  if (savings <= 0) return null;

  const amount = '₹' + savings.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  if (product.hideOfferText) {
    return <p className="mt-2 text-sm font-medium">You save {amount}</p>;
  }

  const title = product.offerTitle?.trim() || defaultOfferTitle;
  const percent = String(discountPercent(product.retailPrice, product.sellingPrice));
  return (
    <svg viewBox="0 0 2082 585" role="img"
      aria-label={`${title}. Flat ${percent}% off. You save ${amount}. T&C apply.`}
      className={`block h-auto w-full ${compact ? 'mt-2 max-w-[360px]' : 'mt-3 max-w-lg'}`}
      textAnchor="middle" style={{ fontFamily: 'var(--font-heading)' }}>
      <image href="/images/offer-ornate-ticket.webp" width="2082" height="585" preserveAspectRatio="none" />
      <text x="820" y="135" fill="#fff1ce" fontSize="58" letterSpacing="4"
        textLength={title.length >= 12 ? 635 : undefined} lengthAdjust="spacingAndGlyphs">
        {title.toUpperCase()}
      </text>
      <text x="823" y="329" fill="#ffda82" fontSize="148"
        textLength={percent.length > 3 ? 835 : undefined} lengthAdjust="spacingAndGlyphs">
        <tspan fontSize="0.48em">Flat </tspan>{percent}<tspan fontSize="0.73em">%</tspan>
        <tspan dx="15" fontSize="0.5em" fontStyle="italic">off</tspan>
      </text>
      <text x="823" y="409" fill="#fff2d8" fontSize="53">T&amp;C apply</text>
      <text x="1705" y="259" fill="#742416" fontSize="82" fontStyle="italic">You save</text>
      <text x="1705" y="396" fill="#742416" fontSize="126" fontWeight="550"
        textLength={amount.length >= 8 ? 607 : undefined} lengthAdjust="spacingAndGlyphs">{amount}</text>
    </svg>
  );
}
