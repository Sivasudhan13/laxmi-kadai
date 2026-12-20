import express from 'express';
import Category from '../models/Category.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

export default router;
