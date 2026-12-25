import express from 'express';
import StoreSettings from '../models/StoreSettings.js';
import { isRazorpayConfigured } from '../utils/razorpay.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    let settings = await StoreSettings.findOne();
    if (!settings) {
      settings = await StoreSettings.create({});
    }
    const obj = settings.toObject();
    const origin = process.env.BACKEND_URL || `${req.protocol}://${req.get('host')}`;
    if (Array.isArray(obj.heroSlides)) {
      obj.heroSlides = obj.heroSlides.map((slide) => {
        if (!slide?.image) return slide;
        let img = slide.image;
        if (img.startsWith('/api/media') || img.startsWith('/uploads')) {
          img = `${origin}${img}`;
        } else {
          const localMatch = img.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/(?:api\/media|uploads)\/.*)$/);
          if (localMatch && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
            img = `${origin}${localMatch[1]}`;
          }
        }
        return { ...slide, image: img };
      });
    }
    res.json({
      settings: {
        ...obj,
        razorpayEnabled: isRazorpayConfigured(),
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
