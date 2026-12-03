export const defaultOfferTitle = 'Festive Offer';

export function discountPercent(retailPrice: number, sellingPrice: number) {
  return retailPrice > 0 ? Number(((1 - sellingPrice / retailPrice) * 100).toFixed(2)) : 0;
}
