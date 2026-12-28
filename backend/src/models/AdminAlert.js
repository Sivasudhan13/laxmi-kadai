import mongoose from 'mongoose';

const adminAlertSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['order_confirmed', 'low_stock'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    orderNumber: { type: String, default: '' },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, default: '' },
    size: { type: String, default: '' },
    remainingStock: { type: Number, default: null },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

adminAlertSchema.index({ createdAt: -1 });
adminAlertSchema.index({ isRead: 1, createdAt: -1 });

export default mongoose.model('AdminAlert', adminAlertSchema);
