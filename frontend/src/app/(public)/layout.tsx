import { HomeEnquiry } from '@/components/contact/HomeEnquiry';
import { AdvertisementPlacement } from '@/components/layout/AdvertisementPlacement';
import type { Metadata } from 'next';
import { ReactNode } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/layout/CartDrawer';
import { AuthModal } from '@/components/auth/AuthModal';
import { Toaster } from '@/components/ui/Toaster';
import { PageTransition } from '@/components/layout/PageTransition';
import { WhatsAppButton } from '@/components/layout/WhatsAppButton';

export const metadata: Metadata = {
  alternates: { canonical: './' },
};

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-site">
      <Navbar />
      <PageTransition>{children}</PageTransition>
      <Footer />
      <CartDrawer />
      <AuthModal />
      <Toaster />
      <HomeEnquiry />
      <WhatsAppButton />
      <AdvertisementPlacement placement="popup" />
    </div>
  );
}
