import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  User as UserIcon,
  MapPin,
  Package,
  Heart,
  Lock,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';
import type { Order, Product, User } from '../types';
import { ProductCard } from '../components/ProductCard';
import { SEO } from '../components/SEO';

const FORWARD_TIMELINE = [
  'Order Placed',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export function OrderTimeline({ status }: { status: string }) {
  if (status === 'Cancelled' || status === 'Returned') {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800 font-medium">
        Order Status: {status}
      </div>
    );
  }

  const currentIndex = Math.max(0, FORWARD_TIMELINE.indexOf(status));

  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
        {FORWARD_TIMELINE.map((stepLabel, idx) => {
          const completed = idx <= currentIndex;
          return (
            <div key={stepLabel} className="flex flex-1 flex-col items-center min-w-[82px]">
              <motion.div
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={{ delay: idx * 0.05 }}
                className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold ${
                  completed
                    ? 'border-[#671F32] bg-[#671F32] text-white'
                    : 'border-[#E8E4DE] bg-white text-[#24201E]/40'
                }`}
              >
                {completed ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
              </motion.div>
              <span
                className={`mt-1.5 text-center text-[10px] leading-tight ${
                  completed ? 'text-[#671F32] font-semibold' : 'text-[#24201E]/50'
                }`}
              >
                {stepLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AccountPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'profile' | 'orders' | 'addresses' | 'wishlist' | 'security') || 'profile';
  const [tab, setTab] = useState(initialTab);
  const { user, token, setUser, logout } = useStore();
  const queryClient = useQueryClient();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [profileMsg, setProfileMsg] = useState('');

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
  });

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');

  const { data: ordersData } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => apiFetch<{ orders: Order[] }>('/api/orders/my', { token }),
    enabled: Boolean(token),
  });

  const { data: wishlistData } = useQuery({
    queryKey: ['my-wishlist'],
    queryFn: () => apiFetch<{ wishlist: Product[] }>('/api/wishlist', { token }),
    enabled: Boolean(token),
  });

  const profileMut = useMutation({
    mutationFn: () =>
      apiFetch<{ user: User }>('/api/auth/profile', {
        method: 'PUT',
        token,
        body: JSON.stringify(profileForm),
      }),
    onSuccess: (res) => {
      setUser(res.user);
      setProfileMsg('Profile updated.');
    },
  });

  const addAddrMut = useMutation({
    mutationFn: () =>
      apiFetch<{ addresses: User['addresses'] }>('/api/auth/addresses', {
        method: 'POST',
        token,
        body: JSON.stringify(addrForm),
      }),
    onSuccess: (res) => {
      if (user) setUser({ ...user, addresses: res.addresses });
      setAddrForm({
        label: 'Home',
        fullName: user?.name || '',
        phone: user?.phone || '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
      });
    },
  });

  const delAddrMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ addresses: User['addresses'] }>(`/api/auth/addresses/${id}`, {
        method: 'DELETE',
        token,
      }),
    onSuccess: (res) => {
      if (user) setUser({ ...user, addresses: res.addresses });
    },
  });

  const pwMut = useMutation({
    mutationFn: () =>
      apiFetch<{ message: string }>('/api/auth/password', {
        method: 'PUT',
        token,
        body: JSON.stringify(pwForm),
      }),
    onSuccess: (res) => {
      setPwMsg(res.message);
      setPwForm({ currentPassword: '', newPassword: '' });
    },
    onError: (err) => setPwMsg(err instanceof Error ? err.message : 'Unable to update password'),
  });

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  const switchTab = (next: typeof tab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const orders = ordersData?.orders || [];
  const wishlist = wishlistData?.wishlist || [];

  return (
    <div className="min-h-screen bg-[#FAF8F3] py-12 sm:py-16">
      <SEO title="My Account" />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E8E4DE] pb-6 mb-8">
          <div>
            <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
              Patron Account
            </span>
            <h1 className="mt-1 font-serif-editorial text-4xl text-[#24201E]">
              Namaste, {user.name}
            </h1>
          </div>
          <button
            onClick={() => {
              queryClient.clear();
              logout();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] bg-white px-5 py-2 text-xs uppercase tracking-[0.16em] text-[#24201E] hover:border-[#671F32] hover:text-[#671F32] w-fit"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-3 flex lg:flex-col gap-2 overflow-x-auto pb-2">
            {[
              { id: 'profile', label: 'Profile', icon: UserIcon },
              { id: 'orders', label: 'My Orders', icon: Package },
              { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
              { id: 'wishlist', label: 'Wishlist', icon: Heart },
              { id: 'security', label: 'Password', icon: Lock },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => switchTab(item.id as typeof tab)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-xs uppercase tracking-[0.16em] whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-[#671F32] text-white'
                    : 'bg-white border border-[#E8E4DE] text-[#24201E] hover:border-[#C5A46D]'
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            ))}
          </aside>

          <div className="lg:col-span-9 rounded-3xl border border-[#E8E4DE] bg-white p-6 sm:p-8 shadow-xs">
            {tab === 'profile' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  profileMut.mutate();
                }}
                className="max-w-md space-y-4"
              >
                <h2 className="font-serif-editorial text-2xl">Personal Information</h2>
                <input
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                />
                <input
                  value={user.email}
                  disabled
                  className="w-full rounded-xl border border-[#E8E4DE] bg-[#FAF8F3] px-4 py-3 text-sm text-[#24201E]/60"
                />
                <input
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="Phone Number"
                  className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#671F32] px-7 py-3 text-xs uppercase tracking-[0.18em] text-white"
                >
                  Save Changes
                </button>
                {profileMsg && <p className="text-xs text-[#671F32]">{profileMsg}</p>}
              </form>
            )}

            {tab === 'orders' && (
              <div className="space-y-6">
                <h2 className="font-serif-editorial text-2xl">Order History &amp; Tracking</h2>
                {orders.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm text-[#24201E]/65">You have not placed any orders yet.</p>
                    <Link
                      to="/shop"
                      className="mt-4 inline-block rounded-full bg-[#671F32] px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-white"
                    >
                      Start Shopping
                    </Link>
                  </div>
                ) : (
                  orders.map((order) => (
                    <div
                      key={order._id}
                      className="rounded-2xl border border-[#E8E4DE] bg-[#FAF8F3]/60 p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E4DE] pb-3">
                        <div>
                          <span className="font-semibold text-sm text-[#671F32]">
                            {order.orderNumber}
                          </span>
                          <span className="ml-3 text-xs text-[#24201E]/60">
                            {new Date(order.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                        <div className="text-sm font-semibold">{formatINR(order.totalAmount)}</div>
                      </div>

                      <OrderTimeline status={order.orderStatus} />

                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs">
                            <span>
                              {item.name} × {item.quantity}{' '}
                              {item.selectedSize ? `(${item.selectedSize})` : ''}
                            </span>
                            <span>{formatINR(item.price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'addresses' && (
              <div className="space-y-6">
                <h2 className="font-serif-editorial text-2xl">Saved Addresses</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {user.addresses?.map((addr) => (
                    <div
                      key={addr._id}
                      className="rounded-2xl border border-[#E8E4DE] p-4 flex justify-between items-start"
                    >
                      <div className="text-sm space-y-1">
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#671F32] font-semibold">
                          {addr.label}
                        </span>
                        <p className="font-semibold">{addr.fullName}</p>
                        <p className="text-xs text-[#24201E]/75">
                          {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                        <p className="text-xs text-[#24201E]/65">{addr.phone}</p>
                      </div>
                      <button
                        onClick={() => addr._id && delAddrMut.mutate(addr._id)}
                        className="text-[#24201E]/40 hover:text-red-700 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addAddrMut.mutate();
                  }}
                  className="pt-4 border-t border-[#E8E4DE] space-y-3"
                >
                  <h3 className="text-xs uppercase tracking-[0.18em] text-[#671F32] font-semibold flex items-center gap-1.5">
                    <Plus className="h-3.5 w-3.5" /> Add New Address
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      placeholder="Label (Home / Work)"
                      value={addrForm.label}
                      onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                      className="rounded-xl border border-[#E8E4DE] px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Full Name"
                      value={addrForm.fullName}
                      onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                      className="rounded-xl border border-[#E8E4DE] px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Phone"
                      value={addrForm.phone}
                      onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                      className="rounded-xl border border-[#E8E4DE] px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="PIN Code"
                      value={addrForm.pincode}
                      onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                      className="rounded-xl border border-[#E8E4DE] px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Address Line 1"
                      value={addrForm.line1}
                      onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                      className="sm:col-span-2 rounded-xl border border-[#E8E4DE] px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="City"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      className="rounded-xl border border-[#E8E4DE] px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="State"
                      value={addrForm.state}
                      onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                      className="rounded-xl border border-[#E8E4DE] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full bg-[#671F32] px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-white"
                  >
                    Save Address
                  </button>
                </form>
              </div>
            )}

            {tab === 'wishlist' && (
              <div>
                <h2 className="font-serif-editorial text-2xl mb-6">Your Saved Wishlist</h2>
                {wishlist.length === 0 ? (
                  <p className="text-sm text-[#24201E]/65">
                    Your wishlist is empty. Tap the heart icon on any creation to save it here.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {wishlist.map((p, idx) => (
                      <ProductCard key={p._id} product={p} index={idx} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'security' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  pwMut.mutate();
                }}
                className="max-w-md space-y-4"
              >
                <h2 className="font-serif-editorial text-2xl">Update Password</h2>
                <input
                  type="password"
                  required
                  placeholder="Current Password"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="New Password (min 6 characters)"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#671F32] px-7 py-3 text-xs uppercase tracking-[0.18em] text-white"
                >
                  Update Password
                </button>
                {pwMsg && <p className="text-xs text-[#671F32]">{pwMsg}</p>}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
