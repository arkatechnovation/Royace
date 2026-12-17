'use client';

import { usePathname } from 'next/navigation';

const storeSchema = {
  "@context": "https://schema.org",
  "@type": "Store",
  "@id": "https://www.royace.in/#store",
  "name": "Royace Luxury Lighting",
  "url": "https://www.royace.in/",
  "description": "Royace Luxury Lighting is a lighting showroom in Delhi and a lighting shop in Kirti Nagar, offering decorative wall lights, chandeliers, jhoomars, lamps, pendant lights, dining lights and hanging lights for luxury home interiors.",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "2/1, Main Road, Block A, Kirti Nagar Industrial Area, Kirti Nagar",
    "addressLocality": "New Delhi",
    "addressRegion": "Delhi",
    "postalCode": "110015",
    "addressCountry": "IN"
  },
  "hasMap": "https://maps.app.goo.gl/SxFs4foLsmPKS52K6",
  "sameAs": [
    "https://maps.app.goo.gl/SxFs4foLsmPKS52K6"
  ]
};

export function HomeStoreSchema() {
  const pathname = usePathname();

  if (pathname !== '/' && pathname !== '/home') {
    return null;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(storeSchema).replace(/</g, '\\u003c'),
      }}
    />
  );
}
