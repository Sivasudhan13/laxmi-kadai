import express from 'express';
import StoreSettings from '../models/StoreSettings.js';
import { isRazorpayConfigured } from '../utils/razorpay.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    let settings = await StoreSettings.findOne();
    if (!settings) {
      settings = await StoreSettings.create({});
    } else {
      let dirty = false;
      if (settings.whatsappNumber === '919876543210') {
        settings.whatsappNumber = '919150312075';
        dirty = true;
      }
      if (settings.supportPhone === '+91 98765 43210') {
        settings.supportPhone = '+91 91503 12075';
        dirty = true;
      }
      if (settings.supportEmail === 'concierge@laxmisilks.com') {
        settings.supportEmail = 'onlykumeshkumar@gmail.com';
        dirty = true;
      }
      if (settings.storeAddress?.includes('Heritage Silk Arcade')) {
        settings.storeAddress =
          '18E Ramana Complex, Sirupooluvapatti Pirivu, 15 - Velampalayam, Tirupur - 641652';
        dirty = true;
      }
      if (!settings.instagramUrl || /laxmisilks/i.test(settings.instagramUrl)) {
        settings.instagramUrl = 'https://www.instagram.com/laxmi_silks_tirupur_?avpt=eDFnaXFvY24zeTlj';
        dirty = true;
      }
      if (!settings.facebookUrl || /laxmisilk$/i.test(settings.facebookUrl) || /laxmisilks/i.test(settings.facebookUrl)) {
        settings.facebookUrl = 'https://www.facebook.com/share/1DJoLJWMeQ/?mibextid=wwXIfr';
        dirty = true;
      }
      if (!settings.youtubeUrl) {
        settings.youtubeUrl = 'https://youtube.com/@laxmisilk?si=09_5YxdJa17bEY3C';
        dirty = true;
      }
      if (settings.tnShippingPerKg === undefined) {
        settings.tnShippingPerKg = 70;
        dirty = true;
      }
      if (settings.otherShippingPerKg === undefined) {
        settings.otherShippingPerKg = 120;
        dirty = true;
      }
      if (dirty) await settings.save();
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
