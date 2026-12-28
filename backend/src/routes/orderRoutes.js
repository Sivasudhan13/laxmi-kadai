import express from 'express';
import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import AdminAlert from '../models/AdminAlert.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { validateCartItems } from './cartRoutes.js';
import { getRazorpayClient, isRazorpayConfigured, verifyRazorpaySignature } from '../utils/razorpay.js';
import { notifyOwnerWhatsApp } from '../utils/whatsapp.js';

const router = express.Router();

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `LXM-${datePart}-${rand}`;
}

async function decrementStockAndRecordSales(items) {
  const LOW_STOCK_THRESHOLD = 5;
  for (const item of items) {
    const product = await Product.findById(item.productId || item.product);
    if (!product) continue;

    let trackedSize = '';
    let remainingForSize = null;

    if (product.sizes && product.sizes.length > 0 && item.selectedSize) {
      const sizeEntry = product.sizes.find(
        (s) => s.size.toLowerCase() === item.selectedSize.toLowerCase()
      );
      if (sizeEntry) {
        sizeEntry.stock = Math.max(0, sizeEntry.stock - item.quantity);
        trackedSize = sizeEntry.size;
        remainingForSize = sizeEntry.stock;
      }
    } else {
      product.stock = Math.max(0, product.stock - item.quantity);
    }
    product.salesCount = (product.salesCount || 0) + item.quantity;
    await product.save();

    if (trackedSize && remainingForSize !== null && remainingForSize <= LOW_STOCK_THRESHOLD) {
      await AdminAlert.create({
        type: 'low_stock',
        title: `Low Stock: ${product.name} (${trackedSize})`,
        message:
          remainingForSize === 0
            ? `${product.name} — Size ${trackedSize} is now OUT OF STOCK (0 left).`
            : `${product.name} — Size ${trackedSize} is running low (${remainingForSize} left).`,
        productId: product._id,
        productName: product.name,
        size: trackedSize,
        remainingStock: remainingForSize,
      });
    } else if (product.stock <= LOW_STOCK_THRESHOLD) {
      await AdminAlert.create({
        type: 'low_stock',
        title: `Low Stock: ${product.name}`,
        message:
          product.stock === 0
            ? `${product.name} is now OUT OF STOCK (0 left).`
            : `${product.name} total stock is running low (${product.stock} left).`,
        productId: product._id,
        productName: product.name,
        remainingStock: product.stock,
      });
    }
  }
}

router.post('/razorpay/create-order', optionalAuth, async (req, res, next) => {
  try {
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        message: 'Razorpay payment gateway is not configured on the server yet.',
      });
    }

    const { items, customerInfo, shippingAddress } = req.body;
    if (!customerInfo?.name || !customerInfo?.email || !customerInfo?.phone) {
      return res.status(400).json({ message: 'Customer contact information is required' });
    }
    if (!shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.state || !shippingAddress?.pincode) {
      return res.status(400).json({ message: 'Complete delivery address is required' });
    }

    const validated = await validateCartItems(items, shippingAddress.state);
    if (validated.items.length === 0 || validated.issues.length > 0) {
      return res.status(400).json({
        message: validated.issues[0]?.message || 'Cart is empty or contains unavailable items',
        issues: validated.issues,
      });
    }

    const razorpay = getRazorpayClient();
    const orderNumber = generateOrderNumber();
    const amountInPaise = Math.round(validated.totalAmount * 100);

    const rpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: orderNumber,
      notes: {
        customerEmail: customerInfo.email,
      },
    });

    const order = await Order.create({
      orderNumber,
      user: req.user?._id || null,
      customerInfo,
      shippingAddress: {
        fullName: shippingAddress.fullName || customerInfo.name,
        phone: shippingAddress.phone || customerInfo.phone,
        line1: shippingAddress.line1,
        line2: shippingAddress.line2 || '',
        city: shippingAddress.city,
        state: shippingAddress.state,
        pincode: shippingAddress.pincode,
      },
      items: validated.items.map((i) => ({
        product: i.product._id,
        name: i.product.name,
        slug: i.product.slug,
        image: i.product.image,
        price: i.product.price,
        originalPrice: i.product.originalPrice,
        quantity: i.quantity,
        selectedColor: i.selectedColor,
        selectedSize: i.selectedSize,
      })),
      subtotal: validated.subtotal,
      shippingCharge: validated.shippingCharge,
      totalAmount: validated.totalAmount,
      paymentMethod: 'razorpay',
      paymentStatus: 'pending',
      razorpayOrderId: rpOrder.id,
      orderStatus: 'Order Placed',
      statusHistory: [{ status: 'Order Placed', note: 'Awaiting Razorpay payment confirmation' }],
    });

    res.status(201).json({
      orderId: order._id,
      orderNumber: order.orderNumber,
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/razorpay/verify', optionalAuth, async (req, res, next) => {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ message: 'Missing Razorpay verification parameters' });
    }

    // Duplicate payment prevention
    const existingPaid = await Order.findOne({ razorpayPaymentId });
    if (existingPaid && existingPaid._id.toString() !== orderId) {
      return res.status(409).json({ message: 'Duplicate payment detected' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.paymentStatus === 'paid') {
      return res.json({ message: 'Payment already verified', order });
    }
    if (order.razorpayOrderId !== razorpayOrderId) {
      return res.status(400).json({ message: 'Razorpay order mismatch' });
    }

    const isValid = verifyRazorpaySignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValid) {
      order.paymentStatus = 'failed';
      order.statusHistory.push({ status: 'Payment Failed', note: 'Signature verification failed' });
      await order.save();
      return res.status(400).json({ message: 'Payment signature verification failed' });
    }

    // Re-check stock before finalizing
    const check = await validateCartItems(
      order.items.map((i) => ({
        productId: i.product,
        quantity: i.quantity,
        selectedColor: i.selectedColor,
        selectedSize: i.selectedSize,
      }))
    );
    if (check.issues.length > 0) {
      return res.status(409).json({ message: check.issues[0].message, issues: check.issues });
    }

    await decrementStockAndRecordSales(
      order.items.map((i) => ({
        productId: i.product,
        quantity: i.quantity,
        selectedSize: i.selectedSize,
      }))
    );

    order.paymentStatus = 'paid';
    order.razorpayPaymentId = razorpayPaymentId;
    order.razorpaySignature = razorpaySignature;
    order.orderStatus = 'Payment Confirmed';
    order.statusHistory.push({
      status: 'Payment Confirmed',
      note: 'Payment verified via Razorpay',
    });
    await order.save();

    await AdminAlert.create({
      type: 'order_confirmed',
      title: `Order Confirmed: #${order.orderNumber}`,
      message: `Online payment confirmed for ${order.customerInfo.name} — ₹${order.totalAmount.toLocaleString('en-IN')} (${order.items.length} item(s)).`,
      orderId: order._id,
      orderNumber: order.orderNumber,
    });

    if (req.user) {
      req.user.cart = [];
      await req.user.save();
    }

    await AdminAlert.create({
      type: 'order_confirmed',
      title: `Order Confirmed: #${order.orderNumber}`,
      message: `New COD order confirmed from ${order.customerInfo.name} (${order.shippingAddress.city}, ${order.shippingAddress.state}) — ₹${order.totalAmount.toLocaleString('en-IN')}.`,
      orderId: order._id,
      orderNumber: order.orderNumber,
    });

    const settings = await StoreSettings.findOne();
    const whatsappNotify = await notifyOwnerWhatsApp(order, settings?.whatsappNumber);

    res.json({
      message: 'Payment verified and order confirmed',
      order,
      ownerWhatsappUrl: whatsappNotify.url,
      whatsappAutoSent: whatsappNotify.sent,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/cod', optionalAuth, async (req, res, next) => {
  try {
    let settings = await StoreSettings.findOne();
    if (!settings) settings = await StoreSettings.create({});
    if (!settings.codEnabled) {
      return res.status(403).json({ message: 'Cash on Delivery is currently disabled' });
    }

    const { items, customerInfo, shippingAddress } = req.body;
    if (!customerInfo?.name || !customerInfo?.email || !customerInfo?.phone) {
      return res.status(400).json({ message: 'Customer contact information is required' });
    }
    if (!shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.state || !shippingAddress?.pincode) {
      return res.status(400).json({ message: 'Complete delivery address is required' });
    }

    const validated = await validateCartItems(items, shippingAddress.state);
    if (validated.items.length === 0 || validated.issues.length > 0) {
      return res.status(400).json({
        message: validated.issues[0]?.message || 'Cart is empty or contains unavailable items',
        issues: validated.issues,
      });
    }

    await decrementStockAndRecordSales(
      validated.items.map((i) => ({
        productId: i.product._id,
        quantity: i.quantity,
        selectedSize: i.selectedSize,
      }))
    );

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user?._id || null,
      customerInfo,
      shippingAddress: {
        fullName: shippingAddress.fullName || customerInfo.name,
        phone: shippingAddress.phone || customerInfo.phone,
        line1: shippingAddress.line1,
        line2: shippingAddress.line2 || '',
        city: shippingAddress.city,
        state: shippingAddress.state,
        pincode: shippingAddress.pincode,
      },
      items: validated.items.map((i) => ({
        product: i.product._id,
        name: i.product.name,
        slug: i.product.slug,
        image: i.product.image,
        price: i.product.price,
        originalPrice: i.product.originalPrice,
        quantity: i.quantity,
        selectedColor: i.selectedColor,
        selectedSize: i.selectedSize,
      })),
      subtotal: validated.subtotal,
      shippingCharge: validated.shippingCharge,
      totalAmount: validated.totalAmount,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'Order Placed',
      statusHistory: [{ status: 'Order Placed', note: 'Cash on Delivery order placed' }],
    });

    if (req.user) {
      req.user.cart = [];
      await req.user.save();
    }

    await AdminAlert.create({
      type: 'order_confirmed',
      title: `Order Confirmed: #${order.orderNumber}`,
      message: `New COD order confirmed from ${order.customerInfo.name} (${order.shippingAddress.city}, ${order.shippingAddress.state}) — ₹${order.totalAmount.toLocaleString('en-IN')}.`,
      orderId: order._id,
      orderNumber: order.orderNumber,
    });

    const whatsappNotify = await notifyOwnerWhatsApp(order, settings?.whatsappNumber);

    res.status(201).json({
      order,
      ownerWhatsappUrl: whatsappNotify.url,
      whatsappAutoSent: whatsappNotify.sent,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/my', protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/track/:orderNumber', optionalAuth, async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber.toUpperCase() });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    const emailQuery = req.query.email?.toLowerCase().trim();
    const isOwner = req.user && order.user && order.user.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';
    const matchesEmail = emailQuery && order.customerInfo.email.toLowerCase() === emailQuery;

    if (!isOwner && !isAdmin && !matchesEmail) {
      return res.status(403).json({ message: 'Please provide the order email or sign in to view this order' });
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
