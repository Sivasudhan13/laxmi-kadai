import User from '../models/User.js';
import Category from '../models/Category.js';
import Collection from '../models/Collection.js';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import { ensureExtendedBoutiqueCatalog } from './extendedCatalog.js';

export { ensureExtendedBoutiqueCatalog };

export async function seedIfEmpty() {
  const [existingCategories, existingSettings] = await Promise.all([
    Category.countDocuments(),
    StoreSettings.findOne(),
  ]);
  if (existingCategories > 0 || existingSettings?.skipAutoSeed) {
    return;
  }

  console.log('Seeding initial LAXMI Silks & Readymades catalog...');

  await StoreSettings.create({
    storeName: 'LAXMI Silks & Readymades',
    tagline: 'Elegance Woven Into Every Moment.',
    whatsappNumber: '919150312075',
    supportEmail: 'onlykumeshkumar@gmail.com',
    supportPhone: '+91 91503 12075',
    storeAddress: '18E Ramana Complex, Sirupooluvapatti Pirivu, 15 - Velampalayam, Tirupur - 641652',
    instagramUrl: 'https://www.instagram.com/laxmi_silks_tirupur_?avpt=eDFnaXFvY24zeTlj',
    facebookUrl: 'https://facebook.com/laxmisilk',
    codEnabled: true,
    freeShippingThreshold: 2999,
    standardShippingCharge: 70,
    tnShippingPerKg: 70,
    otherShippingPerKg: 120,
    announcementMessages: [
      'Discover Timeless Indian Elegance',
      'New Collection Now Available',
      'Handpicked Styles for Every Occasion',
      'Complimentary Shipping Above ₹2,999',
      'Explore the Art of Traditional Fashion',
    ],
  });

  const adminEmail = 'admin@laxmisilks.com';
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await User.hashPassword('Admin@Laxmi2026');
    await User.create({
      name: 'LAXMI Atelier Admin',
      email: adminEmail,
      phone: '+91 98765 43210',
      passwordHash,
      role: 'admin',
      isVerified: true,
    });
  }

  const categories = await Category.insertMany([
    {
      name: 'Silk Sarees',
      slug: 'silk-sarees',
      description: 'Pure mulberry and Kanjeevaram silk weaves accented with authentic zari.',
      image: '/images/cat-silk-sarees.jpg',
      displayOrder: 1,
      isActive: true,
      isFeatured: true,
    },
    {
      name: 'Cotton Sarees',
      slug: 'cotton-sarees',
      description: 'Breathable handloom cottons crafted for effortless daytime grace.',
      image: '/images/cat-cotton-sarees.jpg',
      displayOrder: 2,
      isActive: true,
      isFeatured: true,
    },
    {
      name: 'Designer Sarees',
      slug: 'designer-sarees',
      description: 'Contemporary silhouettes, organza drapes, and modern festive couture.',
      image: '/images/cat-designer-sarees.jpg',
      displayOrder: 3,
      isActive: true,
      isFeatured: true,
    },
    {
      name: 'Salwar Materials',
      slug: 'salwar-materials',
      description: 'Unstitched heirloom suit sets with handwoven dupattas.',
      image: '/images/cat-salwar.jpg',
      displayOrder: 4,
      isActive: true,
      isFeatured: true,
    },
    {
      name: 'Kurtis',
      slug: 'kurtis',
      description: 'Refined Chanderi and silk-blend kurtis for everyday elegance.',
      image: '/images/cat-kurtis.jpg',
      displayOrder: 5,
      isActive: true,
      isFeatured: true,
    },
    {
      name: 'Readymade Collections',
      slug: 'readymade-collections',
      description: 'Tailored anarkalis and celebration-ready ensembles.',
      image: '/images/cat-readymade.jpg',
      displayOrder: 6,
      isActive: true,
      isFeatured: true,
    },
    {
      name: 'Festive Wear',
      slug: 'festive-wear',
      description: 'Luminous Banarasi and brocade creations for every celebration.',
      image: '/images/cat-festive.jpg',
      displayOrder: 7,
      isActive: true,
      isFeatured: true,
    },
    {
      name: 'Wedding Collection',
      slug: 'wedding-collection',
      description: 'Bridal Kanjeevarams and heirloom trousseau masterpieces.',
      image: '/images/cat-wedding.jpg',
      displayOrder: 8,
      isActive: true,
      isFeatured: true,
    },
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  const collections = await Collection.insertMany([
    {
      name: 'Royal Kanjeevaram',
      slug: 'royal-kanjeevaram',
      subtitle: 'Heirloom Pure Silk Weaves',
      description: 'Woven by master artisans in Kanchipuram with pure mulberry silk and antique gold zari.',
      heroImage: '/images/hero-saree.jpg',
      editorialImage: '/images/cat-wedding.jpg',
      isActive: true,
      isFeatured: true,
      displayOrder: 1,
    },
    {
      name: 'Noor Organza & Tissue',
      slug: 'noor-organza-tissue',
      subtitle: 'Luminous Evening Drapes',
      description: 'Feather-light champagne tissue and hand-embellished organza sarees for modern celebrations.',
      heroImage: '/images/signature-campaign.jpg',
      editorialImage: '/images/cat-designer-sarees.jpg',
      isActive: true,
      isFeatured: true,
      displayOrder: 2,
    },
    {
      name: 'Utsav Heritage',
      slug: 'utsav-heritage',
      subtitle: 'The Festive Lookbook',
      description: 'Jewel-toned Banarasi silks and tailored ensembles designed for unforgettable gatherings.',
      heroImage: '/images/lookbook-central.jpg',
      editorialImage: '/images/promo-banner.jpg',
      isActive: true,
      isFeatured: true,
      displayOrder: 3,
    },
  ]);

  const colMap = Object.fromEntries(collections.map((c) => [c.slug, c._id]));

  const products = [
    {
      name: 'Arundhati Burgundy Kanjeevaram Silk Saree',
      slug: 'arundhati-burgundy-kanjeevaram-silk-saree',
      sku: 'LXM-KS-101',
      category: catMap['silk-sarees'],
      collectionRef: colMap['royal-kanjeevaram'],
      description:
        'Handwoven in pure mulberry silk, the Arundhati Kanjeevaram features a deep burgundy body framed by an intricate temple border in antique champagne gold zari.',
      fabricDetails: '100% Pure Mulberry Silk with tested gold zari. Includes 0.9m unstitched silk blouse piece.',
      price: 24500,
      originalPrice: 28900,
      images: [
        { url: '/images/hero-saree.jpg', alt: 'Arundhati Burgundy Kanjeevaram Silk Saree' },
        { url: '/images/lookbook-central.jpg', alt: 'Arundhati Burgundy Saree Drape Detail' },
      ],
      colors: [
        { name: 'Burgundy', hex: '#671F32', imageIndex: 0 },
        { name: 'Deep Wine', hex: '#3F1525', imageIndex: 1 },
      ],
      sizes: [{ size: 'Free Size (6.2m)', stock: 12 }],
      stock: 12,
      isActive: true,
      isNewArrival: true,
      isFeatured: true,
      tags: ['kanjeevaram', 'silk', 'bridal', 'burgundy', 'zari'],
    },
    {
      name: 'Marakata Emerald Gold Zari Silk Saree',
      slug: 'marakata-emerald-gold-zari-silk-saree',
      sku: 'LXM-KS-102',
      category: catMap['silk-sarees'],
      collectionRef: colMap['royal-kanjeevaram'],
      description:
        'A regal emerald green Kanjeevaram weave adorned with delicate gold floral buttas and a grand rich-pallu designed for auspicious ceremonies.',
      fabricDetails: 'Pure Kanchipuram Mulberry Silk, 3-ply warp & weft. Length 6.2m with blouse piece.',
      price: 21900,
      originalPrice: 24900,
      images: [
        { url: '/images/cat-silk-sarees.jpg', alt: 'Marakata Emerald Gold Zari Silk Saree' },
        { url: '/images/brand-story.jpg', alt: 'Marakata Silk Weave Close-up' },
      ],
      colors: [
        { name: 'Emerald Green', hex: '#1E4D3B', imageIndex: 0 },
        { name: 'Champagne Gold', hex: '#C5A46D', imageIndex: 1 },
      ],
      sizes: [{ size: 'Free Size (6.2m)', stock: 9 }],
      stock: 9,
      isActive: true,
      isNewArrival: true,
      isFeatured: true,
      tags: ['emerald', 'silk', 'kanjeevaram', 'festive'],
    },
    {
      name: 'Noor Champagne Tissue Organza Saree',
      slug: 'noor-champagne-tissue-organza-saree',
      sku: 'LXM-DS-201',
      category: catMap['designer-sarees'],
      collectionRef: colMap['noor-organza-tissue'],
      description:
        'Luminous champagne gold tissue organza finished with hand-sewn micro sequins and scalloped zari edging for effortless evening glamour.',
      fabricDetails: 'Pure Silk Organza Tissue with hand-embroidered sequin border. Includes raw silk blouse fabric.',
      price: 16800,
      originalPrice: 19500,
      images: [
        { url: '/images/cat-designer-sarees.jpg', alt: 'Noor Champagne Tissue Organza Saree' },
        { url: '/images/signature-campaign.jpg', alt: 'Noor Tissue Saree Editorial View' },
      ],
      colors: [
        { name: 'Champagne Gold', hex: '#C5A46D', imageIndex: 0 },
        { name: 'Ivory', hex: '#FAF8F3', imageIndex: 1 },
      ],
      sizes: [{ size: 'Free Size (6.2m)', stock: 15 }],
      stock: 15,
      isActive: true,
      isNewArrival: true,
      isFeatured: true,
      tags: ['designer', 'organza', 'tissue', 'reception', 'gold'],
    },
    {
      name: 'Kaveri Ivory Rose Handloom Cotton Saree',
      slug: 'kaveri-ivory-rose-handloom-cotton-saree',
      sku: 'LXM-CS-301',
      category: catMap['cotton-sarees'],
      collectionRef: null,
      description:
        'Crisp yet feather-soft handspun cotton saree in warm ivory, elevated with a muted rose-gold temple selvedge for refined everyday wear.',
      fabricDetails: '100% Handloom Combed Cotton (100 count). Breathable all-season drape.',
      price: 4850,
      originalPrice: 5600,
      images: [
        { url: '/images/cat-cotton-sarees.jpg', alt: 'Kaveri Ivory Rose Handloom Cotton Saree' },
        { url: '/images/brand-story.jpg', alt: 'Kaveri Handloom Texture' },
      ],
      colors: [
        { name: 'Ivory Rose', hex: '#F3DFDD', imageIndex: 0 },
      ],
      sizes: [{ size: 'Free Size (6.2m)', stock: 24 }],
      stock: 24,
      isActive: true,
      isNewArrival: true,
      isFeatured: false,
      tags: ['cotton', 'handloom', 'daily', 'ivory'],
    },
    {
      name: 'Sindooram Crimson Bridal Kanjeevaram',
      slug: 'sindooram-crimson-bridal-kanjeevaram',
      sku: 'LXM-WC-401',
      category: catMap['wedding-collection'],
      collectionRef: colMap['royal-kanjeevaram'],
      description:
        'Our signature bridal heirloom in auspicious sindoor crimson, woven with traditional yali and peacock motifs in antique gold zari.',
      fabricDetails: 'Heavyweight Pure Mulberry Bridal Silk with Korvai border.',
      price: 38500,
      originalPrice: 42000,
      images: [
        { url: '/images/cat-wedding.jpg', alt: 'Sindooram Crimson Bridal Kanjeevaram' },
        { url: '/images/hero-saree.jpg', alt: 'Sindooram Bridal Drape' },
      ],
      colors: [
        { name: 'Crimson', hex: '#8B1E2B', imageIndex: 0 },
        { name: 'Burgundy', hex: '#671F32', imageIndex: 1 },
      ],
      sizes: [{ size: 'Free Size (6.2m)', stock: 6 }],
      stock: 6,
      isActive: true,
      isNewArrival: true,
      isFeatured: true,
      tags: ['bridal', 'wedding', 'kanjeevaram', 'crimson'],
    },
    {
      name: 'Zardozi Burgundy Silk Anarkali Ensemble',
      slug: 'zardozi-burgundy-silk-anarkali-ensemble',
      sku: 'LXM-RC-501',
      category: catMap['readymade-collections'],
      collectionRef: colMap['utsav-heritage'],
      description:
        'A floor-grazing tailored silk anarkali in deep burgundy with delicate gold zari neckline embroidery and an organza zari dupatta.',
      fabricDetails: 'Pure Chanderi Silk outer with soft Mulmul lining and Organza Dupatta.',
      price: 12900,
      originalPrice: 14900,
      images: [
        { url: '/images/cat-readymade.jpg', alt: 'Zardozi Burgundy Silk Anarkali Ensemble' },
        { url: '/images/promo-banner.jpg', alt: 'Zardozi Anarkali Close-up' },
      ],
      colors: [
        { name: 'Burgundy', hex: '#671F32', imageIndex: 0 },
      ],
      sizes: [
        { size: 'S', stock: 4 },
        { size: 'M', stock: 6 },
        { size: 'L', stock: 5 },
        { size: 'XL', stock: 3 },
      ],
      stock: 18,
      isActive: true,
      isNewArrival: true,
      isFeatured: true,
      tags: ['anarkali', 'readymade', 'festive', 'burgundy'],
    },
    {
      name: 'Chandni Ivory Chanderi Embroidered Kurti',
      slug: 'chandni-ivory-chanderi-embroidered-kurti',
      sku: 'LXM-KT-601',
      category: catMap['kurtis'],
      collectionRef: null,
      description:
        'Timeless straight-cut Chanderi silk kurti in warm ivory featuring delicate tonal resham and antique gold zari embroidery.',
      fabricDetails: 'Handwoven Chanderi Silk-Cotton with breathable cotton voile lining.',
      price: 3950,
      originalPrice: 4500,
      images: [
        { url: '/images/cat-kurtis.jpg', alt: 'Chandni Ivory Chanderi Embroidered Kurti' },
        { url: '/images/cat-cotton-sarees.jpg', alt: 'Chandni Kurti Fabric Detail' },
      ],
      colors: [
        { name: 'Ivory', hex: '#FAF8F3', imageIndex: 0 },
      ],
      sizes: [
        { size: 'S', stock: 8 },
        { size: 'M', stock: 10 },
        { size: 'L', stock: 9 },
        { size: 'XL', stock: 6 },
      ],
      stock: 33,
      isActive: true,
      isNewArrival: true,
      isFeatured: false,
      tags: ['kurti', 'chanderi', 'ivory', 'casual luxury'],
    },
    {
      name: 'Kesar Mustard & Magenta Banarasi Festive Set',
      slug: 'kesar-mustard-magenta-banarasi-festive-set',
      sku: 'LXM-FW-701',
      category: catMap['festive-wear'],
      collectionRef: colMap['utsav-heritage'],
      description:
        'Radiant mustard gold Banarasi silk paired with a contrasting rani-magenta zari border, crafted for sangeet mornings and festive evenings.',
      fabricDetails: 'Katan Banarasi Silk with meenakari zari weave.',
      price: 15400,
      originalPrice: 17900,
      images: [
        { url: '/images/cat-festive.jpg', alt: 'Kesar Mustard & Magenta Banarasi Festive Set' },
        { url: '/images/editorial-diya.jpg', alt: 'Kesar Festive Detail' },
      ],
      colors: [
        { name: 'Mustard Gold', hex: '#D4A039', imageIndex: 0 },
        { name: 'Deep Wine', hex: '#3F1525', imageIndex: 1 },
      ],
      sizes: [
        { size: 'S', stock: 3 },
        { size: 'M', stock: 5 },
        { size: 'L', stock: 4 },
        { size: 'XL', stock: 2 },
      ],
      stock: 14,
      isActive: true,
      isNewArrival: true,
      isFeatured: true,
      tags: ['festive', 'banarasi', 'mustard', 'sangeet'],
    },
    {
      name: 'Varanasi Ivory Zari Unstitched Salwar Set',
      slug: 'varanasi-ivory-zari-unstitched-salwar-set',
      sku: 'LXM-SM-801',
      category: catMap['salwar-materials'],
      collectionRef: colMap['utsav-heritage'],
      description:
        'Three-piece unstitched Banarasi silk-brocade suit material in serene ivory and champagne gold, complete with a 2.5m woven zari dupatta.',
      fabricDetails: '2.5m Kurta fabric, 2.5m Shantoon bottom, 2.5m Banarasi Zari Dupatta.',
      price: 7800,
      originalPrice: 8900,
      images: [
        { url: '/images/cat-salwar.jpg', alt: 'Varanasi Ivory Zari Unstitched Salwar Set' },
        { url: '/images/brand-story.jpg', alt: 'Varanasi Silk Texture' },
      ],
      colors: [
        { name: 'Ivory Gold', hex: '#EFE7D6', imageIndex: 0 },
      ],
      sizes: [{ size: 'Unstitched (3-Piece)', stock: 16 }],
      stock: 16,
      isActive: true,
      isNewArrival: false,
      isFeatured: false,
      tags: ['salwar', 'unstitched', 'banarasi', 'ivory'],
    },
    {
      name: 'Devika Deep Wine Heritage Silk Saree',
      slug: 'devika-deep-wine-heritage-silk-saree',
      sku: 'LXM-KS-103',
      category: catMap['silk-sarees'],
      collectionRef: colMap['utsav-heritage'],
      description:
        'Rich deep wine handloom silk saree featuring subtle chevron zari motifs and an heirloom pallu.',
      fabricDetails: 'Pure Mulberry Handloom Silk, 6.2m including blouse piece.',
      price: 19800,
      originalPrice: 22500,
      images: [
        { url: '/images/lookbook-central.jpg', alt: 'Devika Deep Wine Heritage Silk Saree' },
        { url: '/images/promo-banner.jpg', alt: 'Devika Deep Wine Drape' },
      ],
      colors: [
        { name: 'Deep Wine', hex: '#3F1525', imageIndex: 0 },
      ],
      sizes: [{ size: 'Free Size (6.2m)', stock: 10 }],
      stock: 10,
      isActive: true,
      isNewArrival: false,
      isFeatured: true,
      tags: ['wine', 'silk', 'handloom', 'evening'],
    },
  ];

  await Product.insertMany(products);
  await ensureExtendedBoutiqueCatalog();
  console.log('Seeded categories, collections, luxury products, and store settings.');
}

// Allow running directly via `npm run seed`
if (process.argv[1]?.endsWith('seedData.js')) {
  import('dotenv/config').then(async () => {
    const { connectDB, disconnectDB } = await import('../config/db.js');
    await connectDB();
    await seedIfEmpty();
    await ensureExtendedBoutiqueCatalog();
    await disconnectDB();
    process.exit(0);
  });
}
