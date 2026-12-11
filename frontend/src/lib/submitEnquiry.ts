import { SITE_CONTACT } from '@/lib/contact';

export async function submitEnquiry(
  fields: Record<string, FormDataEntryValue | undefined | null>,
  options?: Pick<RequestInit, 'keepalive'>,
) {
  const response = await fetch(`https://formsubmit.co/ajax/${SITE_CONTACT.email}`, {
    ...options,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      _subject: 'New Royace Lighting website enquiry',
      _template: 'table',
      _captcha: 'false',
      _replyto: fields.email,
      _url: window.location.href,
      ...fields,
    }),
  });

  const result = await response.json();

  if (!response.ok || (result.success !== true && result.success !== 'true')) {
    throw new Error('Unable to send your enquiry. Please try again.');
  }
}
