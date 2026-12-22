import mongoose from 'mongoose';

const invoiceItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    name: { type: String, required: true, trim: true },
    sku: { type: String, default: 'CUSTOM' },
    details: { type: String, default: '', trim: true },
    hsnCode: { type: String, default: '', trim: true },
    color: { type: String, default: '', trim: true },
    size: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    billType: { type: String, enum: ['retail', 'wholesale'], default: 'retail' },
    partyBusinessName: { type: String, default: '', trim: true },
    partyGstin: { type: String, default: '', uppercase: true, trim: true },
    wholesaleBuyer: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleBuyer', default: null },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: '', trim: true },
    crmCustomer: { type: mongoose.Schema.Types.ObjectId, ref: 'CrmCustomer', default: null },
    items: { type: [invoiceItemSchema], validate: [(v) => v.length > 0, 'At least one item is required'] },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    gstPercent: { type: Number, default: 0, min: 0 },
    gstAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    balanceDue: { type: Number, default: 0, min: 0 },
    paymentMethod: { type: String, enum: ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit', 'Split'], default: 'Cash' },
    paymentStatus: { type: String, enum: ['Paid', 'Partial', 'Unpaid'], default: 'Paid' },
    notes: { type: String, default: '' },
    whatsappUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Invoice', invoiceSchema);
