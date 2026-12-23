import express from 'express';
import Review from '../models/Review.js';
import ReviewScreenshot from '../models/ReviewScreenshot.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/screenshots', async (_req, res, next) => {
  try {
    const screenshots = await ReviewScreenshot.find({ isActive: true }).sort({ createdAt: -1 });
    res.json({ screenshots });
  } catch (err) {
    next(err);
  }
});

router.get('/featured', async (_req, res, next) => {
  try {
    const reviews = await Review.find({ isApproved: true })
      .populate('product', 'name slug images')
      .sort({ createdAt: -1 })
      .limit(10);
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.get('/product/:productId', async (req, res, next) => {
  try {
    const reviews = await Review.find({
      product: req.params.productId,
      isApproved: true,
    }).sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const { productId, customerName, customerEmail, rating, title, comment } = req.body;
    const name = req.user?.name || customerName?.trim();
    const email = (req.user?.email || customerEmail || '').toLowerCase().trim();

    if (!productId || !name || !rating || !comment) {
      return res.status(400).json({ message: 'Product, your name, rating, and comment are required' });
    }
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let isVerifiedPurchase = false;
    if (email) {
      const purchasedOrder = await Order.findOne({
        'customerInfo.email': email,
        'items.product': product._id,
        orderStatus: { $in: ['Delivered', 'Payment Confirmed', 'Shipped', 'Out for Delivery'] },
      });
      isVerifiedPurchase = Boolean(purchasedOrder);
    }

    const review = await Review.create({
      product: product._id,
      user: req.user?._id || null,
      customerName: name,
      customerEmail: email,
      rating: Math.min(5, Math.max(1, Number(rating))),
      title: title?.trim() || '',
      comment: comment.trim(),
      isVerifiedPurchase,
      isApproved: false, // Requires admin moderation before appearing publicly
    });

    res.status(201).json({
      message: 'Thank you for your review! It will be published after moderation.',
      review,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
