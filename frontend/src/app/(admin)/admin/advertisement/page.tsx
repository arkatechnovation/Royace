'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/adminApi';
import { getAssetUrl } from '@/lib/urls';
import type { Advertisement } from '@/components/layout/AdvertisementPlacement';

function localDate(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function PlacementEditor({ placement, initial }: { placement: Advertisement['_id']; initial?: Advertisement }) {
  const [enabled, setEnabled] = useState(initial?.enabled ?? false);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [message, setMessage] = useState(initial?.message ?? '');
  const [image, setImage] = useState(initial?.image ?? '');
  const [mobileImage, setMobileImage] = useState(initial?.mobileImage ?? '');
  const [clips, setClips] = useState({ video: initial?.video || '', mobileVideo: initial?.mobileVideo || '', mobileVideoOverride: initial?.mobileVideoOverride || '' });
  const [link, setLink] = useState(initial?.link ?? '');
  const [start, setStart] = useState(localDate(initial?.startsAt));
  const [end, setEnd] = useState(localDate(initial?.endsAt));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus('');
    try {
      await adminApi.put('/advertisements/admin/' + placement, { enabled, title, message, image, mobileImage, link, ...(placement === 'popup' ? clips : {}),
        startsAt: start ? new Date(start).toISOString() : null, endsAt: end ? new Date(end).toISOString() : null });
      setStatus('Saved.');
    } catch (err: any) { setStatus(String(err.response?.data?.message || 'Could not save advertisement.')); }
    finally { setBusy(false); }
  }

  async function upload(setArtwork: (url: string) => void, file?: File) {
    if (!file) return;
    setBusy(true);
    setStatus('');
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await adminApi.post('/advertisements/admin/image', form);
      setArtwork(res.data.image);
      setStatus('Image ready. Save to apply.');
    } catch { setStatus('Image upload failed. Choose an image under 8 MB.'); }
    finally { setBusy(false); }
  }

  async function uploadVideo(device: 'desktop' | 'mobile', file?: File) {
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) { setStatus('Choose a video under 40 MB.'); return; }
    setBusy(true);
    setStatus('Uploading video…');
    try {
      const form = new FormData();
      form.append('video', file);
      form.append('variant', device);
      const result = await adminApi.post('/advertisements/admin/video', form, {
        onUploadProgress: event => {
          if (event.total && event.loaded >= event.total) setStatus('Optimizing video…');
        },
      });
      setClips(current => device === 'mobile'
        ? { ...current, mobileVideoOverride: result.data.mobileVideo }
        : { ...current, video: result.data.video, mobileVideo: result.data.mobileVideo });
      setStatus('Video ready. Save changes to apply.');
    } catch (err: any) {
      setStatus(String(err.response?.data?.message || 'Video upload failed. Please retry.'));
    } finally { setBusy(false); }
  }

  function artworkField(label: string, url: string, setArtwork: (url: string) => void) {
    return <div>
      <label className="block">{label}<input type="file" accept="image/*" className="block text-sm" onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = '';
        void upload(setArtwork, file);
      }} /></label>
      {url && <>
        <img className="my-2 max-h-28 max-w-full" src={getAssetUrl(url)} alt={label + ' preview'} />
        <button type="button" className="text-sm underline" aria-label={'Remove ' + label.toLowerCase()} onClick={() => setArtwork('')}>Remove image</button>
      </>}
    </div>;
  }

  return <form onSubmit={save} className="admin-card p-5">
    <fieldset disabled={busy} className="space-y-4">
      <legend className="mb-2 text-lg font-semibold">{placement === 'banner' ? 'Homepage banner' : 'Storefront popup'}</legend>
      <label className="flex items-center gap-2"><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} /> Enabled</label>
      <label className="block">Title<input className="admin-input" maxLength={160} value={title} onChange={e => setTitle(e.target.value)} /></label>
      <label className="block">Message<textarea className="admin-input" maxLength={600} value={message} onChange={e => setMessage(e.target.value)} /></label>
      {placement === 'popup' && <div className="space-y-2">
        {(['desktop', 'mobile'] as const).map(device => {
          const label = device === 'mobile' ? 'Mobile campaign video' : 'Desktop campaign video';
          const clip = device === 'mobile' ? clips.mobileVideoOverride : clips.video;
          return <div key={device} className="space-y-1">
            <label className="block">{label}<input type="file" accept="video/mp4,video/quicktime,video/webm,.mov" className="block text-sm" onChange={e => {
              const file = e.target.files?.[0];
              e.target.value = '';
              void uploadVideo(device, file);
            }} /></label>
            {clip && <>
              <video aria-label={label + ' preview'} controls muted playsInline preload="metadata" src={getAssetUrl(clip)} className="max-h-40 max-w-full" />
              <button type="button" className="text-sm underline" onClick={() => setClips(current => device === 'mobile'
                ? { ...current, mobileVideoOverride: '' }
                : { ...current, video: '', mobileVideo: '' })}>Remove {label.toLowerCase()}</button>
            </>}
          </div>;
        })}
        <p className="text-sm text-gray-600">Upload a separate portrait clip for phones, or use one video across both devices. MP4, MOV or WebM, up to 40 MB each. The first 30 seconds are optimized for muted playback.</p>
      </div>}
      {artworkField('Desktop image', image, setImage)}
      {artworkField('Mobile image', mobileImage, setMobileImage)}
      <p className="text-sm text-gray-600">If you upload one image, it appears on both mobile and desktop.</p>
      <label className="block">Offer link (optional)<input className="admin-input" placeholder="/shop" value={link} onChange={e => setLink(e.target.value)} /></label>
      <label className="block">Starts at<input type="datetime-local" className="admin-input" value={start} onChange={e => setStart(e.target.value)} /></label>
      <label className="block">Ends at<input type="datetime-local" className="admin-input" value={end} onChange={e => setEnd(e.target.value)} /></label>
      <button className="btn-admin">{busy ? 'Working…' : 'Save changes'}</button>
    </fieldset>
    <p role="status" className="mt-2 text-sm">{status}</p>
  </form>;
}

export default function AdvertisementPage() {
  const query = useQuery<Advertisement[]>({ queryKey: ['admin-advertisements'], queryFn: async () => (await adminApi.get('/advertisements/admin')).data,
    staleTime: 0, gcTime: 0 });
  return <div className="space-y-4"><h1 className="text-xl font-bold">Advertisement</h1>
    <p className="text-sm text-gray-600">Schedules use your local time. Leave the start blank to show immediately, or the end blank to keep showing until disabled.</p>
    {query.isPending ? <p>Loading advertisements…</p> : query.isError ? <button onClick={() => query.refetch()}>Could not load advertisements. Retry</button> :
      <div className="grid gap-5 lg:grid-cols-2">{(['banner', 'popup'] as const).map(placement =>
        <PlacementEditor key={placement} placement={placement} initial={query.data.find(ad => ad._id === placement)} />)}</div>}
  </div>;
}
