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

  it('GET /api/categories returns 8 active categories', async () => {
    const res = await fetch(`${baseUrl}/api/categories`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.categories.length, 8);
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
    assert.equal(statsData.stats.totalProducts, 10);
  });
});
