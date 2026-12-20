import express from 'express';
import { protect } from '../middleware/auth.js';
import Product from '../models/Product.js';

const router = express.Router();

router.get('/', protect, async (req, res, next) => {
  try {
    const products = await Product.find({
      _id: { $in: req.user.wishlist || [] },
      isActive: true,
    }).populate('category', 'name slug');
    res.json({ wishlist: products });
  } catch (err) {
    next(err);
  }
});

router.post('/toggle/:productId', protect, async (req, res, next) => {
  try {
    const { productId } = req.params;
    const exists = req.user.wishlist.some((id) => id.toString() === productId);
    if (exists) {
      req.user.wishlist = req.user.wishlist.filter((id) => id.toString() !== productId);
    } else {
      req.user.wishlist.push(productId);
    }
    await req.user.save();
    res.json({
      inWishlist: !exists,
      wishlistIds: req.user.wishlist.map((id) => id.toString()),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
