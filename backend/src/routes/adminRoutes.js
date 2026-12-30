import express from 'express';
import multer from 'multer';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Collection from '../models/Collection.js';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Review from '../models/Review.js';
import ReviewScreenshot from '../models/ReviewScreenshot.js';
import User from '../models/User.js';
import Newsletter from '../models/Newsletter.js';
import StoreSettings from '../models/StoreSettings.js';
import AdminAlert from '../models/AdminAlert.js';
import CrmCustomer from '../models/CrmCustomer.js';
import Invoice from '../models/Invoice.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Supplier from '../models/Supplier.js';
import WholesaleBuyer from '../models/WholesaleBuyer.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { slugify } from '../utils/slugify.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

router.use(protect, adminOnly);

// Dashboard analytics
router.get('/stats', async (_req, res, next) => {
  try {
    const [
      totalProducts,
      activeProducts,
      lowStockProducts,
      totalOrders,
      pendingOrders,
      totalCustomers,
      pendingReviews,
      revenueAgg,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true, stock: { $lte: 5 } }),
      Order.countDocuments(),
      Order.countDocuments({ orderStatus: { $in: ['Order Placed', 'Payment Confirmed', 'Processing'] } }),
      User.countDocuments({ role: 'customer' }),
      Review.countDocuments({ isApproved: false }),
      Order.aggregate([
        { $match: { orderStatus: { $nin: ['Cancelled', 'Returned'] } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(6),
    ]);

    res.json({
      stats: {
        totalProducts,
        activeProducts,
        lowStockProducts,
        totalOrders,
        pendingOrders,
        totalCustomers,
        pendingReviews,
        totalRevenue: revenueAgg[0]?.total || 0,
      },
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
});

// Admin Alerts (Order confirmations & Low-stock notifications)
router.get('/alerts', async (_req, res, next) => {
  try {
    const [alerts, unreadCount] = await Promise.all([
      AdminAlert.find().sort({ createdAt: -1 }).limit(50),
      AdminAlert.countDocuments({ isRead: false }),
    ]);
    res.json({ alerts, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.put('/alerts/read-all', async (_req, res, next) => {
  try {
    await AdminAlert.updateMany({ isRead: false }, { isRead: true });
    res.json({ message: 'All alerts marked as read' });
  } catch (err) {
    next(err);
  }
});

router.put('/alerts/:id/read', async (req, res, next) => {
  try {
    const alert = await AdminAlert.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    res.json({ alert });
  } catch (err) {
    next(err);
  }
});

// Data counts & Bulk Delete (Delete Data section)
router.get('/data-counts', async (_req, res, next) => {
  try {
    const [
      products,
      categories,
      orders,
      crmCustomers,
      invoices,
      purchaseOrders,
      suppliers,
      wholesaleBuyers,
      reviews,
      alerts,
    ] = await Promise.all([
      Product.countDocuments(),
      Category.countDocuments(),
      Order.countDocuments(),
      CrmCustomer.countDocuments(),
      Invoice.countDocuments(),
      PurchaseOrder.countDocuments(),
      Supplier.countDocuments(),
      WholesaleBuyer.countDocuments(),
      Review.countDocuments(),
      AdminAlert.countDocuments(),
    ]);
    res.json({
      counts: {
        products,
        categories,
        orders,
        crm: crmCustomers,
        erp: invoices + purchaseOrders + suppliers + wholesaleBuyers,
        reviews,
        alerts,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/bulk-delete', async (req, res, next) => {
  try {
    const targets = Array.isArray(req.body?.targets) ? req.body.targets : [];
    const productIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const categoryIds = Array.isArray(req.body?.categoryIds) ? req.body.categoryIds : [];
    const deleted = {};

    if (productIds.length > 0) {
      const r = await Product.deleteMany({ _id: { $in: productIds } });
      deleted.products = r.deletedCount || 0;
      await StoreSettings.updateMany({}, { $set: { skipAutoSeed: true } });
    } else if (targets.includes('products')) {
      const r = await Product.deleteMany({});
      deleted.products = r.deletedCount || 0;
      await StoreSettings.updateMany({}, { $set: { skipAutoSeed: true } });
    }

    if (categoryIds.length > 0) {
      const r = await Category.deleteMany({ _id: { $in: categoryIds } });
      deleted.categories = r.deletedCount || 0;
      await StoreSettings.updateMany({}, { $set: { skipAutoSeed: true } });
    } else if (targets.includes('categories')) {
      const r = await Category.deleteMany({});
      deleted.categories = r.deletedCount || 0;
      await StoreSettings.updateMany({}, { $set: { skipAutoSeed: true } });
    }
    if (targets.includes('orders')) {
      const r = await Order.deleteMany({});
      deleted.orders = r.deletedCount || 0;
    }
    if (targets.includes('crm')) {
      const r = await CrmCustomer.deleteMany({});
      deleted.crm = r.deletedCount || 0;
    }
    if (targets.includes('erp')) {
      const [inv, po, sup, wb] = await Promise.all([
        Invoice.deleteMany({}),
        PurchaseOrder.deleteMany({}),
        Supplier.deleteMany({}),
        WholesaleBuyer.deleteMany({}),
      ]);
      deleted.erp =
        (inv.deletedCount || 0) +
        (po.deletedCount || 0) +
        (sup.deletedCount || 0) +
        (wb.deletedCount || 0);
    }
    if (targets.includes('reviews')) {
      const r = await Review.deleteMany({});
      deleted.reviews = r.deletedCount || 0;
    }
    if (targets.includes('alerts')) {
      const r = await AdminAlert.deleteMany({});
      deleted.alerts = r.deletedCount || 0;
    }

    res.json({ message: 'Selected data deleted successfully', deleted });
  } catch (err) {
    next(err);
  }
});

// Image upload
router.post('/upload', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }
    const uploaded = await uploadImageBuffer(
      req.file.buffer,
      req.file.originalname,
      'laxmi-silks',
      req.file.mimetype
    );
    const origin = process.env.BACKEND_URL || `${req.protocol}://${req.get('host')}`;
    const resolvedUrl = uploaded.url.startsWith('/') ? `${origin}${uploaded.url}` : uploaded.url;
    res.status(201).json({ ...uploaded, url: resolvedUrl });
  } catch (err) {
    next(err);
  }
});

// Products CRUD
router.get('/products', async (_req, res, next) => {
  try {
    const products = await Product.find()
      .populate('category', 'name slug')
      .populate('collectionRef', 'name slug')
      .sort({ createdAt: -1 });
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

async function syncProductLowStockAlerts(product) {
  const THRESHOLD = 5;
  if (!product.isActive) return;
  if (product.sizes && product.sizes.length > 0) {
    for (const s of product.sizes) {
      if (s.stock <= THRESHOLD) {
        const exists = await AdminAlert.findOne({
          type: 'low_stock',
          productId: product._id,
          size: s.size,
          isRead: false,
        });
        if (!exists) {
          await AdminAlert.create({
            type: 'low_stock',
            title: `Low Stock: ${product.name} (${s.size})`,
            message:
              s.stock === 0
                ? `${product.name} — Size ${s.size} is OUT OF STOCK (0 left).`
                : `${product.name} — Size ${s.size} has only ${s.stock} left.`,
            productId: product._id,
            productName: product.name,
            size: s.size,
            remainingStock: s.stock,
          });
        }
      }
    }
  } else if (product.stock <= THRESHOLD) {
    const exists = await AdminAlert.findOne({
      type: 'low_stock',
      productId: product._id,
      isRead: false,
    });
    if (!exists) {
      await AdminAlert.create({
        type: 'low_stock',
        title: `Low Stock: ${product.name}`,
        message: `${product.name} has only ${product.stock} left in stock.`,
        productId: product._id,
        productName: product.name,
        remainingStock: product.stock,
      });
    }
  }
}

router.post('/products', async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (!data.slug && data.name) data.slug = `${slugify(data.name)}-${Date.now().toString(36)}`;
    if (!data.sku) data.sku = `LXM-${Date.now().toString(36).toUpperCase()}`;
    const product = await Product.create(data);
    await syncProductLowStockAlerts(product);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    Object.assign(product, req.body);
    await product.save();
    await syncProductLowStockAlerts(product);
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    await StoreSettings.updateMany({}, { $set: { skipAutoSeed: true } });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
});

// Categories CRUD
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ displayOrder: 1, name: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (!data.slug && data.name) data.slug = slugify(data.name);
    const category = await Category.create(data);
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!category) return res.status(404).json({ message: 'Category not found' });
    res.json({ category });
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
});

// Collections CRUD
router.get('/collections', async (_req, res, next) => {
  try {
    const collections = await Collection.find().sort({ displayOrder: 1, createdAt: -1 });
    res.json({ collections });
  } catch (err) {
    next(err);
  }
});

router.post('/collections', async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (!data.slug && data.name) data.slug = slugify(data.name);
    const collection = await Collection.create(data);
    res.status(201).json({ collection });
  } catch (err) {
    next(err);
  }
});

router.put('/collections/:id', async (req, res, next) => {
  try {
    const collection = await Collection.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!collection) return res.status(404).json({ message: 'Collection not found' });
    res.json({ collection });
  } catch (err) {
    next(err);
  }
});

router.delete('/collections/:id', async (req, res, next) => {
  try {
    await Collection.findByIdAndDelete(req.params.id);
    res.json({ message: 'Collection deleted' });
  } catch (err) {
    next(err);
  }
});

// Orders management
router.get('/orders', async (_req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json({ orders, statuses: ORDER_STATUSES });
  } catch (err) {
    next(err);
  }
});

router.put('/orders/:id/status', async (req, res, next) => {
  try {
    const { orderStatus, note, trackingNumber, courierName, paymentStatus } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (orderStatus && ORDER_STATUSES.includes(orderStatus)) {
      order.orderStatus = orderStatus;
      order.statusHistory.push({
        status: orderStatus,
        note: note || `Status updated to ${orderStatus}`,
      });
    }
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
    if (courierName !== undefined) order.courierName = courierName;
    if (paymentStatus) order.paymentStatus = paymentStatus;

    await order.save();
    if (orderStatus === 'Payment Confirmed') {
      const exists = await AdminAlert.findOne({
        type: 'order_confirmed',
        orderId: order._id,
      });
      if (!exists) {
        await AdminAlert.create({
          type: 'order_confirmed',
          title: `Order Confirmed: #${order.orderNumber}`,
          message: `Order #${order.orderNumber} for ${order.customerInfo?.name || 'Customer'} confirmed — ₹${order.totalAmount.toLocaleString('en-IN')}.`,
          orderId: order._id,
          orderNumber: order.orderNumber,
        });
      }
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

// Reviews moderation
router.get('/reviews', async (_req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate('product', 'name slug')
      .sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.put('/reviews/:id/approve', async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });
    review.isApproved = Boolean(req.body.isApproved);
    await review.save();

    // Recalculate product rating from approved reviews only
    const approved = await Review.find({ product: review.product, isApproved: true });
    const count = approved.length;
    const avg = count > 0 ? approved.reduce((s, r) => s + r.rating, 0) / count : 0;
    await Product.findByIdAndUpdate(review.product, {
      averageRating: Number(avg.toFixed(1)),
      reviewCount: count,
    });

    res.json({ review });
  } catch (err) {
    next(err);
  }
});

router.delete('/reviews/:id', async (req, res, next) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (review) {
      const approved = await Review.find({ product: review.product, isApproved: true });
      const count = approved.length;
      const avg = count > 0 ? approved.reduce((s, r) => s + r.rating, 0) / count : 0;
      await Product.findByIdAndUpdate(review.product, {
        averageRating: Number(avg.toFixed(1)),
        reviewCount: count,
      });
    }
    res.json({ message: 'Review deleted' });
  } catch (err) {
    next(err);
  }
});

// Review Screenshots (Admin upload)
router.get('/review-screenshots', async (_req, res, next) => {
  try {
    const screenshots = await ReviewScreenshot.find().sort({ createdAt: -1 });
    res.json({ screenshots });
  } catch (err) {
    next(err);
  }
});

router.post('/review-screenshots', async (req, res, next) => {
  try {
    const { imageUrl, customerName, caption } = req.body;
    if (!imageUrl?.trim()) {
      return res.status(400).json({ message: 'Screenshot image is required' });
    }
    const screenshot = await ReviewScreenshot.create({
      imageUrl: imageUrl.trim(),
      customerName: customerName?.trim() || 'Verified Customer',
      caption: caption?.trim() || '',
      isActive: true,
    });
    res.status(201).json({ screenshot });
  } catch (err) {
    next(err);
  }
});

router.delete('/review-screenshots/:id', async (req, res, next) => {
  try {
    await ReviewScreenshot.findByIdAndDelete(req.params.id);
    res.json({ message: 'Screenshot deleted' });
  } catch (err) {
    next(err);
  }
});

// Customers & Newsletter
router.get('/customers', async (_req, res, next) => {
  try {
    const customers = await User.find({ role: 'customer' })
      .select('name email phone isVerified createdAt addresses')
      .sort({ createdAt: -1 });
    res.json({ customers });
  } catch (err) {
    next(err);
  }
});

router.get('/newsletter', async (_req, res, next) => {
  try {
    const subscribers = await Newsletter.find().sort({ createdAt: -1 });
    res.json({ subscribers });
  } catch (err) {
    next(err);
  }
});

// Store Settings
router.put('/settings', async (req, res, next) => {
  try {
    let settings = await StoreSettings.findOne();
    if (!settings) settings = new StoreSettings();
    const payload = { ...req.body };
    if (Array.isArray(payload.heroSlides)) {
      payload.heroSlides = payload.heroSlides.map((slide) => {
        if (!slide?.image) return slide;
        const localMatch = String(slide.image).match(
          /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/(?:api\/media|uploads)\/.*)$/
        );
        return localMatch ? { ...slide, image: localMatch[1] } : slide;
      });
    }
    Object.assign(settings, payload);
    await settings.save();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

export default router;
