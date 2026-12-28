import mongoose from 'mongoose';

const colorVariantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true },
    imageIndex: { type: Number, default: 0 },
  },
  { _id: false }
);

const sizeVariantSchema = new mongoose.Schema(
  {
    size: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    colors: [{ type: String, trim: true }],
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, required: true, unique: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    collectionRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Collection', default: null },
    description: { type: String, required: true },
    fabricDetails: { type: String, default: '' },
    careInstructions: { type: String, default: 'Dry clean only. Store in a breathable muslin cloth away from direct sunlight.' },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 99 },
    images: { type: [imageSchema], validate: [(v) => v.length > 0, 'At least one image is required'] },
    colors: [colorVariantSchema],
    sizes: [sizeVariantSchema],
    weightKg: { type: Number, default: 0.5, min: 0.05 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    isActive: { type: Boolean, default: true },
    isNewArrival: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    salesCount: { type: Number, default: 0, min: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

productSchema.pre('save', function (next) {
  if (this.originalPrice > this.price && this.originalPrice > 0) {
    this.discountPercent = Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
  } else {
    this.discountPercent = 0;
  }
  if (this.sizes && this.sizes.length > 0) {
    this.stock = this.sizes.reduce((sum, s) => sum + (s.stock || 0), 0);
  }
  next();
});

productSchema.index({ name: 'text', description: 'text', tags: 'text', fabricDetails: 'text' });

export default mongoose.model('Product', productSchema);
