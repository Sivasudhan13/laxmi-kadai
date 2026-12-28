export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  displayOrder: number;
  isActive: boolean;
  isFeatured: boolean;
}

export interface Collection {
  _id: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  heroImage: string;
  editorialImage?: string;
  isActive: boolean;
  isFeatured: boolean;
}

export interface ProductImage {
  url: string;
  publicId?: string;
  alt?: string;
}

export interface ProductColor {
  name: string;
  hex: string;
  imageIndex: number;
}

export interface ProductSize {
  size: string;
  stock: number;
  colors?: string[];
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  category: { _id: string; name: string; slug: string };
  collectionRef?: { _id: string; name: string; slug: string; subtitle?: string } | null;
  description: string;
  fabricDetails: string;
  careInstructions: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  images: ProductImage[];
  colors: ProductColor[];
  sizes: ProductSize[];
  weightKg?: number;
  stock: number;
  isActive: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  salesCount: number;
  averageRating: number;
  reviewCount: number;
  tags: string[];
}

export interface Address {
  _id?: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  isVerified: boolean;
  addresses: Address[];
  wishlist: string[];
}

export interface CartItem {
  productId: string;
  product: {
    _id: string;
    name: string;
    slug: string;
    price: number;
    originalPrice: number;
    discountPercent: number;
    image: string;
    stock: number;
    weightKg?: number;
    category?: { name: string; slug: string };
  };
  quantity: number;
  selectedColor: string;
  selectedSize: string;
}

export interface Review {
  _id: string;
  product: { _id: string; name: string; slug: string; images?: ProductImage[] } | string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface NavItem {
  label: string;
  categorySlug?: string;
  url: string;
  showSizeDropdown?: boolean;
}

export interface HeroSlide {
  image: string;
  isGraphicBanner?: boolean;
  tag?: string;
  title: string;
  subtitle?: string;
  cta?: string;
  to: string;
}

export type CardShape = 'rounded' | 'sharp' | 'soft' | 'arch' | 'pill';
export type CategoryShape = 'circle' | 'rounded' | 'square' | 'arch' | 'pill' | 'boutique_arch';

export interface StoreSettings {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  supportEmail: string;
  supportPhone: string;
  storeAddress: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl?: string;
  codEnabled: boolean;
  enableSizeS?: boolean;
  freeShippingThreshold: number;
  standardShippingCharge: number;
  tnShippingPerKg?: number;
  otherShippingPerKg?: number;
  productCardShape?: CardShape;
  categoryShape?: CategoryShape;
  heroSlides?: HeroSlide[];
  announcementMessages: string[];
  navItems?: NavItem[];
  razorpayEnabled?: boolean;
  razorpayKeyId?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customerInfo: { name: string; email: string; phone: string };
  shippingAddress: Address;
  items: Array<{
    product: string;
    name: string;
    slug: string;
    image: string;
    price: number;
    originalPrice: number;
    quantity: number;
    selectedColor: string;
    selectedSize: string;
  }>;
  subtotal: number;
  shippingCharge: number;
  totalAmount: number;
  paymentMethod: 'razorpay' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  orderStatus: string;
  statusHistory: Array<{ status: string; note: string; updatedAt: string }>;
  trackingNumber?: string;
  courierName?: string;
  createdAt: string;
}
