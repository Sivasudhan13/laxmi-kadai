import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, default: '', trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    gstin: { type: String, default: '', uppercase: true, trim: true },
    address: { type: String, default: '', trim: true },
    category: { type: String, default: 'Silk Weavers', trim: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Supplier', supplierSchema);
