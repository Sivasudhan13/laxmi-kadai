import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  MessageCircle,
  Printer,
  Receipt,
  UserCheck,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { adminFetch, formatINR } from '../lib/api';

interface Product {
  _id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  isActive: boolean;
  images: Array<{ url: string }>;
}

interface WholesaleBuyer {
  _id: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  gstin: string;
}

interface BillItem {
  key: string;
  productId?: string;
  name: string;
  sku: string;
  details: string;
  hsnCode: string;
  color: string;
  size: string;
  price: number;
  quantity: number;
  maxStock?: number;
  showDetails?: boolean;
}

interface Invoice {
  _id: string;
  invoiceNumber: string;
  billType?: 'retail' | 'wholesale';
  partyBusinessName?: string;
  partyGstin?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  items: Array<{
    name: string;
    sku: string;
    details?: string;
    hsnCode?: string;
    color?: string;
    size?: string;
    price: number;
    quantity: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discountAmount: number;
  gstPercent: number;
  gstAmount: number;
  totalAmount: number;
  amountPaid?: number;
  balanceDue?: number;
  paymentMethod: string;
  paymentStatus: string;
  whatsappUrl: string;
  createdAt: string;
}

export function BillingView() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [billType, setBillType] = useState<'retail' | 'wholesale'>('retail');
  const [wholesaleBuyerId, setWholesaleBuyerId] = useState('');
  const [partyBusinessName, setPartyBusinessName] = useState('');
  const [partyGstin, setPartyGstin] = useState('');

  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [crmMatch, setCrmMatch] = useState<{
    name: string;
    visitCount: number;
    totalSpent: number;
  } | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [gstPercent, setGstPercent] = useState(5);
  const [paymentMethod, setPaymentMethod] = useState<
    'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Credit' | 'Split'
  >('Cash');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Partial' | 'Unpaid'>('Paid');
  const [amountPaid, setAmountPaid] = useState(0);
  const [notes, setNotes] = useState('');

  const [customOpen, setCustomOpen] = useState(false);
  const [customItem, setCustomItem] = useState({
    name: '',
    details: '',
    hsnCode: '',
    color: '',
    size: '',
    price: 500,
    quantity: 1,
  });
  const [activeReceipt, setActiveReceipt] = useState<Invoice | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const { data: prodData } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminFetch<{ products: Product[] }>('/api/admin/products'),
  });

  const { data: invData } = useQuery({
    queryKey: ['admin-invoices'],
    queryFn: () => adminFetch<{ invoices: Invoice[] }>('/api/admin/invoices'),
  });

  const { data: buyersData } = useQuery({
    queryKey: ['admin-erp-wholesale-buyers'],
    queryFn: () => adminFetch<{ buyers: WholesaleBuyer[] }>('/api/admin/erp/wholesale-buyers'),
  });

  useEffect(() => {
    const digits = customerPhone.replace(/[^0-9]/g, '');
    if (digits.length < 10) {
      setCrmMatch(null);
      return;
    }
    const timer = setTimeout(() => {
      adminFetch<{
        customer: { name: string; email?: string; visitCount: number; totalSpent: number } | null;
      }>(`/api/admin/crm/customers/lookup?phone=${encodeURIComponent(digits)}`)
        .then((res) => {
          if (res.customer) {
            setCrmMatch(res.customer);
            if (!customerName) setCustomerName(res.customer.name);
            if (!customerEmail && res.customer.email) setCustomerEmail(res.customer.email);
          } else {
            setCrmMatch(null);
          }
        })
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [customerPhone]);

  const handleSelectWholesaleBuyer = (buyerId: string) => {
    setWholesaleBuyerId(buyerId);
    const buyer = buyersData?.buyers.find((b) => b._id === buyerId);
    if (buyer) {
      setPartyBusinessName(buyer.businessName);
      setPartyGstin(buyer.gstin || '');
      setCustomerName(buyer.contactPerson);
      setCustomerPhone(buyer.phone);
    }
  };

  const createBillMut = useMutation({
    mutationFn: () =>
      adminFetch<{ invoice: Invoice; whatsappUrl: string }>('/api/admin/invoices', {
        method: 'POST',
        body: JSON.stringify({
          billType,
          wholesaleBuyerId: billType === 'wholesale' && wholesaleBuyerId ? wholesaleBuyerId : null,
          partyBusinessName: billType === 'wholesale' ? partyBusinessName : '',
          partyGstin: billType === 'wholesale' ? partyGstin : '',
          customerName,
          customerPhone,
          customerEmail,
          items: billItems.map((i) => ({
            productId: i.productId,
            name: i.name,
            details: i.details,
            hsnCode: i.hsnCode,
            color: i.color,
            size: i.size,
            price: i.price,
            quantity: i.quantity,
          })),
          discountAmount: Number(discountAmount) || 0,
          gstPercent: Number(gstPercent) || 0,
          paymentMethod,
          paymentStatus,
          amountPaid: paymentStatus === 'Partial' ? Number(amountPaid) || 0 : undefined,
          notes,
        }),
      }),
    onSuccess: (res) => {
      setErrorMsg('');
      setBillItems([]);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setPartyBusinessName('');
      setPartyGstin('');
      setWholesaleBuyerId('');
      setDiscountAmount(0);
      setPaymentStatus('Paid');
      setAmountPaid(0);
      setNotes('');
      setCrmMatch(null);
      setActiveReceipt(res.invoice);
      qc.invalidateQueries({ queryKey: ['admin-invoices'] });
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      qc.invalidateQueries({ queryKey: ['admin-crm-customers'] });
      qc.invalidateQueries({ queryKey: ['admin-erp-inventory'] });
      qc.invalidateQueries({ queryKey: ['admin-erp-wholesale-buyers'] });
      qc.invalidateQueries({ queryKey: ['admin-analytics'] });
      if (res.whatsappUrl) {
        window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create bill');
    },
  });

  const addCatalogItem = (p: Product) => {
    if (p.stock <= 0) return;
    setBillItems((prev) => {
      const existing = prev.find((i) => i.productId === p._id);
      if (existing) {
        return prev.map((i) =>
          i.productId === p._id
            ? { ...i, quantity: Math.min(p.stock, i.quantity + 1) }
            : i
        );
      }
      return [
        ...prev,
        {
          key: p._id,
          productId: p._id,
          name: p.name,
          sku: p.sku,
          details: '',
          hsnCode: '',
          color: '',
          size: '',
          price: p.price,
          quantity: 1,
          maxStock: p.stock,
          showDetails: false,
        },
      ];
    });
  };

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customItem.name.trim()) return;
    setBillItems((prev) => [
      ...prev,
      {
        key: `custom-${Date.now()}`,
        name: customItem.name.trim(),
        sku: 'CUSTOM',
        details: customItem.details.trim(),
        hsnCode: customItem.hsnCode.trim(),
        color: customItem.color.trim(),
        size: customItem.size.trim(),
        price: Number(customItem.price) || 0,
        quantity: Math.max(1, Number(customItem.quantity) || 1),
        showDetails: Boolean(customItem.details || customItem.color || customItem.size),
      },
    ]);
    setCustomItem({
      name: '',
      details: '',
      hsnCode: '',
      color: '',
      size: '',
      price: 500,
      quantity: 1,
    });
    setCustomOpen(false);
  };

  const updateItemField = (key: string, patch: Partial<BillItem>) => {
    setBillItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  };

  const subtotal = billItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const safeDiscount = Math.min(subtotal, Math.max(0, Number(discountAmount) || 0));
  const taxable = Math.max(0, subtotal - safeDiscount);
  const gstAmount = Math.round((taxable * (Number(gstPercent) || 0)) / 100);
  const grandTotal = Math.round(taxable + gstAmount);

  const filteredProducts = (prodData?.products || []).filter((p) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-editorial text-3xl text-[#24201E]">
            POS &amp; Wholesale Billing
          </h2>
          <p className="text-xs text-[#24201E]/65">
            Create retail or wholesale bills with optional product details, deduct ERP stock, and send straight to the customer&rsquo;s WhatsApp.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-[#E8E4DE] bg-white p-1">
            {(['retail', 'wholesale'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setBillType(mode)}
                className={`rounded-full px-4 py-1.5 text-xs uppercase tracking-[0.14em] transition-colors ${
                  billType === mode
                    ? 'bg-[#671F32] text-white font-semibold'
                    : 'text-[#24201E]/70'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          <button
            onClick={() => setCustomOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#671F32] px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#671F32] hover:bg-[#671F32] hover:text-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> Custom Item
          </button>
        </div>
      </div>

      {customOpen && (
        <form
          onSubmit={addCustomItem}
          className="rounded-2xl border border-[#C5A46D] bg-white p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              placeholder="Item Name (e.g. Bridal Blouse Stitching) *"
              value={customItem.name}
              onChange={(e) => setCustomItem({ ...customItem, name: e.target.value })}
              className="sm:col-span-2 rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              min={0}
              placeholder="Price (₹)"
              value={customItem.price}
              onChange={(e) => setCustomItem({ ...customItem, price: Number(e.target.value) })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              min={1}
              placeholder="Qty"
              value={customItem.quantity}
              onChange={(e) => setCustomItem({ ...customItem, quantity: Number(e.target.value) })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              placeholder="Optional Product Details / Fabric"
              value={customItem.details}
              onChange={(e) => setCustomItem({ ...customItem, details: e.target.value })}
              className="sm:col-span-2 rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs"
            />
            <input
              placeholder="Colour (optional)"
              value={customItem.color}
              onChange={(e) => setCustomItem({ ...customItem, color: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs"
            />
            <input
              placeholder="Size / HSN (optional)"
              value={customItem.size}
              onChange={(e) => setCustomItem({ ...customItem, size: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#671F32] px-5 py-2 text-xs uppercase tracking-[0.14em] text-white"
          >
            Add to Bill
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Catalog Picker */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#24201E]/45" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product by name or SKU..."
              className="w-full rounded-2xl border border-[#E8E4DE] bg-white pl-10 pr-4 py-2.5 text-sm focus:border-[#671F32] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pr-1">
            {filteredProducts.map((p) => (
              <button
                key={p._id}
                type="button"
                disabled={p.stock <= 0}
                onClick={() => addCatalogItem(p)}
                className="flex items-center gap-3 rounded-2xl border border-[#E8E4DE] bg-white p-3 text-left hover:border-[#671F32] disabled:opacity-45 transition-colors"
              >
                <img
                  src={p.images[0]?.url}
                  alt={p.name}
                  className="h-14 w-12 rounded-xl object-cover shrink-0 bg-[#F1ECE3]"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-[#24201E] truncate">{p.name}</div>
                  <div className="text-[11px] text-[#24201E]/55">
                    {p.sku} • Stock: {p.stock}
                  </div>
                  <div className="text-xs font-semibold text-[#671F32] mt-0.5">
                    {formatINR(p.price)}
                  </div>
                </div>
                <Plus className="h-4 w-4 text-[#671F32] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active Bill */}
        <div className="lg:col-span-5 rounded-3xl border border-[#E8E4DE] bg-white p-5 sm:p-6 space-y-4 h-fit shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E8E4DE] pb-3">
            <h3 className="font-serif-editorial text-2xl flex items-center gap-2">
              <Receipt className="h-5 w-5 text-[#671F32]" />{' '}
              {billType === 'wholesale' ? 'Wholesale B2B Bill' : 'Retail POS Bill'}
            </h3>
            {billItems.length > 0 && (
              <button onClick={() => setBillItems([])} className="text-xs text-red-600 hover:underline">
                Clear
              </button>
            )}
          </div>

          {billType === 'wholesale' && (
            <div className="space-y-2.5 rounded-2xl bg-[#FAF8F3] p-3 border border-[#E8E4DE]">
              <select
                value={wholesaleBuyerId}
                onChange={(e) => handleSelectWholesaleBuyer(e.target.value)}
                className="w-full rounded-xl border border-[#E8E4DE] bg-white px-3 py-2 text-xs"
              >
                <option value="">Select Registered Wholesale Buyer (Optional)</option>
                {buyersData?.buyers.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.businessName} ({b.contactPerson})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Business / Boutique Name"
                  value={partyBusinessName}
                  onChange={(e) => setPartyBusinessName(e.target.value)}
                  className="rounded-xl border border-[#E8E4DE] bg-white px-3 py-2 text-xs"
                />
                <input
                  placeholder="Buyer GSTIN (optional)"
                  value={partyGstin}
                  onChange={(e) => setPartyGstin(e.target.value)}
                  className="rounded-xl border border-[#E8E4DE] bg-white px-3 py-2 text-xs uppercase"
                />
              </div>
            </div>
          )}

          {/* Customer Details (WhatsApp target) */}
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#24201E]/65 mb-1">
                Customer WhatsApp Number *
              </label>
              <input
                type="tel"
                required
                placeholder="e.g. 9876543210 or 919876543210"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full rounded-xl border border-[#E8E4DE] px-3.5 py-2 text-sm focus:border-[#671F32] focus:outline-none"
              />
              {crmMatch && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-0.5 text-[11px] text-emerald-800">
                  <UserCheck className="h-3 w-3" />
                  <span>
                    Returning CRM Customer ({crmMatch.visitCount} visits •{' '}
                    {formatINR(crmMatch.totalSpent)})
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Customer Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="rounded-xl border border-[#E8E4DE] px-3.5 py-2 text-sm"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="rounded-xl border border-[#E8E4DE] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Bill Line Items with Optional Product Details */}
          <div className="space-y-3 max-h-64 overflow-y-auto border-y border-[#E8E4DE] py-3">
            {billItems.length === 0 ? (
              <p className="text-xs text-[#24201E]/55 text-center py-4">
                Select products from the left to build a bill.
              </p>
            ) : (
              billItems.map((item) => (
                <div key={item.key} className="space-y-2 rounded-xl bg-[#FAF8F3]/70 p-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{item.name}</div>
                      <button
                        type="button"
                        onClick={() => updateItemField(item.key, { showDetails: !item.showDetails })}
                        className="inline-flex items-center gap-0.5 text-[10px] text-[#671F32] hover:underline"
                      >
                        {item.showDetails ? (
                          <>
                            <ChevronUp className="h-3 w-3" /> Hide Details
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3 w-3" /> + Product Details / Rate
                          </>
                        )}
                      </button>
                    </div>
                    <div className="inline-flex items-center rounded-full border border-[#E8E4DE] bg-white">
                      <button
                        onClick={() =>
                          setBillItems((prev) =>
                            prev
                              .map((i) =>
                                i.key === item.key ? { ...i, quantity: i.quantity - 1 } : i
                              )
                              .filter((i) => i.quantity > 0)
                          )
                        }
                        className="p-1"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2 font-semibold">{item.quantity}</span>
                      <button
                        onClick={() =>
                          setBillItems((prev) =>
                            prev.map((i) =>
                              i.key === item.key
                                ? {
                                    ...i,
                                    quantity: item.maxStock
                                      ? Math.min(item.maxStock, i.quantity + 1)
                                      : i.quantity + 1,
                                  }
                                : i
                            )
                          )
                        }
                        className="p-1"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="font-semibold w-16 text-right">
                      {formatINR(item.price * item.quantity)}
                    </span>
                    <button
                      onClick={() => setBillItems((prev) => prev.filter((i) => i.key !== item.key))}
                      className="text-[#24201E]/40 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.showDetails && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <input
                        type="number"
                        min={0}
                        placeholder="Unit Rate (₹)"
                        value={item.price}
                        onChange={(e) =>
                          updateItemField(item.key, { price: Math.max(0, Number(e.target.value)) })
                        }
                        className="rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-[11px]"
                      />
                      <input
                        placeholder="HSN Code (optional)"
                        value={item.hsnCode}
                        onChange={(e) => updateItemField(item.key, { hsnCode: e.target.value })}
                        className="rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-[11px]"
                      />
                      <input
                        placeholder="Colour (optional)"
                        value={item.color}
                        onChange={(e) => updateItemField(item.key, { color: e.target.value })}
                        className="rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-[11px]"
                      />
                      <input
                        placeholder="Size (optional)"
                        value={item.size}
                        onChange={(e) => updateItemField(item.key, { size: e.target.value })}
                        className="rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-[11px]"
                      />
                      <input
                        placeholder="Product Details / Fabric / Notes (optional)"
                        value={item.details}
                        onChange={(e) => updateItemField(item.key, { details: e.target.value })}
                        className="col-span-2 rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-[11px]"
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Discount, GST & Payment */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div>
              <label className="block text-[#24201E]/60 mb-1">Discount (₹)</label>
              <input
                type="number"
                min={0}
                value={discountAmount}
                onChange={(e) => setDiscountAmount(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E8E4DE] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[#24201E]/60 mb-1">GST (%)</label>
              <select
                value={gstPercent}
                onChange={(e) => setGstPercent(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E8E4DE] px-2 py-2 bg-white"
              >
                <option value={0}>0%</option>
                <option value={5}>5%</option>
                <option value={12}>12%</option>
              </select>
            </div>
            <div>
              <label className="block text-[#24201E]/60 mb-1">Payment</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                className="w-full rounded-xl border border-[#E8E4DE] px-2 py-2 bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Credit">Credit</option>
                <option value="Split">Split</option>
              </select>
            </div>
            <div>
              <label className="block text-[#24201E]/60 mb-1">Status</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as typeof paymentStatus)}
                className="w-full rounded-xl border border-[#E8E4DE] px-2 py-2 bg-white"
              >
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Unpaid">Credit/Unpaid</option>
              </select>
            </div>
          </div>

          {paymentStatus === 'Partial' && (
            <input
              type="number"
              min={0}
              max={grandTotal}
              placeholder="Amount Paid Now (₹)"
              value={amountPaid}
              onChange={(e) => setAmountPaid(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs"
            />
          )}

          {/* Totals */}
          <div className="space-y-1 text-sm bg-[#FAF8F3] rounded-2xl p-4">
            <div className="flex justify-between text-xs text-[#24201E]/70">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {safeDiscount > 0 && (
              <div className="flex justify-between text-xs text-emerald-700">
                <span>Discount</span>
                <span>-{formatINR(safeDiscount)}</span>
              </div>
            )}
            {gstAmount > 0 && (
              <div className="flex justify-between text-xs text-[#24201E]/70">
                <span>GST ({gstPercent}%)</span>
                <span>{formatINR(gstAmount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-[#E8E4DE] font-semibold text-base text-[#671F32]">
              <span>Grand Total</span>
              <span>{formatINR(grandTotal)}</span>
            </div>
          </div>

          {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

          <button
            type="button"
            disabled={
              createBillMut.isPending ||
              billItems.length === 0 ||
              !customerName.trim() ||
              !customerPhone.trim()
            }
            onClick={() => createBillMut.mutate()}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-[#671F32] py-3.5 text-xs uppercase tracking-[0.18em] font-semibold text-white hover:bg-[#3F1525] disabled:opacity-50 transition-colors"
          >
            <MessageCircle className="h-4 w-4 text-[#C5A46D]" />
            <span>
              {createBillMut.isPending
                ? 'Generating Bill...'
                : 'Generate Bill & Send to Customer WhatsApp'}
            </span>
          </button>
        </div>
      </div>

      {/* Recent Bills Table */}
      <div className="rounded-2xl border border-[#E8E4DE] bg-white p-6">
        <h3 className="font-serif-editorial text-2xl mb-4">Recent POS &amp; Wholesale Bills</h3>
        {!invData?.invoices?.length ? (
          <p className="text-sm text-[#24201E]/60">No bills generated yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E4DE] text-xs uppercase text-[#24201E]/60">
                <tr>
                  <th className="py-2">Bill #</th>
                  <th className="py-2">Type</th>
                  <th className="py-2">Customer / Party</th>
                  <th className="py-2">Total</th>
                  <th className="py-2">Payment</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DE]">
                {invData.invoices.map((inv) => (
                  <tr key={inv._id}>
                    <td className="py-3 font-semibold text-[#671F32]">{inv.invoiceNumber}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${
                          inv.billType === 'wholesale'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-[#F1ECE3] text-[#671F32]'
                        }`}
                      >
                        {inv.billType || 'retail'}
                      </span>
                    </td>
                    <td className="py-3">
                      <div>{inv.partyBusinessName || inv.customerName}</div>
                      <div className="text-xs text-[#24201E]/55">{inv.customerPhone}</div>
                    </td>
                    <td className="py-3 font-semibold">{formatINR(inv.totalAmount)}</td>
                    <td className="py-3 text-xs">
                      {inv.paymentMethod} ({inv.paymentStatus})
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <a
                        href={inv.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-800 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3 w-3" /> WhatsApp
                      </a>
                      <button
                        onClick={() => setActiveReceipt(inv)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E8E4DE] px-3 py-1 text-xs hover:border-[#671F32]"
                      >
                        <Printer className="h-3 w-3" /> Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Receipt Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8E4DE] pb-3">
              <div>
                <div className="font-serif-editorial text-2xl text-[#671F32]">
                  LAXMI Silks &amp; Readymades
                </div>
                <div className="text-xs text-[#24201E]/60">
                  {activeReceipt.billType === 'wholesale' ? 'WHOLESALE INVOICE' : 'TAX INVOICE'} #
                  {activeReceipt.invoiceNumber} •{' '}
                  {new Date(activeReceipt.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
              <button onClick={() => setActiveReceipt(null)} className="p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-xs space-y-1">
              {activeReceipt.partyBusinessName && (
                <div>
                  <strong>Party:</strong> {activeReceipt.partyBusinessName}{' '}
                  {activeReceipt.partyGstin ? `(GSTIN: ${activeReceipt.partyGstin})` : ''}
                </div>
              )}
              <div>
                <strong>Customer:</strong> {activeReceipt.customerName}
              </div>
              <div>
                <strong>WhatsApp:</strong> {activeReceipt.customerPhone}
              </div>
              <div>
                <strong>Payment:</strong> {activeReceipt.paymentMethod} ({activeReceipt.paymentStatus})
              </div>
            </div>

            <div className="border-y border-[#E8E4DE] py-3 space-y-2 text-xs">
              {activeReceipt.items.map((i, idx) => {
                const meta = [i.color, i.size, i.hsnCode ? `HSN:${i.hsnCode}` : '', i.details]
                  .filter(Boolean)
                  .join(' • ');
                return (
                  <div key={idx} className="flex justify-between gap-2">
                    <div>
                      <div>
                        {i.name} × {i.quantity}
                      </div>
                      {meta && <div className="text-[10px] text-[#24201E]/60">{meta}</div>}
                    </div>
                    <span className="font-semibold shrink-0">{formatINR(i.lineTotal)}</span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(activeReceipt.subtotal)}</span>
              </div>
              {activeReceipt.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-{formatINR(activeReceipt.discountAmount)}</span>
                </div>
              )}
              {activeReceipt.gstAmount > 0 && (
                <div className="flex justify-between">
                  <span>GST ({activeReceipt.gstPercent}%)</span>
                  <span>{formatINR(activeReceipt.gstAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#E8E4DE] text-sm font-bold text-[#671F32]">
                <span>Grand Total</span>
                <span>{formatINR(activeReceipt.totalAmount)}</span>
              </div>
              {activeReceipt.balanceDue ? (
                <div className="flex justify-between text-red-700 font-semibold">
                  <span>Balance Due</span>
                  <span>{formatINR(activeReceipt.balanceDue)}</span>
                </div>
              ) : null}
            </div>

            <div className="flex gap-2 pt-2">
              <a
                href={activeReceipt.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 rounded-full bg-[#671F32] py-2.5 text-xs uppercase tracking-[0.14em] text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Send to WhatsApp
              </a>
              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#E8E4DE] px-4 py-2.5 text-xs uppercase"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
