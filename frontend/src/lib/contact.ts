const registeredAddress = 'Royace Lighting, 2/1 Main Road, Kirti Nagar, Delhi-110015';
const mapQuery = encodeURIComponent(registeredAddress);

export const SITE_CONTACT = {
  brandName: 'Royace Lighting',
  companyName: 'Royace Lighting',
  gstNumber: 'Available on GST invoice',
  email: 'inquiry@royace.in',
  phone: '+91 98916 19199',
  phoneHref: 'tel:+919891619199',
  registeredAddress,
  supportTimings: 'Monday to Saturday, 10:00 AM to 7:00 PM IST',
  instagramUrl: 'https://www.instagram.com/royace.lighting?igsh=MTBjZXhtcHZta3dpNw==',
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${mapQuery}`,
  mapEmbedUrl: `https://www.google.com/maps?q=${mapQuery}&output=embed`,
};

export const mailTo = (subject: string) =>
  `mailto:${SITE_CONTACT.email}?subject=${encodeURIComponent(subject)}`;
