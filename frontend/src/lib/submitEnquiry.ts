export async function submitEnquiry(fields: Record<string, FormDataEntryValue | undefined | null>) {
  const response = await fetch('/api/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  });
  const result = await response.json().catch(() => null);

  if (!response.ok || result?.success !== true) {
    const message = result?.message;
    const detail = response.status === 400 && Array.isArray(message) ? message[0] : undefined;
    throw new Error(detail || 'Unable to submit your enquiry. Please try again.');
  }
}
