'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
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
  video?: string;
  mobileVideo?: string;
  mobileVideoOverride?: string;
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
      {placement === 'popup' && (ad.video || ad.mobileVideoOverride) ? <CampaignVideo ad={ad} /> : fallbackImage && (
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
  return <AdvertisementPopup key={ad.updatedAt} version={ad.updatedAt} hasVideo={Boolean(ad.video || ad.mobileVideoOverride)}>{content}</AdvertisementPopup>;
}

function CampaignVideo({ ad }: { ad: Advertisement }) {
  const [portraitPhone] = useState(() => window.matchMedia('(width < 600px) and (max-aspect-ratio: 3/4)'));
  const [mobile, setMobile] = useState(portraitPhone.matches);
  useEffect(() => {
    const update = () => setMobile(portraitPhone.matches);
    portraitPhone.addEventListener('change', update);
    update();
    return () => portraitPhone.removeEventListener('change', update);
  }, [portraitPhone]);
  const src = mobile ? ad.mobileVideoOverride || ad.mobileVideo || ad.video : ad.video || ad.mobileVideoOverride;
  const poster = mobile ? ad.mobileImage || ad.image : ad.image || ad.mobileImage;
  const [failedSource, setFailedSource] = useState<string>();
  if (src === failedSource) return poster
    ? <img src={getAssetUrl(poster)} alt={ad.title || 'Campaign'} className="block w-full object-contain" />
    : <p className="p-6">Campaign video unavailable.</p>;
  return <video src={getAssetUrl(src!)} poster={poster ? getAssetUrl(poster) : undefined}
    aria-label={ad.title || 'Campaign video'} autoPlay loop muted playsInline disablePictureInPicture preload="metadata"
    onError={() => setFailedSource(src)} className="block max-h-[84dvh] w-full bg-black object-contain" />;
}

function AdvertisementPopup({ version, hasVideo, children }: { version: string; hasVideo: boolean; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false);
  function dismiss() {
    setVisible(false);
    try { sessionStorage.setItem('royace-dismissed-ad', version); } catch {}
    dialog.current?.close();
  }

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    try { if (sessionStorage.getItem('royace-dismissed-ad') === version) return; } catch {}
    node.showModal();
    setVisible(true);

    return () => {
      if (node.open) node.close();
    };
  }, [version]);

  return <dialog ref={dialog} aria-label="Advertisement" onCancel={dismiss}
    className={`fixed inset-0 m-auto overflow-auto rounded-lg bg-[#f4f0e7] text-[#173126] shadow-xl backdrop:bg-black/55 ${hasVideo
      ? 'max-h-[84dvh] w-[90vw] max-w-[1100px] md:w-[84vw]'
      : 'max-h-[90dvh] w-[98vw] max-w-[98vw] md:w-[min(94vw,1080px)] md:max-w-none'}`}>
    <button type="button" aria-label="Close advertisement" onClick={dismiss}
      className="group absolute right-1.5 top-1.5 z-10 grid h-11 w-11 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white sm:right-3 sm:top-3">
      <span className="grid h-9 w-9 place-items-center rounded-full border border-[#ddc48d] bg-[#172c24]/95 text-[#fff3d7] shadow-[0_2px_8px_rgba(0,0,0,0.32)] transition-colors group-hover:bg-[#304b3c] group-active:bg-[#102219] motion-reduce:transition-none">
        <X size={17} strokeWidth={1.7} aria-hidden="true" />
      </span>
    </button>
    {visible && children}
  </dialog>;
}
