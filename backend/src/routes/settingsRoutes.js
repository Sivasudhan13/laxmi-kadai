import express from 'express';
import StoreSettings from '../models/StoreSettings.js';
import { isRazorpayConfigured } from '../utils/razorpay.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    let settings = await StoreSettings.findOne();
    if (!settings) {
      settings = await StoreSettings.create({});
    }
    res.json({
      settings: {
        ...settings.toObject(),
        razorpayEnabled: isRazorpayConfigured(),
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
