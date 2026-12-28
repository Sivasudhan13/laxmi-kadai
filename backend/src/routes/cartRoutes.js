import express from 'express';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

export async function validateCartItems(rawItems = [], shippingState = '') {
  const validated = [];
  const issues = [];
  let subtotal = 0;
  let totalWeightKg = 0;

  for (const item of rawItems) {
    const productId = item.productId || item.product?._id || item.product;
    const quantity = Math.max(1, Number(item.quantity) || 1);
    const selectedColor = item.selectedColor || '';
    const selectedSize = item.selectedSize || '';

    const product = await Product.findById(productId).populate('category', 'name slug');
    if (!product || !product.isActive) {
      issues.push({ productId, message: 'Product is no longer available' });
      continue;
    }

    let availableStock = product.stock;
    if (product.sizes && product.sizes.length > 0) {
      const sizeObj = product.sizes.find(
        (s) => s.size.toLowerCase() === selectedSize.toLowerCase()
      );
      if (!sizeObj) {
        issues.push({ productId, message: `Selected size "${selectedSize}" is unavailable for ${product.name}` });
        continue;
      }
      availableStock = sizeObj.stock;
    }

    if (availableStock <= 0) {
      issues.push({ productId, message: `${product.name} is currently out of stock` });
      continue;
    }

    const safeQty = Math.min(quantity, availableStock);
    if (safeQty < quantity) {
      issues.push({
        productId,
        message: `Only ${availableStock} unit(s) available for ${product.name}`,
      });
    }

    const itemWeightKg = Number(product.weightKg) > 0 ? Number(product.weightKg) : 0.5;
    totalWeightKg += itemWeightKg * safeQty;
    subtotal += product.price * safeQty;
    validated.push({
      productId: product._id.toString(),
      product: {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        originalPrice: product.originalPrice,
        discountPercent: product.discountPercent,
        image: product.images[0]?.url || '',
        stock: availableStock,
        weightKg: itemWeightKg,
        category: product.category,
      },
      quantity: safeQty,
      selectedColor,
      selectedSize,
      lineTotal: product.price * safeQty,
    });
  }

  let settings = await StoreSettings.findOne();
  if (!settings) settings = await StoreSettings.create({});

  const trimmedState = String(shippingState || '').trim();
  const isTamilNadu = !trimmedState || /tamil\s*nadu|^tn$/i.test(trimmedState);
  const tnRate = settings.tnShippingPerKg ?? 70;
  const otherRate = settings.otherShippingPerKg ?? 120;
  const ratePerKg = isTamilNadu ? tnRate : otherRate;
  const roundedWeightKg = Math.round(totalWeightKg * 100) / 100;
  const billableKg = subtotal === 0 ? 0 : Math.max(1, Math.ceil(roundedWeightKg));
  const shippingCharge = subtotal === 0 ? 0 : billableKg * ratePerKg;

  return {
    items: validated,
    issues,
    subtotal,
    totalWeightKg: roundedWeightKg,
    billableKg,
    ratePerKg,
    tnShippingPerKg: tnRate,
    otherShippingPerKg: otherRate,
    isTamilNadu,
    shippingCharge,
    totalAmount: subtotal + shippingCharge,
    freeShippingThreshold: settings.freeShippingThreshold,
  };
}

router.post('/revalidate', async (req, res, next) => {
  try {
    const result = await validateCartItems(req.body.items || [], req.body.state || '');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/', protect, async (req, res, next) => {
  try {
    const result = await validateCartItems(req.user.cart || []);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.put('/', protect, async (req, res, next) => {
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    req.user.cart = items.map((i) => ({
      product: i.productId || i.product,
      quantity: Math.max(1, Number(i.quantity) || 1),
      selectedColor: i.selectedColor || '',
      selectedSize: i.selectedSize || '',
    }));
    await req.user.save();
    const result = await validateCartItems(req.user.cart);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
