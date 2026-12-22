import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Plus,
  MessageCircle,
  Users,
  Award,
  IndianRupee,
  Repeat,
  Boxes,
  Truck,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { adminFetch, formatINR } from '../lib/api';

interface CrmCustomer {
  _id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  tags: string[];
  notes: string;
  totalSpent: number;
  visitCount: number;
  lastPurchaseAt: string | null;
  interactions: Array<{ _id: string; type: string; note: string; createdAt: string }>;
}

export function CrmView() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newCust, setNewCust] = useState({ name: '', phone: '', email: '', city: '', tags: 'Walk-In' });
  const [noteForm, setNoteForm] = useState({ type: 'WhatsApp', note: '' });

  const { data } = useQuery({
    queryKey: ['admin-crm-customers', search],
    queryFn: () =>
      adminFetch<{
        customers: CrmCustomer[];
        summary: {
          totalCustomers: number;
          vipCount: number;
          repeatBuyers: number;
          totalLifetimeValue: number;
        };
      }>(`/api/admin/crm/customers?search=${encodeURIComponent(search)}`),
  });

  const { data: detailData } = useQuery({
    queryKey: ['admin-crm-detail', selectedId],
    queryFn: () =>
      adminFetch<{
        customer: CrmCustomer;
        invoices: Array<{ _id: string; invoiceNumber: string; totalAmount: number; createdAt: string }>;
        onlineOrders: Array<{ _id: string; orderNumber: string; totalAmount: number; orderStatus: string }>;
      }>(`/api/admin/crm/customers/${selectedId}`),
    enabled: Boolean(selectedId),
  });

  const addMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/crm/customers', {
        method: 'POST',
        body: JSON.stringify({
          ...newCust,
          tags: newCust.tags.split(',').map((t) => t.trim()).filter(Boolean),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-crm-customers'] });
      setShowAdd(false);
      setNewCust({ name: '', phone: '', email: '', city: '', tags: 'Walk-In' });
    },
  });

  const noteMut = useMutation({
    mutationFn: () =>
      adminFetch(`/api/admin/crm/customers/${selectedId}/interactions`, {
        method: 'POST',
        body: JSON.stringify(noteForm),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-crm-detail', selectedId] });
      setNoteForm({ type: 'WhatsApp', note: '' });
    },
  });

  const s = data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-editorial text-3xl">Customer Relationship Management (CRM)</h2>
          <p className="text-xs text-[#24201E]/65">
            Track walk-in &amp; online patrons, lifetime value, VIP segments, and WhatsApp follow-ups.
          </p>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#671F32] px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-white w-fit"
        >
          <Plus className="h-4 w-4" /> Add Customer
        </button>
      </div>

      {/* CRM KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Customers', value: s?.totalCustomers ?? 0, icon: Users },
          { label: 'VIP Patrons', value: s?.vipCount ?? 0, icon: Award },
          { label: 'Repeat Buyers', value: s?.repeatBuyers ?? 0, icon: Repeat },
          { label: 'Lifetime Value', value: formatINR(s?.totalLifetimeValue || 0), icon: IndianRupee },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-[#E8E4DE] bg-white p-4">
            <div className="flex items-center justify-between text-xs uppercase text-[#24201E]/60">
              <span>{k.label}</span>
              <k.icon className="h-4 w-4 text-[#C5A46D]" />
            </div>
            <div className="mt-2 font-serif-editorial text-2xl text-[#24201E]">{k.value}</div>
          </div>
        ))}
      </div>

      {showAdd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMut.mutate();
          }}
          className="rounded-2xl border border-[#C5A46D] bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input
            required
            placeholder="Full Name *"
            value={newCust.name}
            onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
            className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="WhatsApp Phone *"
            value={newCust.phone}
            onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
            className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
          <input
            placeholder="City"
            value={newCust.city}
            onChange={(e) => setNewCust({ ...newCust, city: e.target.value })}
            className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
          <input
            placeholder="Tags (e.g. VIP, Bridal)"
            value={newCust.tags}
            onChange={(e) => setNewCust({ ...newCust, tags: e.target.value })}
            className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-full bg-[#671F32] px-5 py-2 text-xs uppercase tracking-[0.14em] text-white"
          >
            Save
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#24201E]/45" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name, phone, or tag..."
              className="w-full rounded-2xl border border-[#E8E4DE] bg-white pl-10 pr-4 py-2.5 text-sm"
            />
          </div>

          <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-xs uppercase text-[#24201E]/60">
                <tr>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Phone</th>
                  <th className="p-3.5">Visits</th>
                  <th className="p-3.5">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DE]">
                {!data?.customers?.length ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-xs text-[#24201E]/60">
                      No CRM customers yet. Customers are added automatically when you create a POS bill!
                    </td>
                  </tr>
                ) : (
                  data.customers.map((c) => (
                    <tr
                      key={c._id}
                      onClick={() => setSelectedId(c._id)}
                      className={`cursor-pointer hover:bg-[#FAF8F3] ${
                        selectedId === c._id ? 'bg-[#F1ECE3]/65' : ''
                      }`}
                    >
                      <td className="p-3.5">
                        <div className="font-medium">{c.name}</div>
                        <div className="flex flex-wrap gap-1 mt-0.5">
                          {c.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-[#F1ECE3] px-2 py-0.5 text-[10px] text-[#671F32]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3.5 text-xs">{c.phone}</td>
                      <td className="p-3.5 text-xs">{c.visitCount}</td>
                      <td className="p-3.5 font-semibold">{formatINR(c.totalSpent)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer 360° Panel */}
        <div className="lg:col-span-5 rounded-3xl border border-[#E8E4DE] bg-white p-6 h-fit space-y-5">
          {!detailData?.customer ? (
            <p className="text-sm text-[#24201E]/60 py-8 text-center">
              Select a customer to view their 360° profile, purchase history, and interaction log.
            </p>
          ) : (
            <>
              <div className="flex items-start justify-between border-b border-[#E8E4DE] pb-4">
                <div>
                  <h3 className="font-serif-editorial text-2xl">{detailData.customer.name}</h3>
                  <p className="text-xs text-[#24201E]/65">
                    +{detailData.customer.phone} {detailData.customer.city ? `• ${detailData.customer.city}` : ''}
                  </p>
                </div>
                <a
                  href={`https://wa.me/${detailData.customer.phone}?text=${encodeURIComponent(
                    `Namaste ${detailData.customer.name}, warm greetings from LAXMI Silks & Readymades!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs uppercase tracking-[0.16em] text-[#671F32] font-semibold">
                  Purchase History
                </h4>
                {detailData.invoices.length === 0 && detailData.onlineOrders.length === 0 ? (
                  <p className="text-xs text-[#24201E]/55">No purchases recorded.</p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
                    {detailData.invoices.map((inv) => (
                      <div key={inv._id} className="flex justify-between rounded-xl bg-[#FAF8F3] px-3 py-2">
                        <span>POS Bill {inv.invoiceNumber}</span>
                        <span className="font-semibold">{formatINR(inv.totalAmount)}</span>
                      </div>
                    ))}
                    {detailData.onlineOrders.map((ord) => (
                      <div key={ord._id} className="flex justify-between rounded-xl bg-[#FAF8F3] px-3 py-2">
                        <span>Online {ord.orderNumber} ({ord.orderStatus})</span>
                        <span className="font-semibold">{formatINR(ord.totalAmount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 border-t border-[#E8E4DE] pt-4">
                <h4 className="text-xs uppercase tracking-[0.16em] text-[#671F32] font-semibold">
                  Log Interaction / Follow-up
                </h4>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    noteMut.mutate();
                  }}
                  className="flex gap-2"
                >
                  <select
                    value={noteForm.type}
                    onChange={(e) => setNoteForm({ ...noteForm, type: e.target.value })}
                    className="rounded-xl border border-[#E8E4DE] px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Call">Call</option>
                    <option value="In-Store">In-Store</option>
                    <option value="Note">Note</option>
                  </select>
                  <input
                    required
                    placeholder="Add note..."
                    value={noteForm.note}
                    onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
                    className="flex-1 rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#671F32] px-4 py-2 text-xs text-white"
                  >
                    Log
                  </button>
                </form>

                <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
                  {detailData.customer.interactions.map((int) => (
                    <div key={int._id} className="rounded-xl border border-[#E8E4DE] px-3 py-2">
                      <span className="font-semibold text-[#671F32]">{int.type}:</span> {int.note}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function ErpView() {
  const qc = useQueryClient();
  const [subTab, setSubTab] = useState<'inventory' | 'wholesale' | 'suppliers' | 'pos'>('inventory');
  const [supForm, setSupForm] = useState({ name: '', phone: '', gstin: '', category: 'Silk Weavers' });
  const [poForm, setPoForm] = useState({ supplierId: '', productId: '', quantity: 5, unitCost: 8000 });
  const [buyerForm, setBuyerForm] = useState({
    businessName: '',
    contactPerson: '',
    phone: '',
    gstin: '',
    city: '',
    creditLimit: 100000,
  });

  const { data: invData } = useQuery({
    queryKey: ['admin-erp-inventory'],
    queryFn: () =>
      adminFetch<{
        products: Array<{
          _id: string;
          name: string;
          sku: string;
          price: number;
          stock: number;
          category?: { name: string };
        }>;
        summary: {
          totalUnits: number;
          totalValuation: number;
          lowStockCount: number;
          outOfStockCount: number;
        };
      }>('/api/admin/erp/inventory'),
  });

  const { data: supData } = useQuery({
    queryKey: ['admin-erp-suppliers'],
    queryFn: () =>
      adminFetch<{
        suppliers: Array<{ _id: string; name: string; phone: string; gstin: string; category: string }>;
      }>('/api/admin/erp/suppliers'),
  });

  const { data: poData } = useQuery({
    queryKey: ['admin-erp-pos'],
    queryFn: () =>
      adminFetch<{
        purchaseOrders: Array<{
          _id: string;
          poNumber: string;
          supplier: { name: string } | null;
          totalCost: number;
          status: string;
          items: Array<{ productName: string; quantity: number }>;
        }>;
      }>('/api/admin/erp/purchase-orders'),
  });

  const { data: buyersData } = useQuery({
    queryKey: ['admin-erp-wholesale-buyers'],
    queryFn: () =>
      adminFetch<{
        buyers: Array<{
          _id: string;
          businessName: string;
          contactPerson: string;
          phone: string;
          gstin: string;
          city: string;
          creditLimit: number;
          outstandingBalance: number;
          totalPurchased: number;
        }>;
      }>('/api/admin/erp/wholesale-buyers'),
  });

  const adjustStockMut = useMutation({
    mutationFn: ({ id, adjustment }: { id: string; adjustment: number }) =>
      adminFetch(`/api/admin/erp/stock/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ adjustment }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-erp-inventory'] });
      qc.invalidateQueries({ queryKey: ['admin-products'] });
    },
  });

  const addSupMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/erp/suppliers', {
        method: 'POST',
        body: JSON.stringify(supForm),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-erp-suppliers'] });
      setSupForm({ name: '', phone: '', gstin: '', category: 'Silk Weavers' });
    },
  });

  const delSupMut = useMutation({
    mutationFn: (id: string) => adminFetch(`/api/admin/erp/suppliers/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-erp-suppliers'] }),
  });

  const addPoMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/erp/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({
          supplierId: poForm.supplierId || supData?.suppliers[0]?._id,
          items: [
            {
              productId: poForm.productId || invData?.products[0]?._id,
              quantity: Number(poForm.quantity),
              unitCost: Number(poForm.unitCost),
            },
          ],
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-erp-pos'] }),
  });

  const receivePoMut = useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/api/admin/erp/purchase-orders/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Received' }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-erp-pos'] });
      qc.invalidateQueries({ queryKey: ['admin-erp-inventory'] });
      qc.invalidateQueries({ queryKey: ['admin-products'] });
    },
  });

  const addBuyerMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/erp/wholesale-buyers', {
        method: 'POST',
        body: JSON.stringify(buyerForm),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-erp-wholesale-buyers'] });
      setBuyerForm({
        businessName: '',
        contactPerson: '',
        phone: '',
        gstin: '',
        city: '',
        creditLimit: 100000,
      });
    },
  });

  const payBuyerMut = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      adminFetch(`/api/admin/erp/wholesale-buyers/${id}/payment`, {
        method: 'POST',
        body: JSON.stringify({ amount }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-erp-wholesale-buyers'] });
      qc.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
  });

  const delBuyerMut = useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/api/admin/erp/wholesale-buyers/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-erp-wholesale-buyers'] }),
  });

  const s = invData?.summary;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif-editorial text-3xl">Enterprise Resource Planning (ERP)</h2>
        <p className="text-xs text-[#24201E]/65">
          Manage real-time inventory valuation, weaver suppliers, and stock-inward purchase orders.
        </p>
      </div>

      {/* ERP Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E8E4DE] bg-white p-4">
          <div className="text-xs uppercase text-[#24201E]/60 flex justify-between">
            <span>Total Units</span>
            <Boxes className="h-4 w-4 text-[#C5A46D]" />
          </div>
          <div className="mt-2 font-serif-editorial text-2xl">{s?.totalUnits ?? 0}</div>
        </div>
        <div className="rounded-2xl border border-[#E8E4DE] bg-white p-4">
          <div className="text-xs uppercase text-[#24201E]/60 flex justify-between">
            <span>Stock Valuation</span>
            <IndianRupee className="h-4 w-4 text-[#C5A46D]" />
          </div>
          <div className="mt-2 font-serif-editorial text-2xl">
            {formatINR(s?.totalValuation || 0)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E8E4DE] bg-white p-4">
          <div className="text-xs uppercase text-[#24201E]/60">Low Stock (&le;5)</div>
          <div className="mt-2 font-serif-editorial text-2xl text-amber-700">
            {s?.lowStockCount ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E8E4DE] bg-white p-4">
          <div className="text-xs uppercase text-[#24201E]/60">Suppliers</div>
          <div className="mt-2 font-serif-editorial text-2xl">{supData?.suppliers.length ?? 0}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E8E4DE] pb-3">
        {[
          { id: 'inventory', label: 'Inventory & Stock' },
          { id: 'wholesale', label: 'Wholesale B2B ERP' },
          { id: 'suppliers', label: 'Suppliers' },
          { id: 'pos', label: 'Purchase Orders (Inward)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`rounded-full px-4 py-1.5 text-xs uppercase tracking-[0.14em] ${
              subTab === t.id
                ? 'bg-[#671F32] text-white'
                : 'bg-white border border-[#E8E4DE] text-[#24201E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'inventory' && (
        <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-xs uppercase text-[#24201E]/60">
              <tr>
                <th className="p-4">SKU</th>
                <th className="p-4">Product</th>
                <th className="p-4">Price</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Valuation</th>
                <th className="p-4 text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DE]">
              {invData?.products.map((p) => (
                <tr key={p._id}>
                  <td className="p-4 text-xs font-mono">{p.sku}</td>
                  <td className="p-4 font-medium">{p.name}</td>
                  <td className="p-4">{formatINR(p.price)}</td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.stock <= 0
                          ? 'bg-red-50 text-red-700'
                          : p.stock <= 5
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="p-4 font-semibold">{formatINR(p.price * p.stock)}</td>
                  <td className="p-4 text-right space-x-1.5">
                    <button
                      onClick={() => adjustStockMut.mutate({ id: p._id, adjustment: -1 })}
                      className="rounded-lg border border-[#E8E4DE] px-2.5 py-1 text-xs hover:border-[#671F32]"
                    >
                      -1
                    </button>
                    <button
                      onClick={() => adjustStockMut.mutate({ id: p._id, adjustment: 1 })}
                      className="rounded-lg border border-[#E8E4DE] px-2.5 py-1 text-xs hover:border-[#671F32]"
                    >
                      +1
                    </button>
                    <button
                      onClick={() => adjustStockMut.mutate({ id: p._id, adjustment: 5 })}
                      className="rounded-lg bg-[#F1ECE3] px-2.5 py-1 text-xs text-[#671F32] font-semibold"
                    >
                      +5
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'wholesale' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addBuyerMut.mutate();
            }}
            className="rounded-2xl border border-[#E8E4DE] bg-white p-5 grid grid-cols-1 sm:grid-cols-6 gap-3"
          >
            <input
              required
              placeholder="Boutique / Business Name *"
              value={buyerForm.businessName}
              onChange={(e) => setBuyerForm({ ...buyerForm, businessName: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Contact Person *"
              value={buyerForm.contactPerson}
              onChange={(e) => setBuyerForm({ ...buyerForm, contactPerson: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="WhatsApp Phone *"
              value={buyerForm.phone}
              onChange={(e) => setBuyerForm({ ...buyerForm, phone: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              placeholder="GSTIN"
              value={buyerForm.gstin}
              onChange={(e) => setBuyerForm({ ...buyerForm, gstin: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm uppercase"
            />
            <input
              placeholder="City"
              value={buyerForm.city}
              onChange={(e) => setBuyerForm({ ...buyerForm, city: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-full bg-[#671F32] px-5 py-2 text-xs uppercase text-white"
            >
              Add B2B Buyer
            </button>
          </form>

          <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-xs uppercase text-[#24201E]/60">
                <tr>
                  <th className="p-4">Business / Contact</th>
                  <th className="p-4">GSTIN / City</th>
                  <th className="p-4">Total Purchased</th>
                  <th className="p-4">Outstanding Credit</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DE]">
                {!buyersData?.buyers?.length ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-xs text-[#24201E]/60">
                      No wholesale buyers added yet. Add a B2B buyer above and bill them from POS Billing → Wholesale mode.
                    </td>
                  </tr>
                ) : (
                  buyersData.buyers.map((b) => (
                    <tr key={b._id}>
                      <td className="p-4">
                        <div className="font-medium">{b.businessName}</div>
                        <div className="text-xs text-[#24201E]/60">
                          {b.contactPerson} • +{b.phone}
                        </div>
                      </td>
                      <td className="p-4 text-xs">
                        <div>{b.gstin || '—'}</div>
                        <div className="text-[#24201E]/55">{b.city}</div>
                      </td>
                      <td className="p-4 font-semibold">{formatINR(b.totalPurchased)}</td>
                      <td className="p-4">
                        <span
                          className={`font-semibold ${
                            b.outstandingBalance > 0 ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {formatINR(b.outstandingBalance)}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {b.outstandingBalance > 0 && (
                          <button
                            onClick={() => {
                              const val = window.prompt(
                                `Enter payment received from ${b.businessName} (Max ${b.outstandingBalance}):`,
                                String(b.outstandingBalance)
                              );
                              if (val && Number(val) > 0) {
                                payBuyerMut.mutate({ id: b._id, amount: Number(val) });
                              }
                            }}
                            className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-800 hover:bg-emerald-100"
                          >
                            Record Payment
                          </button>
                        )}
                        <button
                          onClick={() => delBuyerMut.mutate(b._id)}
                          className="text-red-600 hover:text-red-800 inline-flex align-middle"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'suppliers' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addSupMut.mutate();
            }}
            className="rounded-2xl border border-[#E8E4DE] bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
          >
            <input
              required
              placeholder="Supplier / Weaver Name *"
              value={supForm.name}
              onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Phone *"
              value={supForm.phone}
              onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              placeholder="GSTIN"
              value={supForm.gstin}
              onChange={(e) => setSupForm({ ...supForm, gstin: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              placeholder="Category"
              value={supForm.category}
              onChange={(e) => setSupForm({ ...supForm, category: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-full bg-[#671F32] px-5 py-2 text-xs uppercase text-white"
            >
              Add Supplier
            </button>
          </form>

          <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-xs uppercase text-[#24201E]/60">
                <tr>
                  <th className="p-4">Supplier</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">GSTIN</th>
                  <th className="p-4">Category</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DE]">
                {supData?.suppliers.map((sup) => (
                  <tr key={sup._id}>
                    <td className="p-4 font-medium">{sup.name}</td>
                    <td className="p-4 text-xs">{sup.phone}</td>
                    <td className="p-4 text-xs">{sup.gstin || '—'}</td>
                    <td className="p-4 text-xs">{sup.category}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => delSupMut.mutate(sup._id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'pos' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addPoMut.mutate();
            }}
            className="rounded-2xl border border-[#E8E4DE] bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
          >
            <select
              value={poForm.supplierId || supData?.suppliers[0]?._id || ''}
              onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm bg-white"
            >
              {supData?.suppliers.map((sup) => (
                <option key={sup._id} value={sup._id}>
                  {sup.name}
                </option>
              ))}
            </select>
            <select
              value={poForm.productId || invData?.products[0]?._id || ''}
              onChange={(e) => setPoForm({ ...poForm, productId: e.target.value })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm bg-white"
            >
              {invData?.products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              placeholder="Qty"
              value={poForm.quantity}
              onChange={(e) => setPoForm({ ...poForm, quantity: Number(e.target.value) })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              placeholder="Unit Cost (₹)"
              value={poForm.unitCost}
              onChange={(e) => setPoForm({ ...poForm, unitCost: Number(e.target.value) })}
              className="rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={!supData?.suppliers.length}
              className="rounded-full bg-[#671F32] px-5 py-2 text-xs uppercase text-white disabled:opacity-50"
            >
              Create PO
            </button>
          </form>

          <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-xs uppercase text-[#24201E]/60">
                <tr>
                  <th className="p-4">PO #</th>
                  <th className="p-4">Supplier</th>
                  <th className="p-4">Items</th>
                  <th className="p-4">Total Cost</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DE]">
                {poData?.purchaseOrders.map((po) => (
                  <tr key={po._id}>
                    <td className="p-4 font-semibold text-[#671F32]">{po.poNumber}</td>
                    <td className="p-4">{po.supplier?.name}</td>
                    <td className="p-4 text-xs">
                      {po.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ')}
                    </td>
                    <td className="p-4 font-semibold">{formatINR(po.totalCost)}</td>
                    <td className="p-4 text-xs">{po.status}</td>
                    <td className="p-4 text-right">
                      {po.status === 'Ordered' ? (
                        <button
                          onClick={() => receivePoMut.mutate(po._id)}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1 text-xs text-white"
                        >
                          <Truck className="h-3 w-3" /> Mark Received (+Stock)
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Stocked
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
