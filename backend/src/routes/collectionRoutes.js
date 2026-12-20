import express from 'express';
import Collection from '../models/Collection.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const collections = await Collection.find({ isActive: true }).sort({ displayOrder: 1, createdAt: -1 });
    res.json({ collections });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const collection = await Collection.findOne({ slug: req.params.slug.toLowerCase(), isActive: true });
    if (!collection) {
      return res.status(404).json({ message: 'Collection not found' });
    }
    res.json({ collection });
  } catch (err) {
    next(err);
  }
});

export default router;
