import express from 'express';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Collection from '../models/Collection.js';

const router = express.Router();

router.get('/filters', async (req, res, next) => {
  try {
    const activeProducts = await Product.find({ isActive: true }).select('price colors sizes');
    const colorMap = new Map();
    const sizeSet = new Set();
    let minPrice = Infinity;
    let maxPrice = 0;

    for (const p of activeProducts) {
      if (p.price < minPrice) minPrice = p.price;
      if (p.price > maxPrice) maxPrice = p.price;
      for (const c of p.colors || []) {
        if (!colorMap.has(c.name.toLowerCase())) {
          colorMap.set(c.name.toLowerCase(), { name: c.name, hex: c.hex });
        }
      }
      for (const s of p.sizes || []) {
        if (s.size) sizeSet.add(s.size);
      }
    }

    const SIZE_ORDER = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL', 'Material', 'Free Size (6.2m)'];
    const sortedSizes = Array.from(sizeSet).sort((a, b) => {
      const ia = SIZE_ORDER.indexOf(a);
      const ib = SIZE_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    res.json({
      colors: Array.from(colorMap.values()),
      sizes: sortedSizes,
      priceRange: {
        min: minPrice === Infinity ? 0 : minPrice,
        max: maxPrice,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const {
      search,
      category,
      collection,
      minPrice,
      maxPrice,
      color,
      size,
      inStock,
      isNewArrival,
      bestSellers,
      isFeatured,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { isActive: true };

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { tags: regex }, { fabricDetails: regex }];
    }

    if (category) {
      const cat = await Category.findOne({
        $or: [{ slug: category.toLowerCase() }, { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null }],
      });
      if (cat) {
        filter.category = cat._id;
      } else {
        return res.json({ products: [], total: 0, page: Number(page), pages: 0 });
      }
    }

    if (collection) {
      const col = await Collection.findOne({
        $or: [{ slug: collection.toLowerCase() }, { _id: collection.match(/^[0-9a-fA-F]{24}$/) ? collection : null }],
      });
      if (col) {
        filter.collectionRef = col._id;
      } else {
        return res.json({ products: [], total: 0, page: Number(page), pages: 0 });
      }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== '') filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') filter.price.$lte = Number(maxPrice);
    }

    if (color) {
      filter['colors.name'] = new RegExp(`^${color.trim()}$`, 'i');
    }

    if (size) {
      filter.sizes = { $elemMatch: { size: new RegExp(`^${size.trim()}$`, 'i'), stock: { $gt: 0 } } };
    }

    if (inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    if (isNewArrival === 'true') {
      filter.isNewArrival = true;
    }

    if (isFeatured === 'true') {
      filter.isFeatured = true;
    }

    if (bestSellers === 'true') {
      // Only products with actual order sales, or if none yet, sort by salesCount desc
      filter.salesCount = { $gt: 0 };
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price-asc') sortObj = { price: 1 };
    else if (sort === 'price-desc') sortObj = { price: -1 };
    else if (sort === 'popularity') sortObj = { salesCount: -1, createdAt: -1 };
    else if (sort === 'discount') sortObj = { discountPercent: -1, createdAt: -1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(120, Math.max(1, Number(limit) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .populate('collectionRef', 'name slug')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:slugOrId', async (req, res, next) => {
  try {
    const { slugOrId } = req.params;
    const query = slugOrId.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: slugOrId, isActive: true }
      : { slug: slugOrId.toLowerCase(), isActive: true };

    const product = await Product.findOne(query)
      .populate('category', 'name slug')
      .populate('collectionRef', 'name slug subtitle');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const related = product.category?._id
      ? await Product.find({
          isActive: true,
          category: product.category._id,
          _id: { $ne: product._id },
        })
          .populate('category', 'name slug')
          .limit(4)
      : [];

    res.json({ product, related });
  } catch (err) {
    next(err);
  }
});

export default router;
