import mongoose from 'mongoose';

const navItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    categorySlug: { type: String, default: '', trim: true },
    url: { type: String, required: true, trim: true },
    showSizeDropdown: { type: Boolean, default: false },
  },
  { _id: false }
);

const heroSlideSchema = new mongoose.Schema(
  {
    image: { type: String, required: true, trim: true },
    isGraphicBanner: { type: Boolean, default: false },
    tag: { type: String, default: '', trim: true },
    title: { type: String, default: '', trim: true },
    subtitle: { type: String, default: '', trim: true },
    cta: { type: String, default: 'Shop Now', trim: true },
    to: { type: String, default: '/shop', trim: true },
  },
  { _id: false }
);

const storeSettingsSchema = new mongoose.Schema(
  {
    storeName: { type: String, default: 'LAXMI Silks & Readymades' },
    tagline: { type: String, default: 'Elegance Woven Into Every Moment.' },
    whatsappNumber: { type: String, default: '919876543210' },
    supportEmail: { type: String, default: 'concierge@laxmisilks.com' },
    supportPhone: { type: String, default: '+91 98765 43210' },
    storeAddress: {
      type: String,
      default: '42 Heritage Silk Arcade, Jayanagar 4th Block, Bengaluru, Karnataka 560011',
    },
    instagramUrl: { type: String, default: 'https://instagram.com/laxmisilks' },
    facebookUrl: { type: String, default: 'https://facebook.com/laxmisilks' },
    codEnabled: { type: Boolean, default: true },
    freeShippingThreshold: { type: Number, default: 2999 },
    standardShippingCharge: { type: Number, default: 149 },
    productCardShape: {
      type: String,
      enum: ['rounded', 'sharp', 'soft', 'arch', 'pill'],
      default: 'rounded',
    },
    categoryShape: {
      type: String,
      enum: ['circle', 'rounded', 'square', 'arch', 'pill', 'boutique_arch'],
      default: 'circle',
    },
    heroSlides: {
      type: [heroSlideSchema],
      default: [
        {
          image: '/images/banner-festive-ethnic.jpg',
          isGraphicBanner: true,
          tag: 'Festive Ethnic Wear',
          title: 'Festive Ethnic Wear',
          subtitle: 'We know how to keep you comfortable yet stylish all day long!',
          cta: 'Shop Now',
          to: '/shop?category=ethnic-wears',
        },
        {
          image: '/images/banner-choose-fabric.jpg',
          isGraphicBanner: true,
          tag: 'Choose Your Fabric',
          title: 'Choose Your Fabric — Five fabrics, one perfect kurti',
          subtitle: 'Silk, Cotton, Linen, Georgette, Chiffon',
          cta: 'Shop the Collection',
          to: '/shop?category=kurtis',
        },
        {
          image: '/images/promo-banner.jpg',
          isGraphicBanner: false,
          tag: 'Festive Collection',
          title: 'Bridal & Festive Collections',
          subtitle: 'Heirloom weaves, festive anarkalis, and ethnic wear.',
          cta: 'Explore Collection',
          to: '/shop?category=wedding-collection',
        },
      ],
    },
    announcementMessages: {
      type: [String],
      default: [
        'Welcome to LAXMI Silks & Readymades',
        'Free Shipping Above ₹2,999',
        'Pure Silk Sarees & Everyday Ethnic Wear',
        'Cash on Delivery Available',
      ],
    },
    navItems: {
      type: [navItemSchema],
      default: [
        { label: 'Home', categorySlug: '', url: '/', showSizeDropdown: false },
        { label: 'New Arrivals', categorySlug: '', url: '/shop?isNewArrival=true', showSizeDropdown: false },
        { label: 'Best Seller', categorySlug: '', url: '/shop?sort=popularity', showSizeDropdown: false },
        { label: 'Silk Sarees', categorySlug: 'silk-sarees', url: '/shop?category=silk-sarees', showSizeDropdown: false },
        { label: 'Two-Piece Set', categorySlug: 'two-piece-set', url: '/shop?category=two-piece-set', showSizeDropdown: true },
        { label: 'Three-Piece Set', categorySlug: 'three-piece-set', url: '/shop?category=three-piece-set', showSizeDropdown: true },
        { label: 'Kurtis', categorySlug: 'kurtis', url: '/shop?category=kurtis', showSizeDropdown: true },
      ],
    },
  },
  { timestamps: true }
);

export default mongoose.model('StoreSettings', storeSettingsSchema);
