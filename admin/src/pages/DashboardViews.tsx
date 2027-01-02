import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Trash2,
  Check,
  X,
  Upload,
  Package,
  IndianRupee,
  Users,
  ShoppingBag,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { adminFetch, formatINR } from '../lib/api';
import { uploadCompressedImage } from '../lib/imageUpload';

interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
}

interface Product {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  category: { _id: string; name: string } | string | null;
  description: string;
  fabricDetails: string;
  price: number;
  originalPrice: number;
  stock: number;
  weightKg?: number;
  colors?: Array<{ name: string; hex: string; imageIndex?: number }>;
  sizes?: Array<{ size: string; stock: number; colors?: string[] }>;
  isActive: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  images: Array<{ url: string; alt?: string }>;
}

const ALL_APPAREL_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL'] as const;

const PRESET_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'Maroon', hex: '#671F32' },
  { name: 'Emerald Green', hex: '#1B4D3E' },
  { name: 'Royal Gold', hex: '#C5A46D' },
  { name: 'Navy Blue', hex: '#1E3A5F' },
  { name: 'Mustard Yellow', hex: '#D4A017' },
  { name: 'Rose Pink', hex: '#C2185B' },
  { name: 'Ivory Cream', hex: '#F5F0E6' },
  { name: 'Jet Black', hex: '#1F1F1F' },
  { name: 'Peacock Teal', hex: '#006D77' },
  { name: 'Wine Purple', hex: '#5B2C6F' },
  { name: 'Peach Coral', hex: '#F4A261' },
];

interface Order {
  _id: string;
  orderNumber: string;
  customerInfo: { name: string; email: string; phone: string };
  items?: Array<{
    name: string;
    quantity: number;
    selectedColor?: string;
    selectedSize?: string;
    price: number;
  }>;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  trackingNumber?: string;
  courierName?: string;
  createdAt: string;
}

interface Review {
  _id: string;
  product: { name: string } | null;
  customerName: string;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
}

export function OverviewView() {
  const { data: statsData, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () =>
      adminFetch<{
        stats: {
          totalProducts: number;
          activeProducts: number;
          lowStockProducts: number;
          totalOrders: number;
          pendingOrders: number;
          totalCustomers: number;
          pendingReviews: number;
          totalRevenue: number;
        };
        recentOrders: Order[];
      }>('/api/admin/stats'),
  });

  const { data: analyticsData } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () =>
      adminFetch<{
        analytics: {
          combinedRevenue: number;
          onlineRevenue: number;
          retailPosRevenue: number;
          wholesaleRevenue: number;
          todayRevenue: number;
          monthRevenue: number;
          onlineOrdersCount: number;
          retailInvoicesCount: number;
          wholesaleInvoicesCount: number;
          totalProducts: number;
          lowStockCount: number;
          erpStockValuation: number;
          totalCrmCustomers: number;
          pendingReviews: number;
          wholesaleBuyersCount: number;
          wholesaleOutstanding: number;
        };
        dailyTrend: Array<{
          label: string;
          online: number;
          retail: number;
          wholesale: number;
          total: number;
        }>;
        paymentBreakdown: Array<{ method: string; amount: number }>;
        topProducts: Array<{
          _id: string;
          name: string;
          sku: string;
          price: number;
          stock: number;
          salesCount: number;
        }>;
      }>('/api/admin/analytics'),
  });

  if (isLoading) return <div className="p-6 text-sm">Loading analytics...</div>;
  const a = analyticsData?.analytics;
  const s = statsData?.stats;

  const kpis = [
    {
      label: 'Combined Revenue',
      value: formatINR(a?.combinedRevenue ?? s?.totalRevenue ?? 0),
      sub: `Today: ${formatINR(a?.todayRevenue || 0)} • Month: ${formatINR(a?.monthRevenue || 0)}`,
      icon: IndianRupee,
    },
    {
      label: 'Online Store',
      value: formatINR(a?.onlineRevenue || 0),
      sub: `${a?.onlineOrdersCount ?? s?.totalOrders ?? 0} online orders`,
      icon: ShoppingBag,
    },
    {
      label: 'Local Shop POS',
      value: formatINR(a?.retailPosRevenue || 0),
      sub: `${a?.retailInvoicesCount ?? 0} retail bills`,
      icon: Package,
    },
    {
      label: 'Wholesale B2B',
      value: formatINR(a?.wholesaleRevenue || 0),
      sub: `Outstanding: ${formatINR(a?.wholesaleOutstanding || 0)}`,
      icon: Users,
    },
    {
      label: 'ERP Stock Valuation',
      value: formatINR(a?.erpStockValuation || 0),
      sub: `${a?.lowStockCount ?? s?.lowStockProducts ?? 0} low stock alerts`,
      icon: AlertTriangle,
    },
  ];

  const maxDaily = Math.max(
    1,
    ...(analyticsData?.dailyTrend || []).map((d) => d.total)
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif-editorial text-3xl text-[#24201E]">
          Whole Business Analytics
        </h2>
        <p className="text-xs text-[#24201E]/65">
          Unified performance across Online E-Commerce, Local Shop POS, Wholesale B2B, CRM ({a?.totalCrmCustomers ?? 0} patrons), and ERP Inventory.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-[#E8E4DE] bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between text-[#671F32]">
              <span className="text-xs uppercase tracking-[0.14em] text-[#24201E]/60">
                {c.label}
              </span>
              <c.icon className="h-4 w-4 text-[#C5A46D]" />
            </div>
            <div className="mt-2.5 font-serif-editorial text-3xl text-[#24201E]">{c.value}</div>
            <div className="mt-1 text-[11px] text-[#24201E]/60">{c.sub}</div>
          </div>
        ))}
      </div>

      {/* 7-Day Revenue Trend + Payment Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#E8E4DE] bg-white p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-serif-editorial text-2xl">7-Day Revenue Trend</h3>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#671F32]" /> Online
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C5A46D]" /> Local POS
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3F1525]" /> Wholesale
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {(analyticsData?.dailyTrend || []).map((day) => {
              const heightPct = Math.max(6, Math.round((day.total / maxDaily) * 100));
              return (
                <div key={day.label} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="text-[10px] font-semibold text-[#24201E]/70">
                    {day.total > 0 ? formatINR(day.total) : '—'}
                  </div>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className="w-full max-w-[36px] rounded-t-lg overflow-hidden flex flex-col justify-end bg-[#F1ECE3]"
                  >
                    {day.wholesale > 0 && (
                      <div
                        style={{ height: `${(day.wholesale / day.total) * 100}%` }}
                        className="bg-[#3F1525] w-full"
                      />
                    )}
                    {day.retail > 0 && (
                      <div
                        style={{ height: `${(day.retail / day.total) * 100}%` }}
                        className="bg-[#C5A46D] w-full"
                      />
                    )}
                    {day.online > 0 && (
                      <div
                        style={{ height: `${(day.online / day.total) * 100}%` }}
                        className="bg-[#671F32] w-full"
                      />
                    )}
                  </div>
                  <span className="text-[10px] text-[#24201E]/60 text-center">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-5">
          <h3 className="font-serif-editorial text-2xl">Payment Channels</h3>
          {!analyticsData?.paymentBreakdown?.length ? (
            <p className="text-xs text-[#24201E]/60">No transactions recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {analyticsData.paymentBreakdown.map((p) => {
                const pct = a?.combinedRevenue
                  ? Math.round((p.amount / a.combinedRevenue) * 100)
                  : 0;
                return (
                  <div key={p.method} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{p.method}</span>
                      <span className="font-semibold">
                        {formatINR(p.amount)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#F1ECE3] overflow-hidden">
                      <div style={{ width: `${pct}%` }} className="h-full bg-[#671F32]" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-4 border-t border-[#E8E4DE]">
            <h4 className="text-xs uppercase tracking-[0.16em] text-[#671F32] font-semibold mb-3">
              Top Selling Products
            </h4>
            <div className="space-y-2 text-xs">
              {(analyticsData?.topProducts || []).map((tp) => (
                <div key={tp._id} className="flex justify-between">
                  <span className="truncate max-w-[200px]">{tp.name}</span>
                  <span className="font-semibold text-[#671F32]">{tp.salesCount} sold</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E8E4DE] bg-white p-6">
        <h2 className="font-serif-editorial text-2xl mb-4">Recent Online Orders</h2>
        {!statsData?.recentOrders?.length ? (
          <p className="text-sm text-[#24201E]/60">No online orders placed yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E4DE] text-xs uppercase text-[#24201E]/60">
                <tr>
                  <th className="py-2">Order #</th>
                  <th className="py-2">Customer</th>
                  <th className="py-2">Total</th>
                  <th className="py-2">Payment</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DE]">
                {statsData.recentOrders.map((o) => (
                  <tr key={o._id}>
                    <td className="py-3 font-semibold text-[#671F32]">{o.orderNumber}</td>
                    <td className="py-3">{o.customerInfo.name}</td>
                    <td className="py-3">{formatINR(o.totalAmount)}</td>
                    <td className="py-3 uppercase text-xs">
                      {o.paymentMethod} ({o.paymentStatus})
                    </td>
                    <td className="py-3 text-xs font-medium">{o.orderStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProductsView() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [sizeMode, setSizeMode] = useState<'apparel' | 'saree'>('apparel');
  const [sizeStocks, setSizeStocks] = useState<Record<string, number>>({
    S: 5,
    M: 5,
    L: 5,
    XL: 5,
    XXL: 5,
    XXXL: 3,
    '4XL': 2,
    '5XL': 2,
  });
  const [colors, setColors] = useState<Array<{ name: string; hex: string; imageIndex: number }>>([
    { name: 'Maroon', hex: '#671F32', imageIndex: 0 },
  ]);
  const [sizeColors, setSizeColors] = useState<Record<string, string[]>>({
    S: ['Maroon'],
    M: ['Maroon'],
    L: ['Maroon'],
    XL: ['Maroon'],
    XXL: ['Maroon'],
    XXXL: ['Maroon'],
    '4XL': ['Maroon'],
    '5XL': ['Maroon'],
  });
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#671F32');
  const [newCatName, setNewCatName] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: '',
    description: '',
    fabricDetails: '',
    price: 12000,
    originalPrice: 14000,
    stock: 10,
    weightKg: 0.5,
    imageUrls: ['/images/cat-silk-sarees.jpg', '', '', ''] as [string, string, string, string],
    isNewArrival: true,
    isActive: true,
  });
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

  const { data: prodData } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminFetch<{ products: Product[] }>('/api/admin/products'),
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminFetch<{ categories: Category[] }>('/api/admin/categories'),
  });

  const { data: settingsData } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => adminFetch<{ settings: { enableSizeS?: boolean } }>('/api/settings'),
  });

  const enableSizeS = Boolean(settingsData?.settings?.enableSizeS);
  const visibleApparelSizes = ALL_APPAREL_SIZES.filter((sz) => enableSizeS || sz !== 'S');
  const allSizeKeysForForm = [...visibleApparelSizes, 'Material'] as const;

  const computedTotalStock =
    sizeMode === 'saree'
      ? Number(form.stock) || 0
      : allSizeKeysForForm.reduce(
          (sum, sz) => sum + (sizeStocks[sz] !== undefined ? Number(sizeStocks[sz]) || 0 : 0),
          0
        );

  const saveMut = useMutation({
    mutationFn: () => {
      const sizes =
        sizeMode === 'saree'
          ? [
              {
                size: 'Free Size (6.2m)',
                stock: Number(form.stock) || 0,
                colors: sizeColors['Free Size (6.2m)'] || colors.map((c) => c.name),
              },
            ]
          : allSizeKeysForForm.filter((sz) => sizeStocks[sz] !== undefined).map((sz) => ({
              size: sz,
              stock: Math.max(0, Number(sizeStocks[sz]) || 0),
              colors:
                sizeColors[sz] && sizeColors[sz].length > 0
                  ? sizeColors[sz]
                  : colors.map((c) => c.name),
            }));
      const totalStock = sizes.reduce((sum, s) => sum + s.stock, 0);
      const validImages = form.imageUrls
        .map((u) => u.trim())
        .filter(Boolean)
        .map((url, idx) => ({ url, alt: `${form.name} ${idx + 1}` }));
      const payload = {
        name: form.name,
        category: form.category || catData?.categories[0]?._id,
        description: form.description || form.name,
        fabricDetails: form.fabricDetails,
        price: Number(form.price),
        originalPrice: Number(form.originalPrice),
        weightKg: Number(form.weightKg) || 0.5,
        stock: totalStock,
        sizes,
        colors,
        images:
          validImages.length > 0
            ? validImages
            : [{ url: '/images/cat-silk-sarees.jpg', alt: form.name }],
        isNewArrival: form.isNewArrival,
        isActive: form.isActive,
      };
      return editingId
        ? adminFetch(`/api/admin/products/${editingId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : adminFetch('/api/admin/products', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      qc.invalidateQueries({ queryKey: ['admin-alerts'] });
      setShowForm(false);
      setEditingId(null);
    },
  });

  const delMut = useMutation({
    mutationFn: (id: string) => adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-products'] }),
  });

  const addCatMut = useMutation({
    mutationFn: () =>
      adminFetch<{ category: Category }>('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: newCatName.trim(),
          image: form.imageUrls[0] || '/images/cat-kurtis.jpg',
          isActive: true,
          isFeatured: true,
        }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      setForm((f) => ({ ...f, category: res.category._id }));
      setNewCatName('');
      setShowNewCat(false);
    },
  });

  const handleImageUpload = async (
    slotIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadingSlot(slotIdx);
    setUploadStatus('Compressing...');
    setUploadError('');
    try {
      const resolvedUrl = await uploadCompressedImage(file, (info) =>
        setUploadStatus(info.statusText)
      );
      setForm((f) => {
        const next: [string, string, string, string] = [...f.imageUrls] as [
          string,
          string,
          string,
          string,
        ];
        next[slotIdx] = resolvedUrl;
        return { ...f, imageUrls: next };
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
      setUploadingSlot(null);
      setUploadStatus('');
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif-editorial text-3xl">Products Catalog</h2>
        <button
          onClick={() => {
            setEditingId(null);
            setSizeMode('apparel');
            setSizeStocks({ S: 5, M: 5, L: 5, XL: 5, XXL: 5, XXXL: 3, '4XL': 2, '5XL': 2 });
            setColors([{ name: 'Maroon', hex: '#671F32', imageIndex: 0 }]);
            setSizeColors({
              S: ['Maroon'],
              M: ['Maroon'],
              L: ['Maroon'],
              XL: ['Maroon'],
              XXL: ['Maroon'],
              XXXL: ['Maroon'],
              '4XL': ['Maroon'],
              '5XL': ['Maroon'],
            });
            setForm({
              name: '',
              category: catData?.categories[0]?._id || '',
              description: '',
              fabricDetails: '',
              price: 12000,
              originalPrice: 14000,
              stock: 10,
              weightKg: 0.5,
              imageUrls: ['/images/cat-silk-sarees.jpg', '', '', ''],
              isNewArrival: true,
              isActive: true,
            });
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-[#671F32] px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-white"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="rounded-2xl border border-[#C5A46D] bg-white p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Product Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
            />
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="flex-1 rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
                >
                  {catData?.categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowNewCat((v) => !v)}
                  className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs text-[#671F32] hover:bg-[#F1ECE3] whitespace-nowrap"
                >
                  + Category
                </button>
              </div>
              {showNewCat && (
                <div className="flex gap-2">
                  <input
                    placeholder="New Category Name"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="flex-1 rounded-xl border border-[#C5A46D] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => newCatName.trim() && addCatMut.mutate()}
                    className="rounded-xl bg-[#671F32] px-3 py-1.5 text-xs text-white"
                  >
                    Create
                  </button>
                </div>
              )}
            </div>
            <input
              type="number"
              required
              placeholder="Selling Price (INR)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              className="rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
            />
            <input
              type="number"
              required
              placeholder="Original Price (INR)"
              value={form.originalPrice}
              onChange={(e) => setForm({ ...form, originalPrice: Number(e.target.value) })}
              className="rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
            />
            <div>
              <label className="block text-[11px] uppercase tracking-[0.12em] text-[#24201E]/60 mb-1">
                Weight (KG) — Shipping
              </label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                required
                placeholder="0.5"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2 rounded-xl border border-[#E8E4DE] bg-[#FAF8F3] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#671F32]">
                  Product Photos (Up to 4 Photos — Shown on Storefront)
                </span>
                {uploadError && <span className="text-xs text-red-700">{uploadError}</span>}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const url = form.imageUrls[slotIdx] || '';
                  const isBusy = uploading && uploadingSlot === slotIdx;
                  return (
                    <div
                      key={slotIdx}
                      className="rounded-xl border border-[#E8E4DE] bg-white p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#24201E]/75">
                        <span>{slotIdx === 0 ? 'Photo 1 (Main)' : `Photo ${slotIdx + 1}`}</span>
                        {url && slotIdx > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => {
                                const next: [string, string, string, string] = [
                                  ...f.imageUrls,
                                ] as [string, string, string, string];
                                next[slotIdx] = '';
                                return { ...f, imageUrls: next };
                              })
                            }
                            className="text-red-600 hover:underline text-[10px]"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {url ? (
                          <img
                            src={url}
                            alt={`Photo ${slotIdx + 1}`}
                            className="h-12 w-10 rounded-lg object-cover border border-[#E8E4DE] shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-10 rounded-lg border border-dashed border-[#E8E4DE] bg-[#FAF8F3] shrink-0" />
                        )}
                        <input
                          placeholder={`Photo ${slotIdx + 1} URL`}
                          value={url}
                          onChange={(e) =>
                            setForm((f) => {
                              const next: [string, string, string, string] = [
                                ...f.imageUrls,
                              ] as [string, string, string, string];
                              next[slotIdx] = e.target.value;
                              return { ...f, imageUrls: next };
                            })
                          }
                          className="min-w-0 flex-1 rounded-lg border border-[#E8E4DE] px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <label className="cursor-pointer rounded-lg border border-[#E8E4DE] px-3 py-1.5 text-xs flex items-center justify-center gap-1.5 hover:bg-[#F1ECE3]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{isBusy ? uploadStatus || 'Uploading...' : `Upload Photo ${slotIdx + 1}`}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(slotIdx, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="sm:col-span-2 rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
            />
          </div>

          {/* Size & Separate Stock Section */}
          <div className="rounded-xl border border-[#E8E4DE] bg-[#FAF8F3] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#671F32]">
                  Sizes &amp; Separate Stock (S to 5XL)
                </div>
                <p className="text-[11px] text-[#24201E]/60">
                  Total Calculated Stock: <span className="font-semibold text-[#24201E]">{computedTotalStock}</span> units
                </p>
              </div>
              <select
                value={sizeMode}
                onChange={(e) => setSizeMode(e.target.value as 'apparel' | 'saree')}
                className="rounded-xl border border-[#E8E4DE] px-3 py-1.5 text-xs bg-white"
              >
                <option value="apparel">Apparel Sizes (S, M, L, XL, XXL, XXXL, 4XL, 5XL)</option>
                <option value="saree">Saree (Free Size 6.2m)</option>
              </select>
            </div>

            {sizeMode === 'saree' ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-[#24201E]">Free Size (6.2m) Stock:</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="w-28 rounded-xl border border-[#E8E4DE] bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                {colors.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#24201E]/65 mr-1">Colours for Saree:</span>
                    {colors.map((c) => {
                      const picked = (sizeColors['Free Size (6.2m)'] || []).includes(c.name);
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() =>
                            setSizeColors((prev) => {
                              const cur = prev['Free Size (6.2m)'] || [];
                              return {
                                ...prev,
                                'Free Size (6.2m)': cur.includes(c.name)
                                  ? cur.filter((x) => x !== c.name)
                                  : [...cur, c.name],
                              };
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${
                            picked
                              ? 'border-[#671F32] bg-[#671F32] text-white'
                              : 'border-[#E8E4DE] bg-white text-[#24201E]/75'
                          }`}
                        >
                          <span
                            style={{ backgroundColor: c.hex }}
                            className="h-2.5 w-2.5 rounded-full border border-black/15"
                          />
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {visibleApparelSizes.map((sz) => {
                  const enabled = sizeStocks[sz] !== undefined;
                  const pickedColors = sizeColors[sz] || [];
                  return (
                    <div
                      key={sz}
                      className={`rounded-xl border p-2.5 transition-colors ${
                        enabled ? 'border-[#671F32] bg-white' : 'border-[#E8E4DE] bg-white/50 opacity-60'
                      }`}
                    >
                      <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                        <span>{sz}</span>
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={(e) => {
                            setSizeStocks((prev) => {
                              const next = { ...prev };
                              if (e.target.checked) next[sz] = 5;
                              else delete next[sz];
                              return next;
                            });
                            if (e.target.checked && (!sizeColors[sz] || sizeColors[sz].length === 0)) {
                              setSizeColors((prev) => ({
                                ...prev,
                                [sz]: colors.map((c) => c.name),
                              }));
                            }
                          }}
                          className="accent-[#671F32]"
                        />
                      </label>
                      {enabled && (
                        <>
                          <input
                            type="number"
                            min={0}
                            value={sizeStocks[sz]}
                            onChange={(e) =>
                              setSizeStocks((prev) => ({
                                ...prev,
                                [sz]: Math.max(0, Number(e.target.value) || 0),
                              }))
                            }
                            placeholder="Qty"
                            className="mt-1.5 w-full rounded-lg border border-[#E8E4DE] px-2 py-1 text-xs"
                          />
                          {colors.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {colors.map((c) => {
                                const isPicked = pickedColors.includes(c.name);
                                return (
                                  <button
                                    key={c.name}
                                    type="button"
                                    title={`Toggle ${c.name} for ${sz}`}
                                    onClick={() =>
                                      setSizeColors((prev) => {
                                        const cur = prev[sz] || [];
                                        return {
                                          ...prev,
                                          [sz]: cur.includes(c.name)
                                            ? cur.filter((x) => x !== c.name)
                                            : [...cur, c.name],
                                        };
                                      })
                                    }
                                    className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] ${
                                      isPicked
                                        ? 'border-[#671F32] bg-[#671F32] text-white'
                                        : 'border-[#E8E4DE] bg-[#FAF8F3] text-[#24201E]/65'
                                    }`}
                                  >
                                    <span
                                      style={{ backgroundColor: c.hex }}
                                      className="h-2 w-2 rounded-full border border-black/15"
                                    />
                                    <span className="truncate max-w-[60px]">{c.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Material Stock Box (for customers buying material only) */}
                {(() => {
                  const sz = 'Material';
                  const enabled = sizeStocks[sz] !== undefined;
                  const pickedColors = sizeColors[sz] || [];
                  return (
                    <div
                      key={sz}
                      className={`rounded-xl border-2 p-2.5 transition-colors ${
                        enabled
                          ? 'border-[#C5A46D] bg-[#FFFDF8]'
                          : 'border-dashed border-[#C5A46D]/60 bg-white/50 opacity-75'
                      }`}
                    >
                      <label className="flex items-center justify-between text-xs font-semibold cursor-pointer text-[#671F32]">
                        <span>Material Stock</span>
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={(e) => {
                            setSizeStocks((prev) => {
                              const next = { ...prev };
                              if (e.target.checked) next[sz] = 10;
                              else delete next[sz];
                              return next;
                            });
                            if (e.target.checked && (!sizeColors[sz] || sizeColors[sz].length === 0)) {
                              setSizeColors((prev) => ({
                                ...prev,
                                [sz]: colors.map((c) => c.name),
                              }));
                            }
                          }}
                          className="accent-[#671F32]"
                        />
                      </label>
                      <div className="text-[10px] text-[#24201E]/55">Unstitched / Material Only</div>
                      {enabled && (
                        <>
                          <input
                            type="number"
                            min={0}
                            value={sizeStocks[sz]}
                            onChange={(e) =>
                              setSizeStocks((prev) => ({
                                ...prev,
                                [sz]: Math.max(0, Number(e.target.value) || 0),
                              }))
                            }
                            placeholder="Material Qty"
                            className="mt-1.5 w-full rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-xs"
                          />
                          {colors.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {colors.map((c) => {
                                const isPicked = pickedColors.includes(c.name);
                                return (
                                  <button
                                    key={c.name}
                                    type="button"
                                    title={`Toggle ${c.name} for Material`}
                                    onClick={() =>
                                      setSizeColors((prev) => {
                                        const cur = prev[sz] || [];
                                        return {
                                          ...prev,
                                          [sz]: cur.includes(c.name)
                                            ? cur.filter((x) => x !== c.name)
                                            : [...cur, c.name],
                                        };
                                      })
                                    }
                                    className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] ${
                                      isPicked
                                        ? 'border-[#671F32] bg-[#671F32] text-white'
                                        : 'border-[#E8E4DE] bg-[#FAF8F3] text-[#24201E]/65'
                                    }`}
                                  >
                                    <span
                                      style={{ backgroundColor: c.hex }}
                                      className="h-2 w-2 rounded-full border border-black/15"
                                    />
                                    <span className="truncate max-w-[60px]">{c.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Color Options Section */}
          <div className="rounded-xl border border-[#E8E4DE] bg-[#FAF8F3] p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#671F32]">
              Available Colours (Shown to Customers &amp; Used in Filters)
            </div>
            <div className="flex flex-wrap gap-2">
              {colors.map((c, idx) => (
                <span
                  key={`${c.name}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white px-3 py-1 text-xs"
                >
                  <span
                    style={{ backgroundColor: c.hex }}
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                  />
                  <span>{c.name}</span>
                  <button
                    type="button"
                    onClick={() => setColors((prev) => prev.filter((_, i) => i !== idx))}
                    className="ml-1 text-[#24201E]/50 hover:text-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_COLORS.map((pc) => {
                const already = colors.some(
                  (c) => c.name.toLowerCase() === pc.name.toLowerCase()
                );
                return (
                  <button
                    key={pc.name}
                    type="button"
                    onClick={() => {
                      if (!already) {
                        setColors((prev) => [...prev, { ...pc, imageIndex: 0 }]);
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] ${
                      already
                        ? 'border-[#671F32] bg-[#671F32]/10 text-[#671F32]'
                        : 'border-[#E8E4DE] bg-white hover:border-[#671F32]'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: pc.hex }}
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                    />
                    <span>+ {pc.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="color"
                value={customColorHex}
                onChange={(e) => setCustomColorHex(e.target.value)}
                className="h-8 w-10 rounded border border-[#E8E4DE] bg-white cursor-pointer"
              />
              <input
                placeholder="Custom Colour Name (e.g. Bottle Green)"
                value={customColorName}
                onChange={(e) => setCustomColorName(e.target.value)}
                className="flex-1 min-w-[180px] rounded-xl border border-[#E8E4DE] bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!customColorName.trim()) return;
                  setColors((prev) => [
                    ...prev,
                    { name: customColorName.trim(), hex: customColorHex, imageIndex: 0 },
                  ]);
                  setCustomColorName('');
                }}
                className="rounded-xl bg-[#671F32] px-3.5 py-1.5 text-xs text-white"
              >
                Add Colour
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isNewArrival}
                onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                className="accent-[#671F32]"
              />
              New Arrival
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="accent-[#671F32]"
              />
              Active
            </label>
          </div>

          {saveMut.isError && (
            <p className="text-xs font-medium text-red-700">
              {saveMut.error instanceof Error ? saveMut.error.message : 'Failed to save product'}
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saveMut.isPending || uploading}
              className="inline-flex items-center gap-2 rounded-full bg-[#671F32] px-6 py-2.5 text-xs uppercase tracking-[0.16em] text-white disabled:opacity-60 disabled:cursor-not-allowed transition-opacity"
            >
              {(saveMut.isPending || uploading) && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              <span>
                {uploading
                  ? 'Uploading Photo...'
                  : saveMut.isPending
                  ? editingId
                    ? 'Updating Product...'
                    : 'Creating Product...'
                  : editingId
                  ? 'Update Product'
                  : 'Create Product'}
              </span>
            </button>
            <button
              type="button"
              disabled={saveMut.isPending}
              onClick={() => setShowForm(false)}
              className="rounded-full border border-[#E8E4DE] px-6 py-2.5 text-xs uppercase disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-xs uppercase text-[#24201E]/60">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E4DE]">
            {prodData?.products.map((p) => (
              <tr key={p._id}>
                <td className="p-4 flex items-center gap-3">
                  <img
                    src={p.images[0]?.url}
                    alt={p.name}
                    className="h-12 w-10 rounded-lg object-cover"
                  />
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-[#24201E]/55">{p.sku}</div>
                  </div>
                </td>
                <td className="p-4 text-xs">
                  {p.category && typeof p.category === 'object' ? (
                    p.category.name
                  ) : !p.category ? (
                    <span className="text-amber-700 font-medium">No Category</span>
                  ) : (
                    ''
                  )}
                </td>
                <td className="p-4 font-semibold">{formatINR(p.price)}</td>
                <td className="p-4">
                  <div className="font-semibold">{p.stock}</div>
                  {p.sizes && p.sizes.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 max-w-[220px]">
                      {p.sizes.map((s) => (
                        <span
                          key={s.size}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            s.stock === 0
                              ? 'bg-red-100 text-red-700'
                              : s.stock <= 5
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-[#FAF8F3] text-[#24201E]/75'
                          }`}
                        >
                          {s.size}: {s.stock}
                        </span>
                      ))}
                    </div>
                  )}
                  {p.colors && p.colors.length > 0 && (
                    <div className="mt-1.5 flex items-center gap-1">
                      {p.colors.map((c) => (
                        <span
                          key={c.name}
                          title={c.name}
                          style={{ backgroundColor: c.hex }}
                          className="h-3 w-3 rounded-full border border-black/20"
                        />
                      ))}
                    </div>
                  )}
                </td>
                <td className="p-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] ${
                      p.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {p.isActive ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="p-4 text-right space-x-2">
                  <button
                    onClick={() => {
                      setEditingId(p._id);
                      const isSaree = p.sizes?.some((s) => s.size.toLowerCase().includes('free'));
                      setSizeMode(isSaree ? 'saree' : 'apparel');
                      if (!isSaree && p.sizes && p.sizes.length > 0) {
                        const mapped: Record<string, number> = {};
                        const mappedColors: Record<string, string[]> = {};
                        p.sizes.forEach((s) => {
                          mapped[s.size] = s.stock;
                          mappedColors[s.size] =
                            s.colors && s.colors.length > 0
                              ? s.colors
                              : (p.colors || []).map((c) => c.name);
                        });
                        setSizeStocks(mapped);
                        setSizeColors(mappedColors);
                      } else if (!isSaree) {
                        setSizeStocks({ S: 5, M: 5, L: 5, XL: 5, XXL: 5, XXXL: 3, '4XL': 2, '5XL': 2 });
                        setSizeColors({});
                      } else if (isSaree && p.sizes?.[0]) {
                        setSizeColors({
                          'Free Size (6.2m)':
                            p.sizes[0].colors && p.sizes[0].colors.length > 0
                              ? p.sizes[0].colors
                              : (p.colors || []).map((c) => c.name),
                        });
                      }
                      setColors(
                        p.colors && p.colors.length > 0
                          ? p.colors.map((c) => ({ ...c, imageIndex: c.imageIndex ?? 0 }))
                          : []
                      );
                      setForm({
                        name: p.name,
                        category:
                          (p.category && typeof p.category === 'object'
                            ? p.category._id
                            : p.category) ||
                          catData?.categories?.[0]?._id ||
                          '',
                        description: p.description || '',
                        fabricDetails: p.fabricDetails || '',
                        price: p.price,
                        originalPrice: p.originalPrice,
                        stock: p.stock,
                        weightKg: p.weightKg || 0.5,
                        imageUrls: [
                          p.images?.[0]?.url || '',
                          p.images?.[1]?.url || '',
                          p.images?.[2]?.url || '',
                          p.images?.[3]?.url || '',
                        ],
                        isNewArrival: p.isNewArrival,
                        isActive: p.isActive,
                      });
                      setShowForm(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-xs text-[#671F32] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => delMut.mutate(p._id)}
                    className="text-red-600 hover:text-red-800 inline-flex align-middle"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CategoriesView() {
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    image: '/images/cat-kurtis.jpg',
    displayOrder: 1,
    isActive: true,
    isFeatured: true,
  });

  const { data } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () =>
      adminFetch<{
        categories: Array<
          Category & { displayOrder?: number; isFeatured?: boolean }
        >;
      }>('/api/admin/categories'),
  });

  const saveMut = useMutation({
    mutationFn: () =>
      editingId
        ? adminFetch(`/api/admin/categories/${editingId}`, {
            method: 'PUT',
            body: JSON.stringify(form),
          })
        : adminFetch('/api/admin/categories', {
            method: 'POST',
            body: JSON.stringify(form),
          }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      setEditingId(null);
      setForm({
        name: '',
        description: '',
        image: '/images/cat-kurtis.jpg',
        displayOrder: (data?.categories.length || 0) + 1,
        isActive: true,
        isFeatured: true,
      });
    },
  });

  const delMut = useMutation({
    mutationFn: (id: string) => adminFetch(`/api/admin/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-categories'] }),
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadStatus('Compressing...');
    try {
      const url = await uploadCompressedImage(file, (info) =>
        setUploadStatus(info.statusText)
      );
      setForm((f) => ({ ...f, image: url }));
    } finally {
      setUploading(false);
      setUploadStatus('');
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif-editorial text-3xl">Categories &amp; Homepage Headings</h2>
        <p className="text-xs text-[#24201E]/65">
          Create or edit any category/section heading. Products added to a category automatically appear on the Homepage under that heading.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMut.mutate();
        }}
        className="rounded-2xl border border-[#C5A46D] bg-white p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            placeholder="Category / Homepage Heading Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="sm:col-span-2 rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Display Order"
            value={form.displayOrder}
            onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
            className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-2">
            <input
              required
              placeholder="Image URL"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              className="flex-1 rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <label className="cursor-pointer rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs hover:bg-[#F1ECE3]">
              <Upload className="h-3.5 w-3.5 inline mr-1" />
              {uploading ? uploadStatus || 'Uploading...' : 'Upload'}
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="accent-[#671F32]"
            />
            Active
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              className="accent-[#671F32]"
            />
            Show on Homepage
          </label>
          <button
            type="submit"
            className="rounded-full bg-[#671F32] px-6 py-2 text-xs uppercase tracking-[0.14em] text-white"
          >
            {editingId ? 'Update Category' : 'Create Category / Heading'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({
                  name: '',
                  description: '',
                  image: '/images/cat-kurtis.jpg',
                  displayOrder: 1,
                  isActive: true,
                  isFeatured: true,
                });
              }}
              className="text-xs text-[#24201E]/60 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-xs uppercase text-[#24201E]/60">
            <tr>
              <th className="p-3.5">Order</th>
              <th className="p-3.5">Category / Heading</th>
              <th className="p-3.5">Homepage</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E4DE]">
            {data?.categories.map((c) => (
              <tr key={c._id}>
                <td className="p-3.5 text-xs">{c.displayOrder ?? 0}</td>
                <td className="p-3.5 flex items-center gap-3">
                  <img
                    src={c.image}
                    alt={c.name}
                    className="h-10 w-10 rounded-full object-cover border border-[#E8E4DE]"
                  />
                  <div>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-[11px] text-[#24201E]/55">/{c.slug}</div>
                  </div>
                </td>
                <td className="p-3.5 text-xs">{c.isFeatured !== false ? 'Shown' : 'Hidden'}</td>
                <td className="p-3.5 text-xs">{c.isActive ? 'Active' : 'Inactive'}</td>
                <td className="p-3.5 text-right space-x-3">
                  <button
                    onClick={() => {
                      setEditingId(c._id);
                      setForm({
                        name: c.name,
                        description: c.description || '',
                        image: c.image,
                        displayOrder: c.displayOrder ?? 1,
                        isActive: c.isActive,
                        isFeatured: c.isFeatured !== false,
                      });
                    }}
                    className="text-xs text-[#671F32] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => delMut.mutate(c._id)}
                    className="text-red-600 hover:text-red-800 inline-flex align-middle"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function OrdersView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => adminFetch<{ orders: Order[]; statuses: string[] }>('/api/admin/orders'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, orderStatus }: { id: string; orderStatus: string }) =>
      adminFetch(`/api/admin/orders/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ orderStatus }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return (
    <div className="space-y-6">
      <h2 className="font-serif-editorial text-3xl">Orders Management</h2>
      <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-xs uppercase text-[#24201E]/60">
            <tr>
              <th className="p-4">Order #</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Items (Size &amp; Colour)</th>
              <th className="p-4">Total</th>
              <th className="p-4">Payment</th>
              <th className="p-4">Update Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E4DE]">
            {data?.orders.map((o) => (
              <tr key={o._id}>
                <td className="p-4 font-semibold text-[#671F32]">{o.orderNumber}</td>
                <td className="p-4">
                  <div>{o.customerInfo.name}</div>
                  <div className="text-xs text-[#24201E]/60">{o.customerInfo.phone}</div>
                </td>
                <td className="p-4 space-y-1 max-w-[260px]">
                  {(o.items || []).map((item, idx) => (
                    <div key={idx} className="text-xs text-[#24201E]">
                      <span className="font-medium">{item.name}</span> × {item.quantity}
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {item.selectedSize && (
                          <span className="rounded bg-[#FAF8F3] border border-[#E8E4DE] px-1.5 py-0.5 text-[10px] font-semibold text-[#671F32]">
                            Size: {item.selectedSize}
                          </span>
                        )}
                        {item.selectedColor && (
                          <span className="rounded bg-[#FAF8F3] border border-[#E8E4DE] px-1.5 py-0.5 text-[10px] font-semibold text-[#24201E]">
                            Colour: {item.selectedColor}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </td>
                <td className="p-4 font-semibold">{formatINR(o.totalAmount)}</td>
                <td className="p-4 text-xs uppercase">
                  {o.paymentMethod} • {o.paymentStatus}
                </td>
                <td className="p-4">
                  <select
                    value={o.orderStatus}
                    onChange={(e) => updateMut.mutate({ id: o._id, orderStatus: e.target.value })}
                    className="rounded-xl border border-[#E8E4DE] bg-white px-3 py-1.5 text-xs"
                  >
                    {data.statuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReviewsView() {
  const qc = useQueryClient();
  const [ssName, setSsName] = useState('');
  const [ssCaption, setSsCaption] = useState('');
  const [ssUrl, setSsUrl] = useState('');
  const [ssUploading, setSsUploading] = useState(false);
  const [ssUploadStatus, setSsUploadStatus] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => adminFetch<{ reviews: Review[] }>('/api/admin/reviews'),
  });

  const { data: ssData } = useQuery({
    queryKey: ['admin-review-screenshots'],
    queryFn: () =>
      adminFetch<{
        screenshots: Array<{
          _id: string;
          imageUrl: string;
          customerName: string;
          caption: string;
        }>;
      }>('/api/admin/review-screenshots'),
  });

  const approveMut = useMutation({
    mutationFn: ({ id, isApproved }: { id: string; isApproved: boolean }) =>
      adminFetch(`/api/admin/reviews/${id}/approve`, {
        method: 'PUT',
        body: JSON.stringify({ isApproved }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-reviews'] }),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => adminFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-reviews'] }),
  });

  const addSsMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/review-screenshots', {
        method: 'POST',
        body: JSON.stringify({
          imageUrl: ssUrl,
          customerName: ssName || 'Verified Customer',
          caption: ssCaption,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-review-screenshots'] });
      setSsUrl('');
      setSsName('');
      setSsCaption('');
    },
  });

  const delSsMut = useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/api/admin/review-screenshots/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-review-screenshots'] }),
  });

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSsUploading(true);
    setSsUploadStatus('Compressing...');
    try {
      const url = await uploadCompressedImage(file, (info) =>
        setSsUploadStatus(info.statusText)
      );
      setSsUrl(url);
    } finally {
      setSsUploading(false);
      setSsUploadStatus('');
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h2 className="font-serif-editorial text-3xl">Customer Review Screenshots</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addSsMut.mutate();
          }}
          className="rounded-2xl border border-[#E8E4DE] bg-white p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center"
        >
          <input
            placeholder="Customer Name (optional)"
            value={ssName}
            onChange={(e) => setSsName(e.target.value)}
            className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
          <input
            placeholder="Caption (optional)"
            value={ssCaption}
            onChange={(e) => setSsCaption(e.target.value)}
            className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-2">
            <input
              required
              placeholder="Screenshot URL *"
              value={ssUrl}
              onChange={(e) => setSsUrl(e.target.value)}
              className="flex-1 rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <label className="cursor-pointer rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs flex items-center gap-1 hover:bg-[#F1ECE3]">
              <Upload className="h-3.5 w-3.5" />
              <span>{ssUploading ? ssUploadStatus || 'Uploading...' : 'Upload'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleScreenshotUpload}
                className="hidden"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={!ssUrl || addSsMut.isPending}
            className="rounded-full bg-[#671F32] px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-white disabled:opacity-50"
          >
            Add Screenshot
          </button>
        </form>

        {ssData?.screenshots && ssData.screenshots.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {ssData.screenshots.map((sc) => (
              <div
                key={sc._id}
                className="relative rounded-2xl border border-[#E8E4DE] bg-white overflow-hidden"
              >
                <img
                  src={sc.imageUrl}
                  alt={sc.customerName}
                  className="aspect-[3/4] w-full object-cover"
                />
                <button
                  onClick={() => delSsMut.mutate(sc._id)}
                  className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-red-600 shadow"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <div className="p-2 text-xs truncate font-medium">{sc.customerName}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="font-serif-editorial text-3xl">Written Review Moderation</h2>
      {!data?.reviews?.length ? (
        <div className="rounded-2xl border border-[#E8E4DE] bg-white p-8 text-sm text-[#24201E]/65">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {data.reviews.map((r) => (
            <div
              key={r._id}
              className="rounded-2xl border border-[#E8E4DE] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="text-sm font-semibold">
                  {r.customerName} • {r.rating}/5 ★{' '}
                  {r.isVerifiedPurchase && (
                    <span className="text-xs text-[#671F32]">(Verified Purchase)</span>
                  )}
                </div>
                <div className="text-xs text-[#24201E]/60">{r.product?.name}</div>
                <p className="mt-1 text-sm text-[#24201E]/80">{r.comment}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => approveMut.mutate({ id: r._id, isApproved: !r.isApproved })}
                  className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs ${
                    r.isApproved
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-[#671F32] text-white'
                  }`}
                >
                  {r.isApproved ? <Check className="h-3.5 w-3.5" /> : null}
                  {r.isApproved ? 'Approved' : 'Approve'}
                </button>
                <button
                  onClick={() => delMut.mutate(r._id)}
                  className="rounded-full border border-[#E8E4DE] p-2 text-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}

export function SettingsView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => adminFetch<{ settings: Record<string, unknown> }>('/api/settings'),
  });

  const [form, setForm] = useState<Record<string, unknown> | null>(null);
  const current = form || data?.settings || {};

  const saveMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(current),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['public-settings'] }),
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-serif-editorial text-3xl">Store Contact, Social &amp; Footer Settings</h2>
        <p className="text-xs text-[#24201E]/65">
          All details entered here automatically update your website&rsquo;s Footer, WhatsApp Concierge, and Checkout.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMut.mutate();
        }}
        className="space-y-6"
      >
        {/* Section 1: Social Media & WhatsApp */}
        <div className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-4">
          <h3 className="font-serif-editorial text-2xl text-[#671F32] border-b border-[#E8E4DE] pb-2">
            1. WhatsApp, Instagram &amp; Facebook (Shown in Footer)
          </h3>
          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
              WhatsApp Number (with country code, e.g. 919150312075)
            </label>
            <input
              value={String(current.whatsappNumber || '')}
              onChange={(e) => setForm({ ...current, whatsappNumber: e.target.value })}
              placeholder="919150312075"
              className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
                Instagram Profile URL
              </label>
              <input
                type="url"
                value={String(current.instagramUrl || '')}
                onChange={(e) => setForm({ ...current, instagramUrl: e.target.value })}
                placeholder="https://www.instagram.com/laxmi_silks_tirupur_?avpt=eDFnaXFvY24zeTlj"
                className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
                Facebook Page URL
              </label>
              <input
                type="url"
                value={String(current.facebookUrl || '')}
                onChange={(e) => setForm({ ...current, facebookUrl: e.target.value })}
                placeholder="https://www.facebook.com/share/1DJoLJWMeQ/?mibextid=wwXIfr"
                className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
                YouTube Channel URL
              </label>
              <input
                type="url"
                value={String(current.youtubeUrl || '')}
                onChange={(e) => setForm({ ...current, youtubeUrl: e.target.value })}
                placeholder="https://youtube.com/@laxmisilk?si=09_5YxdJa17bEY3C"
                className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Store Address, Contact Phone & Email */}
        <div className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-4">
          <h3 className="font-serif-editorial text-2xl text-[#671F32] border-b border-[#E8E4DE] pb-2">
            2. Store Address, Contact Number &amp; Email (Shown in Footer)
          </h3>
          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
              Store Address
            </label>
            <textarea
              rows={2}
              value={String(current.storeAddress || '')}
              onChange={(e) => setForm({ ...current, storeAddress: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
                Contact Phone Number
              </label>
              <input
                value={String(current.supportPhone || '')}
                onChange={(e) => setForm({ ...current, supportPhone: e.target.value })}
                placeholder="+91 91503 12075"
                className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={String(current.supportEmail || '')}
                onChange={(e) => setForm({ ...current, supportEmail: e.target.value })}
                placeholder="onlykumeshkumar@gmail.com"
                className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Shipping & COD */}
        <div className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-4">
          <h3 className="font-serif-editorial text-2xl text-[#671F32] border-b border-[#E8E4DE] pb-2">
            3. Shipping (Per KG) &amp; Cash on Delivery
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
                Tamil Nadu Shipping (₹ per KG)
              </label>
              <input
                type="number"
                value={Number(current.tnShippingPerKg ?? 70)}
                onChange={(e) =>
                  setForm({ ...current, tnShippingPerKg: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
                Other States Shipping (₹ per KG)
              </label>
              <input
                type="number"
                value={Number(current.otherShippingPerKg ?? 120)}
                onChange={(e) =>
                  setForm({ ...current, otherShippingPerKg: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={Boolean(current.codEnabled)}
              onChange={(e) => setForm({ ...current, codEnabled: e.target.checked })}
              className="accent-[#671F32]"
            />
            Enable Cash on Delivery (COD)
          </label>
          <label className="flex items-center gap-2.5 text-sm pt-2 border-t border-[#E8E4DE]">
            <input
              type="checkbox"
              checked={Boolean(current.enableSizeS)}
              onChange={(e) => setForm({ ...current, enableSizeS: e.target.checked })}
              className="h-4 w-4 accent-[#671F32]"
            />
            <span className="font-medium text-[#671F32]">
              Enable &ldquo;S&rdquo; Size (Show S size in Product Upload &amp; Customer Storefront)
            </span>
          </label>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="rounded-full bg-[#671F32] px-8 py-3 text-xs uppercase tracking-[0.18em] text-white"
          >
            {saveMut.isPending ? 'Saving...' : 'Save All Contact & Store Settings'}
          </button>
          {saveMut.isSuccess && (
            <p className="text-xs text-emerald-700 font-medium">
              Saved! Footer &amp; Store settings updated.
            </p>
          )}
        </div>
      </form>
    </div>
  );
}

const DELETE_SECTIONS: Array<{
  key: 'orders' | 'crm' | 'erp' | 'reviews' | 'alerts';
  label: string;
  desc: string;
}> = [
  { key: 'orders', label: 'All Online Orders', desc: 'Deletes all customer orders & history' },
  { key: 'crm', label: 'All CRM Data', desc: 'Deletes all CRM customer records' },
  {
    key: 'erp',
    label: 'All ERP Data',
    desc: 'Deletes POS/Wholesale invoices, purchase orders, suppliers & wholesale buyers',
  },
  { key: 'reviews', label: 'All Reviews', desc: 'Deletes all customer product reviews' },
  { key: 'alerts', label: 'All Admin Alerts', desc: 'Clears order & low-stock alert history' },
];

export function DeleteDataView() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-data-counts'],
    queryFn: () =>
      adminFetch<{ counts: Record<string, number> }>('/api/admin/data-counts'),
  });

  const { data: prodData } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminFetch<{ products: Product[] }>('/api/admin/products'),
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminFetch<{ categories: Category[] }>('/api/admin/categories'),
  });

  const counts = data?.counts || {};
  const products = prodData?.products || [];
  const categories = catData?.categories || [];
  const allKeys = DELETE_SECTIONS.map((s) => s.key);

  const allProductsSelected =
    products.length > 0 && selectedProductIds.length === products.length;
  const allCategoriesSelected =
    categories.length > 0 && selectedCategoryIds.length === categories.length;
  const allEverythingSelected =
    selected.length === allKeys.length &&
    (products.length === 0 || allProductsSelected) &&
    (categories.length === 0 || allCategoriesSelected);

  const totalSelectedCount =
    selected.length + selectedProductIds.length + selectedCategoryIds.length;

  const delMut = useMutation({
    mutationFn: () =>
      adminFetch<{ message: string; deleted: Record<string, number> }>(
        '/api/admin/bulk-delete',
        {
          method: 'POST',
          body: JSON.stringify({
            targets: selected,
            productIds: selectedProductIds,
            categoryIds: selectedCategoryIds,
          }),
        }
      ),
    onSuccess: () => {
      setSelected([]);
      setSelectedProductIds([]);
      setSelectedCategoryIds([]);
      setConfirming(false);
      qc.invalidateQueries();
    },
  });

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-3xl text-[#24201E]">
            Delete Data (Products, Categories, CRM &amp; ERP)
          </h2>
          <p className="text-xs text-[#24201E]/65">
            Select individual Products, individual Categories, or CRM/ERP sections to delete.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 rounded-full border border-[#671F32] bg-white px-4 py-2 text-xs font-semibold text-[#671F32] cursor-pointer">
          <input
            type="checkbox"
            checked={allEverythingSelected}
            onChange={(e) => {
              if (e.target.checked) {
                setSelected([...allKeys]);
                setSelectedProductIds(products.map((p) => p._id));
                setSelectedCategoryIds(categories.map((c) => c._id));
              } else {
                setSelected([]);
                setSelectedProductIds([]);
                setSelectedCategoryIds([]);
              }
            }}
            className="h-4 w-4 accent-[#671F32]"
          />
          <span>Select All Everything</span>
        </label>
      </div>

      {/* 1. Select Products to Delete */}
      <div className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E8E4DE] pb-3">
          <label className="flex items-center gap-2.5 text-sm font-semibold text-[#671F32] cursor-pointer">
            <input
              type="checkbox"
              checked={allProductsSelected}
              onChange={(e) =>
                setSelectedProductIds(
                  e.target.checked ? products.map((p) => p._id) : []
                )
              }
              className="h-4 w-4 accent-[#671F32]"
            />
            <span>Products ({products.length})</span>
          </label>
          <span className="text-xs text-[#24201E]/60">
            {selectedProductIds.length} selected
          </span>
        </div>

        {products.length === 0 ? (
          <p className="text-xs text-[#24201E]/55">No products available.</p>
        ) : (
          <div className="max-h-64 overflow-y-auto divide-y divide-[#E8E4DE] pr-1">
            {products.map((p) => {
              const checked = selectedProductIds.includes(p._id);
              return (
                <label
                  key={p._id}
                  className="flex items-center justify-between gap-3 py-2.5 px-2 rounded-xl cursor-pointer hover:bg-[#FAF8F3]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedProductIds((prev) =>
                          e.target.checked
                            ? [...prev, p._id]
                            : prev.filter((id) => id !== p._id)
                        )
                      }
                      className="h-4 w-4 accent-[#671F32] shrink-0"
                    />
                    <img
                      src={p.images[0]?.url}
                      alt={p.name}
                      className="h-9 w-8 rounded object-cover shrink-0 border border-[#E8E4DE]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#24201E] truncate">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-[#24201E]/55">
                        {p.sku} · Stock: {p.stock}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#671F32] shrink-0">
                    {formatINR(p.price)}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Select Categories to Delete */}
      <div className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E8E4DE] pb-3">
          <label className="flex items-center gap-2.5 text-sm font-semibold text-[#671F32] cursor-pointer">
            <input
              type="checkbox"
              checked={allCategoriesSelected}
              onChange={(e) =>
                setSelectedCategoryIds(
                  e.target.checked ? categories.map((c) => c._id) : []
                )
              }
              className="h-4 w-4 accent-[#671F32]"
            />
            <span>Categories ({categories.length})</span>
          </label>
          <span className="text-xs text-[#24201E]/60">
            {selectedCategoryIds.length} selected
          </span>
        </div>

        {categories.length === 0 ? (
          <p className="text-xs text-[#24201E]/55">No categories available.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
            {categories.map((c) => {
              const checked = selectedCategoryIds.includes(c._id);
              return (
                <label
                  key={c._id}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2 cursor-pointer transition-colors ${
                    checked
                      ? 'border-red-300 bg-red-50/50'
                      : 'border-[#E8E4DE] hover:bg-[#FAF8F3]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setSelectedCategoryIds((prev) =>
                        e.target.checked
                          ? [...prev, c._id]
                          : prev.filter((id) => id !== c._id)
                      )
                    }
                    className="h-4 w-4 accent-[#671F32] shrink-0"
                  />
                  <span className="text-xs font-medium text-[#24201E] truncate">
                    {c.name}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. CRM, ERP, Orders, Reviews & Alerts */}
      <div className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E8E4DE] pb-3">
          <label className="flex items-center gap-2.5 text-sm font-semibold text-[#671F32] cursor-pointer">
            <input
              type="checkbox"
              checked={selected.length === allKeys.length}
              onChange={(e) => setSelected(e.target.checked ? [...allKeys] : [])}
              className="h-4 w-4 accent-[#671F32]"
            />
            <span>CRM, ERP, Orders &amp; Other Data</span>
          </label>
          <span className="text-xs text-[#24201E]/60">
            {selected.length} of {allKeys.length} selected
          </span>
        </div>

        <div className="divide-y divide-[#E8E4DE]">
          {DELETE_SECTIONS.map((sec) => {
            const checked = selected.includes(sec.key);
            return (
              <label
                key={sec.key}
                className="flex items-center justify-between gap-4 py-3 cursor-pointer hover:bg-[#FAF8F3] px-2 rounded-xl"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setSelected((prev) =>
                        e.target.checked
                          ? [...prev, sec.key]
                          : prev.filter((k) => k !== sec.key)
                      )
                    }
                    className="mt-1 h-4 w-4 accent-[#671F32]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#24201E]">{sec.label}</div>
                    <div className="text-xs text-[#24201E]/60">{sec.desc}</div>
                  </div>
                </div>
                <span className="rounded-full bg-[#FAF8F3] border border-[#E8E4DE] px-3 py-1 text-xs font-semibold text-[#671F32] shrink-0">
                  {counts[sec.key] ?? 0} records
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Action Bar */}
      <div className="rounded-2xl border border-[#E8E4DE] bg-white p-5 flex flex-wrap items-center gap-3">
        {!confirming ? (
          <button
            type="button"
            disabled={totalSelectedCount === 0 || delMut.isPending}
            onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-xs uppercase tracking-[0.16em] text-white hover:bg-red-700 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete Selected ({totalSelectedCount})</span>
          </button>
        ) : (
          <>
            <span className="text-xs font-semibold text-red-700">
              Permanently delete {selectedProductIds.length} product(s),{' '}
              {selectedCategoryIds.length} category(ies), and {selected.length} section(s)?
            </span>
            <button
              type="button"
              disabled={delMut.isPending}
              onClick={() => delMut.mutate()}
              className="rounded-full bg-red-700 px-5 py-2 text-xs uppercase tracking-[0.14em] text-white hover:bg-red-800"
            >
              {delMut.isPending ? 'Deleting...' : 'Confirm Delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-full border border-[#E8E4DE] px-5 py-2 text-xs uppercase"
            >
              Cancel
            </button>
          </>
        )}

        {delMut.isSuccess && (
          <span className="text-xs font-medium text-emerald-700">
            Selected data deleted successfully!
          </span>
        )}
      </div>
    </div>
  );
}
