import { AdvertisementPlacement } from '@/components/layout/AdvertisementPlacement';
import { Metadata } from 'next';
import { BrandStoryRedesign } from '@/components/home/BrandStoryRedesign';

import { BlogSliderSection } from '@/components/home/BlogSliderSection';
import { CollectionShowcase } from '@/components/home/CollectionShowcase';
// import { FeaturedCategories } from '@/components/home/FeaturedCategories';
import { FeaturedProducts } from '@/components/home/FeaturedProducts';
import { HeroSection } from '@/components/home/HeroSection';
import HomePromoMosaic from '@/components/home/HomePromoMosaic';
import { NewsletterSection } from '@/components/home/NewsletterSection';
import { ServiceHighlights } from '@/components/home/ServiceHighlights';
import { Testimonials } from '@/components/home/Testimonials';
import { WhyChooseUs } from '@/components/home/WhyChooseUs';
import { fetchPublicCategories } from '@/lib/publicCategories';
import ExperienceStoresSection from '@/components/home/BannerVideoSection';


export const metadata: Metadata = {
  alternates: { canonical: '/' },
  title: 'Royace Luxury Lighting | Lighting Showroom in Delhi, Kirti Nagar',
  description:
    'Explore Decorative wall lights, lamps, pendant, dining and hanging lights. Your go-to jhoomar & chandelier shop in Kirti Nagar for luxury house lighting in Delhi market.',
  keywords: [
    'Royace Luxury Lighting',
    'Lighting Showroom in Delhi',
    'Lighting Shop in Kirti Nagar',
    'Lighting Store in New Delhi',
    'Lighting Showroom Near Me',
    'Light Shop Near Me',
    'Jhoomar Shop in Kirti Nagar',
    'Chandelier Shop in Delhi',
    'Decorative Wall Lights in Delhi',
    'Hanging Lights in Kirti Nagar',
    'Pendant Lighting Shop',
    'Dining Light Near Kirti Nagar',
    'Decorative Lamps for Home in Delhi',
    'Gym Lighting in Delhi',
    'Facade Lighting in Delhi',
    'Office Lighting in Delhi',
  ],
};

export default async function HomePage() {
  const collections = await fetchPublicCategories({ cache: 'no-store' });

  return (
    <div className="home-page">
      <HeroSection />
      <AdvertisementPlacement placement="banner" />
      <HomePromoMosaic categories={collections} />
      <BrandStoryRedesign />
      <ServiceHighlights />
      <ExperienceStoresSection />
      {/* <FeaturedCategories /> */}
      <FeaturedProducts collections={collections} />
      <CollectionShowcase />
      <WhyChooseUs />
      <BlogSliderSection />
      <Testimonials />
      <NewsletterSection />
    </div>
  );
}
