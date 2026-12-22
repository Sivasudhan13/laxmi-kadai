import express from 'express';
import crypto from 'crypto';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import StoreSettings from '../models/StoreSettings.js';
import CrmCustomer, { normalizePhone } from '../models/CrmCustomer.js';
import Invoice from '../models/Invoice.js';
import Supplier from '../models/Supplier.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import WholesaleBuyer from '../models/WholesaleBuyer.js';
import Review from '../models/Review.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { buildInvoiceWhatsAppUrl } from '../utils/whatsapp.js';

const router = express.Router();
router.use(protect, adminOnly);

function generateCode(prefix) {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

// ========================
// POS BILLING / INVOICES
// ========================
router.get('/invoices', async (_req, res, next) => {
  try {
    const invoices = await Invoice.find().sort({ createdAt: -1 }).limit(100);
    res.json({ invoices });
  } catch (err) {
    next(err);
  }
});

router.post('/invoices', async (req, res, next) => {
  try {
    const {
      billType = 'retail',
      partyBusinessName = '',
      partyGstin = '',
      wholesaleBuyerId = null,
      customerName,
      customerPhone,
      customerEmail,
      items,
      discountAmount = 0,
      gstPercent = 0,
      paymentMethod = 'Cash',
      paymentStatus = 'Paid',
      amountPaid,
      notes = '',
    } = req.body;

    if (!customerName?.trim() || !customerPhone?.trim()) {
      return res.status(400).json({ message: 'Customer name and phone number are required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'At least one billing item is required' });
    }

    const processedItems = [];
    let subtotal = 0;

    for (const raw of items) {
      const qty = Math.max(1, Number(raw.quantity) || 1);
      const price = Math.max(0, Number(raw.price) || 0);
      let productDoc = null;

      if (raw.productId) {
        productDoc = await Product.findById(raw.productId);
        if (!productDoc) {
          return res.status(404).json({ message: `Product not found: ${raw.name || raw.productId}` });
        }
        if (productDoc.stock < qty) {
          return res.status(409).json({
            message: `Insufficient stock for ${productDoc.name} (Available: ${productDoc.stock})`,
          });
        }
      }

      const unitPrice = productDoc ? Number(raw.price ?? productDoc.price) : price;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      processedItems.push({
        product: productDoc ? productDoc._id : null,
        name: productDoc ? productDoc.name : String(raw.name || 'Custom Item').trim(),
        sku: productDoc ? productDoc.sku : 'CUSTOM',
        details: String(raw.details || '').trim(),
        hsnCode: String(raw.hsnCode || '').trim(),
        color: String(raw.color || '').trim(),
        size: String(raw.size || '').trim(),
        price: unitPrice,
        quantity: qty,
        lineTotal,
        _productDoc: productDoc,
      });
    }

    const safeDiscount = Math.min(subtotal, Math.max(0, Number(discountAmount) || 0));
    const taxable = Math.max(0, subtotal - safeDiscount);
    const safeGstPercent = Math.max(0, Number(gstPercent) || 0);
    const gstAmount = Math.round((taxable * safeGstPercent) / 100);
    const totalAmount = Math.round(taxable + gstAmount);
    const resolvedPaid =
      paymentStatus === 'Paid'
        ? totalAmount
        : paymentStatus === 'Unpaid'
        ? 0
        : Math.min(totalAmount, Math.max(0, Number(amountPaid) || 0));
    const balanceDue = Math.max(0, totalAmount - resolvedPaid);

    // Decrement inventory stock & record sales
    for (const item of processedItems) {
      if (item._productDoc) {
        const p = item._productDoc;
        if (p.sizes && p.sizes.length === 1) {
          p.sizes[0].stock = Math.max(0, p.sizes[0].stock - item.quantity);
        } else if (p.sizes && p.sizes.length > 1) {
          let remaining = item.quantity;
          for (const s of p.sizes) {
            if (remaining <= 0) break;
            const take = Math.min(s.stock, remaining);
            s.stock -= take;
            remaining -= take;
          }
        } else {
          p.stock = Math.max(0, p.stock - item.quantity);
        }
        p.salesCount = (p.salesCount || 0) + item.quantity;
        await p.save();
      }
    }

    // Upsert CRM customer by normalized phone
    const normPhone = normalizePhone(customerPhone);
    let crm = await CrmCustomer.findOne({ phone: normPhone });
    const invoiceNumber = generateCode('INV');

    if (!crm) {
      crm = await CrmCustomer.create({
        name: customerName.trim(),
        phone: normPhone,
        email: customerEmail?.trim() || '',
        tags: ['Walk-In'],
        totalSpent: totalAmount,
        visitCount: 1,
        lastPurchaseAt: new Date(),
        interactions: [
          {
            type: 'In-Store',
            note: `Purchased via POS Bill ${invoiceNumber} (₹${totalAmount.toLocaleString('en-IN')})`,
          },
        ],
      });
    } else {
      crm.name = customerName.trim() || crm.name;
      if (customerEmail?.trim()) crm.email = customerEmail.trim();
      crm.totalSpent = (crm.totalSpent || 0) + totalAmount;
      crm.visitCount = (crm.visitCount || 0) + 1;
      crm.lastPurchaseAt = new Date();
      crm.interactions.unshift({
        type: 'In-Store',
        note: `Purchased via POS Bill ${invoiceNumber} (₹${totalAmount.toLocaleString('en-IN')})`,
      });
      await crm.save();
    }

    const settings = await StoreSettings.findOne();
    const invoiceDraft = {
      invoiceNumber,
      billType,
      partyBusinessName: partyBusinessName.trim(),
      partyGstin: partyGstin.trim().toUpperCase(),
      wholesaleBuyer: wholesaleBuyerId || null,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail?.trim() || '',
      crmCustomer: crm._id,
      items: processedItems.map(({ _productDoc, ...rest }) => rest),
      subtotal,
      discountAmount: safeDiscount,
      gstPercent: safeGstPercent,
      gstAmount,
      totalAmount,
      amountPaid: resolvedPaid,
      balanceDue,
      paymentMethod,
      paymentStatus,
      notes,
      createdAt: new Date(),
    };

    if (billType === 'wholesale' && wholesaleBuyerId) {
      await WholesaleBuyer.findByIdAndUpdate(wholesaleBuyerId, {
        $inc: {
          totalPurchased: totalAmount,
          outstandingBalance: balanceDue,
        },
      });
    }

    const whatsappUrl = buildInvoiceWhatsAppUrl(invoiceDraft, settings?.storeName);
    const invoice = await Invoice.create({ ...invoiceDraft, whatsappUrl });

    res.status(201).json({ invoice, whatsappUrl, crmCustomer: crm });
  } catch (err) {
    next(err);
  }
});

// ========================
// CRM (CUSTOMERS & 360)
// ========================
router.get('/crm/customers/lookup', async (req, res, next) => {
  try {
    const norm = normalizePhone(req.query.phone);
    if (!norm || norm.length < 6) return res.json({ customer: null });
    const customer = await CrmCustomer.findOne({ phone: norm });
    res.json({ customer });
  } catch (err) {
    next(err);
  }
});

router.get('/crm/customers', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const filter = {};
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { phone: rx }, { email: rx }, { tags: rx }];
    }

    const customers = await CrmCustomer.find(filter).sort({ lastPurchaseAt: -1, createdAt: -1 });
    const allCustomers = search ? await CrmCustomer.find() : customers;

    const summary = {
      totalCustomers: allCustomers.length,
      vipCount: allCustomers.filter((c) => c.tags.includes('VIP') || c.totalSpent >= 50000).length,
      repeatBuyers: allCustomers.filter((c) => c.visitCount > 1).length,
      totalLifetimeValue: allCustomers.reduce((s, c) => s + (c.totalSpent || 0), 0),
    };

    res.json({ customers, summary });
  } catch (err) {
    next(err);
  }
});

router.get('/crm/customers/:id', async (req, res, next) => {
  try {
    const customer = await CrmCustomer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    const [invoices, onlineOrders] = await Promise.all([
      Invoice.find({ crmCustomer: customer._id }).sort({ createdAt: -1 }),
      Order.find({
        $or: [
          { 'customerInfo.phone': new RegExp(customer.phone.slice(-10)) },
          ...(customer.email ? [{ 'customerInfo.email': customer.email }] : []),
        ],
      }).sort({ createdAt: -1 }),
    ]);

    res.json({ customer, invoices, onlineOrders });
  } catch (err) {
    next(err);
  }
});

router.post('/crm/customers', async (req, res, next) => {
  try {
    const { name, phone, email, address, city, tags, notes } = req.body;
    if (!name?.trim() || !phone?.trim()) {
      return res.status(400).json({ message: 'Name and phone number are required' });
    }
    const normPhone = normalizePhone(phone);
    const existing = await CrmCustomer.findOne({ phone: normPhone });
    if (existing) {
      return res.status(409).json({ message: 'Customer with this phone already exists' });
    }
    const customer = await CrmCustomer.create({
      name: name.trim(),
      phone: normPhone,
      email: email?.trim() || '',
      address: address?.trim() || '',
      city: city?.trim() || '',
      tags: Array.isArray(tags) ? tags : ['Walk-In'],
      notes: notes || '',
    });
    res.status(201).json({ customer });
  } catch (err) {
    next(err);
  }
});

router.put('/crm/customers/:id', async (req, res, next) => {
  try {
    const customer = await CrmCustomer.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json({ customer });
  } catch (err) {
    next(err);
  }
});

router.post('/crm/customers/:id/interactions', async (req, res, next) => {
  try {
    const { type = 'Note', note } = req.body;
    if (!note?.trim()) return res.status(400).json({ message: 'Interaction note is required' });
    const customer = await CrmCustomer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    customer.interactions.unshift({ type, note: note.trim() });
    await customer.save();
    res.status(201).json({ customer });
  } catch (err) {
    next(err);
  }
});

// ========================
// ERP (INVENTORY, SUPPLIERS, POs)
// ========================
router.get('/erp/inventory', async (_req, res, next) => {
  try {
    const products = await Product.find()
      .populate('category', 'name')
      .sort({ stock: 1, name: 1 });

    const totalUnits = products.reduce((s, p) => s + (p.stock || 0), 0);
    const totalValuation = products.reduce((s, p) => s + (p.price || 0) * (p.stock || 0), 0);
    const lowStockCount = products.filter((p) => p.stock <= 5).length;
    const outOfStockCount = products.filter((p) => p.stock <= 0).length;

    res.json({
      products,
      summary: { totalUnits, totalValuation, lowStockCount, outOfStockCount },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/erp/stock/:productId', async (req, res, next) => {
  try {
    const { adjustment, stock } = req.body;
    const product = await Product.findById(req.params.productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const targetStock =
      stock !== undefined
        ? Math.max(0, Number(stock))
        : Math.max(0, (product.stock || 0) + Number(adjustment || 0));

    if (product.sizes && product.sizes.length === 1) {
      product.sizes[0].stock = targetStock;
    } else if (product.sizes && product.sizes.length > 1) {
      const diff = targetStock - (product.stock || 0);
      product.sizes[0].stock = Math.max(0, (product.sizes[0].stock || 0) + diff);
    } else {
      product.stock = targetStock;
    }

    await product.save();
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.get('/erp/suppliers', async (_req, res, next) => {
  try {
    const suppliers = await Supplier.find().sort({ createdAt: -1 });
    res.json({ suppliers });
  } catch (err) {
    next(err);
  }
});

router.post('/erp/suppliers', async (req, res, next) => {
  try {
    const supplier = await Supplier.create(req.body);
    res.status(201).json({ supplier });
  } catch (err) {
    next(err);
  }
});

router.delete('/erp/suppliers/:id', async (req, res, next) => {
  try {
    await Supplier.findByIdAndDelete(req.params.id);
    res.json({ message: 'Supplier removed' });
  } catch (err) {
    next(err);
  }
});

router.get('/erp/purchase-orders', async (_req, res, next) => {
  try {
    const purchaseOrders = await PurchaseOrder.find()
      .populate('supplier', 'name phone')
      .sort({ createdAt: -1 });
    res.json({ purchaseOrders });
  } catch (err) {
    next(err);
  }
});

router.post('/erp/purchase-orders', async (req, res, next) => {
  try {
    const { supplierId, items, notes = '' } = req.body;
    if (!supplierId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Supplier and at least one item are required' });
    }

    const poItems = [];
    let totalCost = 0;

    for (const raw of items) {
      const product = await Product.findById(raw.productId);
      if (!product) return res.status(404).json({ message: 'Product not found in PO' });
      const qty = Math.max(1, Number(raw.quantity) || 1);
      const unitCost = Math.max(0, Number(raw.unitCost) || 0);
      const lineTotal = qty * unitCost;
      totalCost += lineTotal;
      poItems.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        quantity: qty,
        unitCost,
        lineTotal,
      });
    }

    const po = await PurchaseOrder.create({
      poNumber: generateCode('PO'),
      supplier: supplierId,
      items: poItems,
      totalCost,
      status: 'Ordered',
      notes,
    });

    const populated = await po.populate('supplier', 'name phone');
    res.status(201).json({ purchaseOrder: populated });
  } catch (err) {
    next(err);
  }
});

router.put('/erp/purchase-orders/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return res.status(404).json({ message: 'Purchase Order not found' });

    if (po.status === 'Received') {
      return res.status(400).json({ message: 'Purchase Order is already marked Received' });
    }

    if (status === 'Received') {
      for (const item of po.items) {
        const product = await Product.findById(item.product);
        if (!product) continue;
        if (product.sizes && product.sizes.length > 0) {
          product.sizes[0].stock = (product.sizes[0].stock || 0) + item.quantity;
        } else {
          product.stock = (product.stock || 0) + item.quantity;
        }
        await product.save();
      }
      po.receivedAt = new Date();
    }

    po.status = status;
    await po.save();
    const populated = await po.populate('supplier', 'name phone');
    res.json({ purchaseOrder: populated });
  } catch (err) {
    next(err);
  }
});

// ========================
// WHOLESALE ERP (B2B BUYERS)
// ========================
router.get('/erp/wholesale-buyers', async (_req, res, next) => {
  try {
    const buyers = await WholesaleBuyer.find().sort({ totalPurchased: -1, createdAt: -1 });
    res.json({ buyers });
  } catch (err) {
    next(err);
  }
});

router.post('/erp/wholesale-buyers', async (req, res, next) => {
  try {
    const { businessName, contactPerson, phone, email, gstin, city, address, creditLimit, notes } =
      req.body;
    if (!businessName?.trim() || !contactPerson?.trim() || !phone?.trim()) {
      return res
        .status(400)
        .json({ message: 'Business name, contact person, and phone are required' });
    }
    const buyer = await WholesaleBuyer.create({
      businessName: businessName.trim(),
      contactPerson: contactPerson.trim(),
      phone: normalizePhone(phone),
      email: email?.trim() || '',
      gstin: gstin?.trim().toUpperCase() || '',
      city: city?.trim() || '',
      address: address?.trim() || '',
      creditLimit: Number(creditLimit) || 100000,
      notes: notes || '',
    });
    res.status(201).json({ buyer });
  } catch (err) {
    next(err);
  }
});

router.post('/erp/wholesale-buyers/:id/payment', async (req, res, next) => {
  try {
    const amount = Math.max(0, Number(req.body.amount) || 0);
    if (amount <= 0) return res.status(400).json({ message: 'Valid payment amount required' });
    const buyer = await WholesaleBuyer.findById(req.params.id);
    if (!buyer) return res.status(404).json({ message: 'Wholesale buyer not found' });
    buyer.outstandingBalance = Math.max(0, (buyer.outstandingBalance || 0) - amount);
    await buyer.save();
    res.json({ buyer });
  } catch (err) {
    next(err);
  }
});

router.delete('/erp/wholesale-buyers/:id', async (req, res, next) => {
  try {
    await WholesaleBuyer.findByIdAndDelete(req.params.id);
    res.json({ message: 'Wholesale buyer removed' });
  } catch (err) {
    next(err);
  }
});

// ========================
// WHOLE BUSINESS ANALYTICS
// ========================
router.get('/analytics', async (_req, res, next) => {
  try {
    const [orders, invoices, products, crmCount, pendingReviews, wholesaleBuyers] =
      await Promise.all([
        Order.find({ orderStatus: { $nin: ['Cancelled', 'Returned'] } }),
        Invoice.find(),
        Product.find().sort({ salesCount: -1 }),
        CrmCustomer.countDocuments(),
        Review.countDocuments({ isApproved: false }),
        WholesaleBuyer.find(),
      ]);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const onlineRevenue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const retailPosRevenue = invoices
      .filter((i) => i.billType !== 'wholesale')
      .reduce((s, i) => s + (i.totalAmount || 0), 0);
    const wholesaleRevenue = invoices
      .filter((i) => i.billType === 'wholesale')
      .reduce((s, i) => s + (i.totalAmount || 0), 0);
    const combinedRevenue = onlineRevenue + retailPosRevenue + wholesaleRevenue;

    const todayRevenue =
      orders
        .filter((o) => new Date(o.createdAt) >= startOfToday)
        .reduce((s, o) => s + (o.totalAmount || 0), 0) +
      invoices
        .filter((i) => new Date(i.createdAt) >= startOfToday)
        .reduce((s, i) => s + (i.totalAmount || 0), 0);

    const monthRevenue =
      orders
        .filter((o) => new Date(o.createdAt) >= startOfMonth)
        .reduce((s, o) => s + (o.totalAmount || 0), 0) +
      invoices
        .filter((i) => new Date(i.createdAt) >= startOfMonth)
        .reduce((s, i) => s + (i.totalAmount || 0), 0);

    // 7-day trend
    const dailyTrend = [];
    for (let d = 6; d >= 0; d--) {
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d);
      const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d + 1);
      const label = dayStart.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
      const online = orders
        .filter((o) => new Date(o.createdAt) >= dayStart && new Date(o.createdAt) < dayEnd)
        .reduce((s, o) => s + (o.totalAmount || 0), 0);
      const retail = invoices
        .filter(
          (i) =>
            i.billType !== 'wholesale' &&
            new Date(i.createdAt) >= dayStart &&
            new Date(i.createdAt) < dayEnd
        )
        .reduce((s, i) => s + (i.totalAmount || 0), 0);
      const wholesale = invoices
        .filter(
          (i) =>
            i.billType === 'wholesale' &&
            new Date(i.createdAt) >= dayStart &&
            new Date(i.createdAt) < dayEnd
        )
        .reduce((s, i) => s + (i.totalAmount || 0), 0);
      dailyTrend.push({ label, online, retail, wholesale, total: online + retail + wholesale });
    }

    // Payment method breakdown
    const paymentMap = new Map();
    for (const o of orders) {
      const key = o.paymentMethod === 'razorpay' ? 'Razorpay' : 'COD';
      paymentMap.set(key, (paymentMap.get(key) || 0) + (o.totalAmount || 0));
    }
    for (const i of invoices) {
      const key = i.paymentMethod || 'Cash';
      paymentMap.set(key, (paymentMap.get(key) || 0) + (i.totalAmount || 0));
    }
    const paymentBreakdown = Array.from(paymentMap.entries()).map(([method, amount]) => ({
      method,
      amount,
    }));

    const erpStockValuation = products.reduce((s, p) => s + (p.price || 0) * (p.stock || 0), 0);
    const lowStockCount = products.filter((p) => p.isActive && p.stock <= 5).length;
    const wholesaleOutstanding = wholesaleBuyers.reduce(
      (s, b) => s + (b.outstandingBalance || 0),
      0
    );

    res.json({
      analytics: {
        combinedRevenue,
        onlineRevenue,
        retailPosRevenue,
        wholesaleRevenue,
        todayRevenue,
        monthRevenue,
        onlineOrdersCount: orders.length,
        retailInvoicesCount: invoices.filter((i) => i.billType !== 'wholesale').length,
        wholesaleInvoicesCount: invoices.filter((i) => i.billType === 'wholesale').length,
        totalProducts: products.length,
        lowStockCount,
        erpStockValuation,
        totalCrmCustomers: crmCount,
        pendingReviews,
        wholesaleBuyersCount: wholesaleBuyers.length,
        wholesaleOutstanding,
      },
      dailyTrend,
      paymentBreakdown,
      topProducts: products.slice(0, 5).map((p) => ({
        _id: p._id,
        name: p.name,
        sku: p.sku,
        price: p.price,
        stock: p.stock,
        salesCount: p.salesCount,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ========================
// REPORTS & EXPORT DATA
// ========================
router.get('/reports', async (req, res, next) => {
  try {
    const { type = 'all_sales', from, to } = req.query;
    const dateFilter = {};
    if (from || to) {
      dateFilter.createdAt = {};
      if (from) dateFilter.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
      if (to) dateFilter.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    if (type === 'inventory_erp') {
      const products = await Product.find().populate('category', 'name').sort({ name: 1 });
      const rows = products.map((p) => ({
        id: p._id.toString(),
        sku: p.sku,
        name: p.name,
        category: p.category?.name || '',
        price: p.price,
        stock: p.stock,
        valuation: p.price * p.stock,
        sold: p.salesCount || 0,
        status: p.stock <= 0 ? 'Out of Stock' : p.stock <= 5 ? 'Low Stock' : 'In Stock',
      }));
      return res.json({
        title: 'ERP Inventory & Stock Valuation Report',
        columns: [
          { key: 'sku', label: 'SKU' },
          { key: 'name', label: 'Product Name' },
          { key: 'category', label: 'Category' },
          { key: 'price', label: 'Price (INR)' },
          { key: 'stock', label: 'Stock' },
          { key: 'valuation', label: 'Valuation (INR)' },
          { key: 'sold', label: 'Units Sold' },
          { key: 'status', label: 'Status' },
        ],
        rows,
        summary: {
          Records: rows.length,
          TotalUnits: rows.reduce((s, r) => s + r.stock, 0),
          TotalValuationINR: rows.reduce((s, r) => s + r.valuation, 0),
          LowOrOutCount: rows.filter((r) => r.stock <= 5).length,
        },
      });
    }

    if (type === 'crm_customers') {
      const customers = await CrmCustomer.find(dateFilter).sort({ totalSpent: -1 });
      const rows = customers.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        phone: c.phone,
        email: c.email || '',
        city: c.city || '',
        tags: (c.tags || []).join(', '),
        visits: c.visitCount || 0,
        totalSpent: c.totalSpent || 0,
        lastPurchase: c.lastPurchaseAt
          ? new Date(c.lastPurchaseAt).toLocaleDateString('en-IN')
          : '—',
      }));
      return res.json({
        title: 'CRM Customer Directory Report',
        columns: [
          { key: 'name', label: 'Customer Name' },
          { key: 'phone', label: 'Phone' },
          { key: 'email', label: 'Email' },
          { key: 'city', label: 'City' },
          { key: 'tags', label: 'Tags' },
          { key: 'visits', label: 'Visits' },
          { key: 'totalSpent', label: 'Total Spent (INR)' },
          { key: 'lastPurchase', label: 'Last Purchase' },
        ],
        rows,
        summary: {
          TotalCustomers: rows.length,
          RepeatBuyers: rows.filter((r) => r.visits > 1).length,
          LifetimeValueINR: rows.reduce((s, r) => s + r.totalSpent, 0),
        },
      });
    }

    const [orders, invoices] = await Promise.all([
      type === 'all_sales' || type === 'online_orders'
        ? Order.find({ ...dateFilter, orderStatus: { $nin: ['Cancelled', 'Returned'] } }).sort({
            createdAt: -1,
          })
        : Promise.resolve([]),
      type === 'all_sales' || type === 'pos_retail' || type === 'wholesale_b2b'
        ? Invoice.find({
            ...dateFilter,
            ...(type === 'pos_retail'
              ? { billType: { $ne: 'wholesale' } }
              : type === 'wholesale_b2b'
              ? { billType: 'wholesale' }
              : {}),
          }).sort({ createdAt: -1 })
        : Promise.resolve([]),
    ]);

    const orderRows = orders.map((o) => ({
      id: `ord-${o._id}`,
      date: new Date(o.createdAt).toLocaleDateString('en-IN'),
      reference: o.orderNumber,
      channel: 'Online Store',
      customer: o.customerInfo?.name || '',
      phone: o.customerInfo?.phone || '',
      itemsCount: o.items?.reduce((s, i) => s + i.quantity, 0) || 0,
      subtotal: o.subtotal || 0,
      discount: 0,
      gst: 0,
      total: o.totalAmount || 0,
      payment: `${String(o.paymentMethod || '').toUpperCase()} (${o.paymentStatus})`,
      status: o.orderStatus,
    }));

    const invoiceRows = invoices.map((i) => ({
      id: `inv-${i._id}`,
      date: new Date(i.createdAt).toLocaleDateString('en-IN'),
      reference: i.invoiceNumber,
      channel: i.billType === 'wholesale' ? 'Wholesale B2B' : 'Local POS',
      customer: i.partyBusinessName ? `${i.partyBusinessName} (${i.customerName})` : i.customerName,
      phone: i.customerPhone,
      itemsCount: i.items?.reduce((s, it) => s + it.quantity, 0) || 0,
      subtotal: i.subtotal || 0,
      discount: i.discountAmount || 0,
      gst: i.gstAmount || 0,
      total: i.totalAmount || 0,
      payment: `${i.paymentMethod} (${i.paymentStatus})`,
      status: i.balanceDue > 0 ? `Due ₹${i.balanceDue}` : 'Settled',
    }));

    const rows = [...invoiceRows, ...orderRows];
    const titleMap = {
      all_sales: 'Combined Sales Report (Online + Local POS + Wholesale)',
      pos_retail: 'Local Shop POS Retail Bills Report',
      wholesale_b2b: 'Wholesale B2B Invoices & Credit Report',
      online_orders: 'Online Store Orders Report',
    };

    res.json({
      title: titleMap[type] || 'Sales Report',
      columns: [
        { key: 'date', label: 'Date' },
        { key: 'reference', label: 'Bill / Order #' },
        { key: 'channel', label: 'Channel' },
        { key: 'customer', label: 'Customer / Party' },
        { key: 'phone', label: 'Phone' },
        { key: 'itemsCount', label: 'Qty' },
        { key: 'subtotal', label: 'Subtotal (INR)' },
        { key: 'discount', label: 'Discount (INR)' },
        { key: 'gst', label: 'GST (INR)' },
        { key: 'total', label: 'Total (INR)' },
        { key: 'payment', label: 'Payment' },
        { key: 'status', label: 'Status' },
      ],
      rows,
      summary: {
        TotalRecords: rows.length,
        GrossSubtotalINR: rows.reduce((s, r) => s + r.subtotal, 0),
        TotalDiscountINR: rows.reduce((s, r) => s + r.discount, 0),
        TotalGstINR: rows.reduce((s, r) => s + r.gst, 0),
        NetRevenueINR: rows.reduce((s, r) => s + r.total, 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
