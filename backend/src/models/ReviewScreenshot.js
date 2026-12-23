import mongoose from 'mongoose';

const reviewScreenshotSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true },
    customerName: { type: String, default: 'Verified Customer', trim: true },
    caption: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('ReviewScreenshot', reviewScreenshotSchema);
