import express from 'express';
import Newsletter from '../models/Newsletter.js';

const router = express.Router();

router.post('/subscribe', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    const normalized = email.toLowerCase().trim();
    const existing = await Newsletter.findOne({ email: normalized });
    if (existing) {
      if (!existing.isSubscribed) {
        existing.isSubscribed = true;
        existing.subscribedAt = new Date();
        await existing.save();
      }
      return res.json({ message: 'You are subscribed to the LAXMI Circle.' });
    }

    await Newsletter.create({ email: normalized });
    res.status(201).json({ message: 'Welcome to the LAXMI Circle. Elegance awaits in your inbox.' });
  } catch (err) {
    next(err);
  }
});

export default router;
