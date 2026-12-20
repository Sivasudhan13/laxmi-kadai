import mongoose from 'mongoose';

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
    announcementMessages: {
      type: [String],
      default: [
        'Discover Timeless Indian Elegance',
        'New Collection Now Available',
        'Handpicked Styles for Every Occasion',
        'Complimentary Shipping Above ₹2,999',
        'Explore the Art of Traditional Fashion',
      ],
    },
  },
  { timestamps: true }
);

export default mongoose.model('StoreSettings', storeSettingsSchema);
