import { SiteSettings } from './settings.schema';

export const DEFAULT_SETTINGS: SiteSettings = {
  logo: { url: '/images/logo.png', alt: 'Alif Layla' },
  favicon: { url: '/favicon.ico' },

  banners: [
    {
      _id: 'h1',
      title: 'Office Essentials at Wholesale Price',
      subtitle: 'Get the best deals on bulk orders for your business',
      image:
        'https://placehold.co/1200x400/e8212a/ffffff?text=Office+Essentials',
      link: '/category/office-supplies',
      cta: 'Shop Now',
      bgColor: '#e8212a',
      placement: 'hero',
      isActive: true,
      sortOrder: 1,
      clickCount: 0,
    },
    {
      _id: 'h2',
      title: 'Electronics & Gadgets',
      subtitle: 'Top brands at unbeatable wholesale prices',
      image:
        'https://placehold.co/1200x400/1a1a2e/ffffff?text=Electronics+%26+Gadgets',
      link: '/category/electronics',
      cta: 'Explore',
      bgColor: '#1a1a2e',
      placement: 'hero',
      isActive: true,
      sortOrder: 2,
      clickCount: 0,
    },
    {
      _id: 'h3',
      title: 'Cleaning Supplies Megasale',
      subtitle: 'Up to 40% off on bulk cleaning products',
      image:
        'https://placehold.co/1200x400/0f4c75/ffffff?text=Cleaning+Supplies',
      link: '/category/cleaning',
      cta: 'Grab Deal',
      bgColor: '#0f4c75',
      placement: 'hero',
      isActive: true,
      sortOrder: 3,
      clickCount: 0,
    },
    {
      _id: 'p1',
      title: 'Safety First',
      subtitle: 'PPE Equipment',
      image: 'https://placehold.co/600x200/ff6b35/ffffff?text=Safety+Equipment',
      link: '/category/safety',
      placement: 'promo_side',
      isActive: true,
      sortOrder: 1,
      clickCount: 0,
    },
  ],

  contact: {
    phone: '+8801700000000',
    email: 'support@aliflayla.com',
    whatsapp: '+8801700000000',
  },
  footer: {
    address: 'Dhaka, Bangladesh',
    description: 'Your trusted online grocery store.',
    socialLinks: {},
    copyrightText: '© 2025 Alif Layla. All rights reserved.',
  },
  seo: {
    title: 'Alif Layla — Online Grocery',
    description: 'Buy fresh groceries online',
    keywords: 'grocery, online, dhaka',
  },
  store: {
    name: 'Alif Layla',
    tagline: 'Wholesale marketplace for Home, Office & Industry',
    supportEmail: 'support@alifayla.com',
    supportPhone: '01713-150882',
    address: 'House 3, Road 9/B, Nikunja 1, Khilkhet, Dhaka 1229',
  },
  order: {
    freeDeliveryThreshold: 2000,
    standardDeliveryFee: 60,
    minOrderAmount: 0,
  },
  features: {
    flashSale: true,
    reviews: true,
    rewardPoints: true,
    guestCheckout: false,
    maintenanceMode: false,
  },
};
