'use client';

import { ArrowRight, CheckCircle2, Mail, MapPin, MessageSquare, Phone, Tag, UserRound, X } from 'lucide-react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { submitEnquiry } from '@/lib/submitEnquiry';
import styles from './HomeEnquiry.module.css';

const fields = [
  { name: 'firstName', icon: UserRound, placeholder: 'First name', label: 'First name', autoComplete: 'given-name', type: 'text', maxLength: 59 },
  { name: 'lastName', icon: UserRound, placeholder: 'Last name', label: 'Last name', autoComplete: 'family-name', type: 'text', maxLength: 59 },
  { name: 'phone', icon: Phone, placeholder: 'Phone', label: 'Mobile number', autoComplete: 'tel', type: 'tel', minLength: 7, maxLength: 30 },
  { name: 'email', icon: Mail, placeholder: 'Email address', label: 'Email address', autoComplete: 'email', type: 'email', maxLength: 180 },
  { name: 'city', icon: MapPin, placeholder: 'City', label: 'City', autoComplete: 'address-level2', type: 'text', maxLength: 120 },
  { name: 'pinCode', icon: Tag, placeholder: 'PIN code', label: 'PIN code', autoComplete: 'postal-code', type: 'text', pin: true, maxLength: 6 },
] as const;

function EnquiryPanel() {
  const [open, setOpen] = useState(true);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const confirmation = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open || status !== 'sent') return;

    confirmation.current?.focus();
    const timeout = window.setTimeout(() => setOpen(false), 4000);
    return () => window.clearTimeout(timeout);
  }, [open, status]);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus());
  }

  function reopen() {
    if (status !== 'sending') setStatus('idle');
    setOpen(true);
    requestAnimationFrame(() => closeButton.current?.focus());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const enquiry = {
      name: [data.get('firstName'), data.get('lastName')].join(' ').trim(),
      phone: String(data.get('phone')).trim(),
      email: String(data.get('email')).trim(),
      subject: 'Homepage lighting enquiry',
      city: String(data.get('city')).trim(),
      pinCode: String(data.get('pinCode')),
      source: 'homepage-enquiry',
    };
    setStatus('sending');

    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enquiry),
      });

      if (!response.ok || (await response.json()).success !== true) {
        throw new Error('Enquiry was not saved');
      }

      // The enquiry is already saved in Admin even if the email service fails.
      void submitEnquiry(enquiry, { keepalive: true }).catch(() => {
        console.warn('Homepage enquiry saved, but the email notification failed.');
      });
      form.reset();
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  }

  if (!open) {
    return (
      <button
        ref={launcher}
        type="button"
        aria-label="Open lighting enquiry"
        onClick={reopen}
        className="fixed bottom-[calc(clamp(1rem,3vw,1.5rem)+4rem)] right-[clamp(1rem,3vw,1.5rem)] z-[120] grid h-[54px] w-[54px] place-items-center !rounded-full bg-[#17382b] text-white shadow-md transition-colors hover:bg-[#254b3b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6b778]"
      >
        <MessageSquare aria-hidden="true" className="size-6" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+clamp(1rem,3vw,1.5rem))] right-[clamp(1rem,3vw,1.5rem)] z-[110]">
      <section
        id="home-enquiry"
        aria-labelledby="home-enquiry-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') close();
        }}
        className={`${styles.card} max-h-[calc(100dvh-3rem-env(safe-area-inset-bottom))] w-[calc(100vw-2rem)] max-w-[16.5rem] overflow-y-auto overscroll-contain rounded-[1.125rem] border text-[#153625] sm:max-w-[18rem]`}
      >
        <header className={`${styles.header} relative overflow-hidden px-3 pb-4 pt-2.5 text-[#fff3dc] sm:pb-5`}>
          <Image
            src="/images/enquiry-pendants.webp"
            alt=""
            width={96}
            height={118}
            className="pointer-events-none absolute right-5 top-0 h-auto w-[3.8rem] sm:w-[4.3rem] drop-shadow-[0_0_12px_rgba(239,175,63,0.34)]"
          />
          <button
            ref={closeButton}
            type="button"
            aria-label="Close lighting enquiry"
            onClick={close}
            className="absolute right-0 top-0 z-10 grid size-11 place-items-center rounded-full text-[#e0d5bf] hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e5cb94]"
          >
            <X aria-hidden="true" className="size-[18px]" />
          </button>
          <div className="relative w-fit after:mt-1 after:block after:h-px after:w-6 after:bg-[#ddb66f]">
            <Image
              src="/royace-logo.png"
              alt="Royace Lighting"
              width={710}
              height={351}
              className="-ml-2 block h-[1.125rem] w-24 object-cover"
            />
          </div>
          <h2 id="home-enquiry-title" className="relative mt-1 font-serif text-[1.2rem] sm:text-[1.3rem] leading-tight tracking-tight">
            Lighting Enquiry
          </h2>
          <p className="relative mt-1 max-w-[9.5rem] text-[0.6875rem] leading-[0.875rem] sm:max-w-[11rem] sm:text-xs sm:leading-4 text-[#f3e3c6]">Get help choosing the right fixture.</p>
        </header>

        {status === 'sent' ? (
          <div className="space-y-3 px-4 pb-4 pt-1">
            <div ref={confirmation} role="status" tabIndex={-1} className="space-y-2">
              <CheckCircle2 aria-hidden="true" className="size-7 text-[#956728]" />
              <p className="font-serif text-xl">Enquiry sent</p>
              <p className="text-sm">Thank you. The Royace team will be in touch.</p>
            </div>
            <button
              type="button"
              onClick={close}
              className="min-h-11 w-full rounded-md bg-[#e5cb94] px-4 text-sm font-semibold text-[#15271e] hover:bg-[#f2dcb1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5cb94]"
            >
              Done
            </button>
          </div>
        ) : (
          <form className="px-3 pb-3 pt-0.5" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
              {fields.map((field) => {
                const isPin = 'pin' in field;
                return (
                  <label className="min-w-0 text-xs font-semibold text-[#153625]" key={field.name}>
                    {field.label}
                    <span className={`${styles.fieldWrap} relative mt-1 block`}>
                      <field.icon aria-hidden="true" className={`${styles.fieldIcon} pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-[#365443]`} />
                      <input
                        required
                        placeholder={field.placeholder}
                        name={field.name}
                        type={field.type}
                        autoComplete={field.autoComplete}
                        inputMode={isPin ? 'numeric' : undefined}
                        pattern={isPin ? '[1-9][0-9]{5}' : undefined}
                        title={isPin ? 'Enter a valid six-digit Indian PIN code.' : undefined}
                        minLength={'minLength' in field ? field.minLength : undefined}
                        maxLength={field.maxLength}
                        className={`${styles.field} block h-11 w-full border pl-7 pr-1.5 text-base font-normal text-[#173526] placeholder:text-xs placeholder:text-[#766b58] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#96703a] sm:text-sm`}
                      />
                    </span>
                  </label>
                );
              })}
            </div>
            {status === 'error' && (
              <p role="alert" className="mt-4 text-sm text-[#922c28]">We couldn’t save your enquiry. Please try again.</p>
            )}
            <button
              type="submit"
              disabled={status === 'sending'}
              className={`${styles.submit} relative mt-2 flex min-h-11 w-full items-center justify-center rounded-full border px-9 py-2 text-base text-[#fff3dc] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#98713a] disabled:opacity-60`}
            >
              {status === 'sending' ? 'Sending enquiry…' : 'Send Enquiry'}
              <ArrowRight aria-hidden="true" className="absolute right-4 size-4 text-[#efc57f]" />
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export function HomeEnquiry() {
  const pathname = usePathname();
  return pathname === '/' || pathname === '/home' ? <EnquiryPanel /> : null;
}
