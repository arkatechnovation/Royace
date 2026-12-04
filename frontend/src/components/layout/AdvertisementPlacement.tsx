'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { getAssetUrl } from '@/lib/urls';

export type Advertisement = {
  _id: 'banner' | 'popup';
  enabled: boolean;
  title: string;
  message: string;
  image: string;
  mobileImage?: string;
  link: string;
  startsAt: string | null;
  endsAt: string | null;
  updatedAt: string;
};

type Schedule = { active: Advertisement[]; now: number; nextChange: number | null; received: number };

export function AdvertisementPlacement({ placement }: { placement: Advertisement['_id'] }) {
  const { data, refetch } = useQuery<Schedule>({
    queryKey: ['public-advertisements'],
    queryFn: async () => {
      const { data } = await api.get('/advertisements');
      return { ...data, received: Date.now() };
    },
    refetchInterval: 30000,
  });
  const [clock, setClock] = useState(0);
  useEffect(() => {
    if (!data?.nextChange) return;
    const remaining = data.nextChange - data.now - (Date.now() - data.received);
    const timer = window.setTimeout(() => { setClock(Date.now()); void refetch(); }, Math.min(Math.max(remaining, 0), 2147483647));
    return () => clearTimeout(timer);
  }, [data, refetch]);

  const serverNow = data ? data.now + Math.max(clock, Date.now()) - data.received : 0;
  const ad = data?.active.find(item => item._id === placement && (!item.endsAt || Date.parse(item.endsAt) > serverNow));
  if (!ad) return null;
  const mobileArtworkMedia = placement === 'popup' ? '(width < 600px)' : '(max-width: 767px)';
  const { mobileImage } = ad;
  const fallbackImage = ad.image || mobileImage;
  const content = (
    <>
      {fallbackImage && (
        <picture>
          {mobileImage && ad.image && <source media={mobileArtworkMedia} srcSet={getAssetUrl(mobileImage)} />}
          <img src={getAssetUrl(fallbackImage)} alt={ad.title ? '' : 'Advertisement'} className="block w-full object-contain" />
        </picture>
      )}
      {(ad.title || ad.message || ad.link) && <div className="px-6 py-6 text-center sm:px-10">
        {ad.title && <h2 className="font-serif text-3xl">{ad.title}</h2>}
        {ad.message && <p className="mt-2 whitespace-pre-line">{ad.message}</p>}
        {ad.link && <a href={ad.link} className="mt-4 inline-block underline underline-offset-4">View offer</a>}
      </div>}
    </>
  );
  if (placement === 'banner') return <aside aria-label="Advertisement" className="bg-[#f4f0e7] text-[#173126]">{content}</aside>;
  return <AdvertisementPopup key={ad.updatedAt} version={ad.updatedAt}>{content}</AdvertisementPopup>;
}

function AdvertisementPopup({ version, children }: { version: string; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  function dismiss() {
    try { sessionStorage.setItem('royace-dismissed-ad', version); } catch {}
    dialog.current?.close();
  }

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    try { if (sessionStorage.getItem('royace-dismissed-ad') === version) return; } catch {}
    node.showModal();

    return () => {
      if (node.open) node.close();
    };
  }, [version]);

  return <dialog ref={dialog} aria-label="Advertisement" onCancel={dismiss}
    className="fixed inset-0 m-auto max-h-[90dvh] w-[98vw] max-w-[98vw] md:w-[min(94vw,1080px)] md:max-w-none overflow-auto rounded-lg bg-[#f4f0e7] text-[#173126] shadow-xl backdrop:bg-black/55">
    <button type="button" aria-label="Close advertisement" onClick={dismiss}
      className="absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-white text-xl text-black shadow">×</button>
    {children}
  </dialog>;
}
