import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedIfEmpty } from '../src/seed/seedData.js';

let server;
let baseUrl;

describe('LAXMI Backend API Integration Tests', () => {
  before(async () => {
    await connectDB();
    await seedIfEmpty();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('GET /api/health returns ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
  });

  it('GET /api/categories returns 38 active categories', async () => {
    const res = await fetch(`${baseUrl}/api/categories`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.categories.length, 38);
  });

  it('GET /api/products supports search, category, and sorting', async () => {
    const res = await fetch(`${baseUrl}/api/products?category=silk-sarees&sort=price-asc`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.products.length >= 2);
    assert.ok(body.products[0].price <= body.products[1].price);
  });

  it('Customer register, wishlist, cart revalidate, COD order, and order tracking work end-to-end', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ananya Rao',
        email: 'ananya@example.com',
        phone: '9876543211',
        password: 'Password123',
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.ok(regData.token);

    const prodRes = await fetch(`${baseUrl}/api/products?limit=1`);
    const prodData = await prodRes.json();
    const product = prodData.products[0];
    const initialStock = product.stock;

    // Wishlist toggle
    const wishRes = await fetch(`${baseUrl}/api/wishlist/toggle/${product._id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${regData.token}` },
    });
    assert.equal(wishRes.status, 200);
    const wishData = await wishRes.json();
    assert.equal(wishData.inWishlist, true);

    // Cart revalidate
    const cartRes = await fetch(`${baseUrl}/api/cart/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            productId: product._id,
            quantity: 1,
            selectedColor: product.colors[0]?.name || '',
            selectedSize: product.sizes[0]?.size || '',
          },
        ],
      }),
    });
    assert.equal(cartRes.status, 200);
    const cartData = await cartRes.json();
    assert.equal(cartData.items.length, 1);

    // Place COD Order
    const orderRes = await fetch(`${baseUrl}/api/orders/cod`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
      },
      body: JSON.stringify({
        items: [
          {
            productId: product._id,
            quantity: 1,
            selectedColor: product.colors[0]?.name || '',
            selectedSize: product.sizes[0]?.size || '',
          },
        ],
        customerInfo: {
          name: 'Ananya Rao',
          email: 'ananya@example.com',
          phone: '9876543211',
        },
        shippingAddress: {
          fullName: 'Ananya Rao',
          phone: '9876543211',
          line1: '12 Indiranagar 100ft Rd',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560038',
        },
      }),
    });
    assert.equal(orderRes.status, 201);
    const orderData = await orderRes.json();
    assert.ok(orderData.order.orderNumber.startsWith('LXM-'));
    assert.ok(orderData.ownerWhatsappUrl.includes('https://wa.me/'));
    assert.ok(orderData.ownerWhatsappUrl.includes(orderData.order.orderNumber));

    // Track order
    const trackRes = await fetch(
      `${baseUrl}/api/orders/track/${orderData.order.orderNumber}`,
      { headers: { Authorization: `Bearer ${regData.token}` } }
    );
    assert.equal(trackRes.status, 200);

    // Verify stock decremented
    const updatedProdRes = await fetch(`${baseUrl}/api/products/${product.slug}`);
    const updatedProdData = await updatedProdRes.json();
    assert.equal(updatedProdData.product.stock, initialStock - 1);
  });

  it('Admin login & stats endpoint work', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@laxmisilks.com',
        password: 'Admin@Laxmi2026',
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginData = await loginRes.json();
    assert.equal(loginData.user.role, 'admin');

    const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    assert.equal(statsRes.status, 200);
    const statsData = await statsRes.json();
    assert.ok(statsData.stats.totalProducts >= 60);
  });

  it('POS Billing sends WhatsApp to filled customer number, updates CRM, and ERP PO restocks inventory', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@laxmisilks.com',
        password: 'Admin@Laxmi2026',
      }),
    });
    const { token } = await loginRes.json();

    const prodRes = await fetch(`${baseUrl}/api/products?limit=1`);
    const { products } = await prodRes.json();
    const product = products[0];
    const startStock = product.stock;

    // 1. Create POS Bill for walk-in customer
    const billRes = await fetch(`${baseUrl}/api/admin/invoices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        customerName: 'Meenakshi Sundaram',
        customerPhone: '9845012345',
        items: [{ productId: product._id, quantity: 1 }],
        gstPercent: 5,
        paymentMethod: 'UPI',
      }),
    });
    assert.equal(billRes.status, 201);
    const billData = await billRes.json();
    assert.ok(billData.invoice.invoiceNumber.startsWith('INV-'));
    assert.ok(billData.whatsappUrl.startsWith('https://wa.me/919845012345?text='));
    assert.equal(billData.crmCustomer.visitCount, 1);

    // 2. Verify ERP stock decremented
    const invRes1 = await fetch(`${baseUrl}/api/admin/erp/inventory`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const inv1 = await invRes1.json();
    const updated1 = inv1.products.find((p) => p._id === product._id);
    assert.equal(updated1.stock, startStock - 1);

    // 3. Create Supplier & Purchase Order, then mark Received
    const supRes = await fetch(`${baseUrl}/api/admin/erp/suppliers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: 'Kanchipuram Weavers Guild', phone: '9900112233' }),
    });
    assert.equal(supRes.status, 201);
    const { supplier } = await supRes.json();

    const poRes = await fetch(`${baseUrl}/api/admin/erp/purchase-orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        supplierId: supplier._id,
        items: [{ productId: product._id, quantity: 5, unitCost: 12000 }],
      }),
    });
    assert.equal(poRes.status, 201);
    const { purchaseOrder } = await poRes.json();

    const recvRes = await fetch(
      `${baseUrl}/api/admin/erp/purchase-orders/${purchaseOrder._id}/status`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: 'Received' }),
      }
    );
    assert.equal(recvRes.status, 200);

    // 4. Verify ERP stock incremented by 5
    const invRes2 = await fetch(`${baseUrl}/api/admin/erp/inventory`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const inv2 = await invRes2.json();
    const updated2 = inv2.products.find((p) => p._id === product._id);
    assert.equal(updated2.stock, startStock - 1 + 5);

    // 5. Wholesale ERP buyer + Wholesale Bill with optional product details + Whole Analytics
    const buyerRes = await fetch(`${baseUrl}/api/admin/erp/wholesale-buyers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        businessName: 'Sri Devi Silk Emporium',
        contactPerson: 'Karthik',
        phone: '9880011223',
        gstin: '29ABCDE1234F1Z5',
        city: 'Mysuru',
      }),
    });
    assert.equal(buyerRes.status, 201);
    const { buyer } = await buyerRes.json();

    const wsBillRes = await fetch(`${baseUrl}/api/admin/invoices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        billType: 'wholesale',
        wholesaleBuyerId: buyer._id,
        partyBusinessName: buyer.businessName,
        partyGstin: buyer.gstin,
        customerName: buyer.contactPerson,
        customerPhone: buyer.phone,
        items: [
          {
            productId: product._id,
            quantity: 2,
            price: 18000,
            details: 'Pure Zari Bridal Lot',
            hsnCode: '5007',
            color: 'Burgundy',
          },
        ],
        gstPercent: 5,
        paymentMethod: 'Credit',
        paymentStatus: 'Unpaid',
      }),
    });
    assert.equal(wsBillRes.status, 201);
    const wsData = await wsBillRes.json();
    assert.equal(wsData.invoice.billType, 'wholesale');
    assert.equal(wsData.invoice.items[0].details, 'Pure Zari Bridal Lot');
    assert.ok(wsData.whatsappUrl.includes('Pure%20Zari%20Bridal%20Lot'));

    const analyticsRes = await fetch(`${baseUrl}/api/admin/analytics`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(analyticsRes.status, 200);
    const analyticsData = await analyticsRes.json();
    assert.ok(analyticsData.analytics.combinedRevenue > 0);
    assert.ok(analyticsData.analytics.wholesaleRevenue > 0);
    assert.equal(analyticsData.dailyTrend.length, 7);

    // 6. Reports endpoint (all_sales & inventory_erp)
    const repRes = await fetch(`${baseUrl}/api/admin/reports?type=all_sales`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(repRes.status, 200);
    const repData = await repRes.json();
    assert.ok(repData.rows.length >= 2);
    assert.ok(repData.columns.length >= 5);
    assert.ok(repData.summary.NetRevenueINR > 0);
  });
});
