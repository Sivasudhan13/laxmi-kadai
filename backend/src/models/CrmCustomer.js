import mongoose from 'mongoose';

const interactionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['WhatsApp', 'Call', 'In-Store', 'Note'], default: 'Note' },
    note: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const crmCustomerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    address: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    tags: [{ type: String, trim: true }],
    notes: { type: String, default: '' },
    totalSpent: { type: Number, default: 0, min: 0 },
    visitCount: { type: Number, default: 0, min: 0 },
    lastPurchaseAt: { type: Date, default: null },
    interactions: [interactionSchema],
  },
  { timestamps: true }
);

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default mongoose.model('CrmCustomer', crmCustomerSchema);
