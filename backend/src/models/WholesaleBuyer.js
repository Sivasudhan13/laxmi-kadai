import mongoose from 'mongoose';

const wholesaleBuyerSchema = new mongoose.Schema(
  {
    businessName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    gstin: { type: String, default: '', uppercase: true, trim: true },
    city: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    creditLimit: { type: Number, default: 100000, min: 0 },
    outstandingBalance: { type: Number, default: 0, min: 0 },
    totalPurchased: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('WholesaleBuyer', wholesaleBuyerSchema);
