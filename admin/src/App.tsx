import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Receipt,
  Users,
  Boxes,
  FileBarChart2,
  FolderTree,
  ShoppingBag,
  Package,
  MessageSquare,
  Palette,
  Settings,
  Trash2,
  LogOut,
  Bell,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { adminFetch } from './lib/api';
import { AdminLoginPage } from './pages/AdminLoginPage';
import {
  OverviewView,
  CategoriesView,
  ProductsView,
  OrdersView,
  ReviewsView,
  SettingsView,
  DeleteDataView,
} from './pages/DashboardViews';
import { BillingView } from './pages/BillingView';
import { CrmView, ErpView } from './pages/CrmErpViews';
import { ReportsView } from './pages/ReportsView';
import { StorefrontUiView } from './pages/StorefrontUiView';

const queryClient = new QueryClient();

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AdminAlertItem {
  _id: string;
  type: 'order_confirmed' | 'low_stock';
  title: string;
  message: string;
  orderNumber?: string;
  productName?: string;
  size?: string;
  remainingStock?: number | null;
  isRead: boolean;
  createdAt: string;
}

function AdminAlertBar({
  onNavigate,
}: {
  onNavigate: (tab: 'orders' | 'products') => void;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-alerts'],
    queryFn: () =>
      adminFetch<{ alerts: AdminAlertItem[]; unreadCount: number }>('/api/admin/alerts'),
    refetchInterval: 10000,
  });

  const markReadMut = useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/api/admin/alerts/${id}/read`, { method: 'PUT' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-alerts'] }),
  });

  const markAllMut = useMutation({
    mutationFn: () => adminFetch('/api/admin/alerts/read-all', { method: 'PUT' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-alerts'] }),
  });

  const alerts = data?.alerts || [];
  const unreadCount = data?.unreadCount || 0;
  const latestUnread = alerts.find((a) => !a.isRead);

  return (
    <div className="mb-6 flex flex-col gap-3">
      <div className="flex items-center justify-between rounded-2xl border border-[#E8E4DE] bg-white px-5 py-3 shadow-2xs">
        <div className="flex items-center gap-2.5 text-xs text-[#24201E]/75">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>LAXMI Silks &amp; Readymades — Tirupur Admin</span>
        </div>

        <div className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            className="relative inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] bg-[#FAF8F3] px-4 py-1.5 text-xs font-medium text-[#24201E] hover:border-[#671F32]"
          >
            <Bell className="h-4 w-4 text-[#671F32]" />
            <span>Alerts</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#671F32] px-2 py-0.5 text-[10px] font-semibold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-96 max-w-[90vw] rounded-2xl border border-[#E8E4DE] bg-white shadow-xl z-50 overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#E8E4DE] bg-[#FAF8F3] px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#671F32]">
                  Alerts ({unreadCount} unread)
                </span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={() => markAllMut.mutate()}
                      className="text-[11px] text-[#671F32] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                  <button onClick={() => setOpen(false)} className="text-[#24201E]/50 hover:text-[#24201E]">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-[#E8E4DE]">
                {alerts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#24201E]/55">
                    No alerts yet. Order confirmations and low-stock warnings appear here.
                  </div>
                ) : (
                  alerts.map((a) => (
                    <div
                      key={a._id}
                      onClick={() => {
                        if (!a.isRead) markReadMut.mutate(a._id);
                        onNavigate(a.type === 'order_confirmed' ? 'orders' : 'products');
                        setOpen(false);
                      }}
                      className={`p-3.5 cursor-pointer transition-colors hover:bg-[#FAF8F3] ${
                        !a.isRead ? 'bg-amber-50/60' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {a.type === 'order_confirmed' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#24201E] truncate">
                              {a.title}
                            </p>
                            {!a.isRead && (
                              <span className="h-2 w-2 rounded-full bg-[#671F32] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#24201E]/70 mt-0.5">{a.message}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {latestUnread && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
            latestUnread.type === 'order_confirmed'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {latestUnread.type === 'order_confirmed' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
            )}
            <span className="font-semibold shrink-0">{latestUnread.title}:</span>
            <span className="truncate">{latestUnread.message}</span>
          </div>
          <button
            onClick={() => markReadMut.mutate(latestUnread._id)}
            className="shrink-0 rounded-full border border-current/25 px-3 py-0.5 text-[11px] font-medium hover:bg-black/5"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}

function AdminShell() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<
    | 'overview'
    | 'billing'
    | 'crm'
    | 'erp'
    | 'reports'
    | 'categories'
    | 'products'
    | 'orders'
    | 'reviews'
    | 'storefront'
    | 'settings'
    | 'delete-data'
  >('overview');

  useEffect(() => {
    const token = localStorage.getItem('laxmi_admin_token');
    if (!token) {
      setChecking(false);
      return;
    }
    adminFetch<{ user: AdminUser }>('/api/auth/me')
      .then((res) => {
        if (res.user.role === 'admin') setUser(res.user);
      })
      .catch(() => localStorage.removeItem('laxmi_admin_token'))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F3] font-serif-editorial text-2xl text-[#671F32]">
        LAXMI Atelier
      </div>
    );
  }

  if (!user) {
    return <AdminLoginPage onLogin={setUser} />;
  }

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'billing', label: 'POS Billing', icon: Receipt },
    { id: 'crm', label: 'CRM', icon: Users },
    { id: 'erp', label: 'ERP & Stock', icon: Boxes },
    { id: 'reports', label: 'Reports', icon: FileBarChart2 },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'products', label: 'Products', icon: ShoppingBag },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'storefront', label: 'Storefront UI', icon: Palette },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'delete-data', label: 'Delete Data', icon: Trash2 },
  ] as const;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FAF8F3]">
      <aside className="w-full md:w-64 bg-[#3F1525] text-[#FAF8F3] p-6 flex flex-col justify-between shrink-0">
        <div>
          <div className="pb-6 border-b border-[#C5A46D]/25">
            <div className="font-serif-editorial text-2xl tracking-[0.22em] text-[#C5A46D]">
              LAXMI
            </div>
            <div className="text-[10px] uppercase tracking-[0.28em] text-[#FAF8F3]/65">
              Admin Console
            </div>
          </div>

          <nav className="mt-6 flex md:flex-col gap-1.5 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-xs uppercase tracking-[0.16em] whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-[#671F32] text-[#C5A46D] font-semibold'
                    : 'text-[#FAF8F3]/80 hover:bg-white/10'
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <button
          onClick={() => {
            localStorage.removeItem('laxmi_admin_token');
            setUser(null);
          }}
          className="mt-6 flex items-center gap-2 rounded-xl border border-[#C5A46D]/30 px-4 py-2.5 text-xs uppercase tracking-[0.16em] text-[#C5A46D] hover:bg-white/10"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </aside>

      <main className="flex-1 p-6 sm:p-10 overflow-y-auto">
        <AdminAlertBar onNavigate={(t) => setTab(t)} />
        {tab === 'overview' && <OverviewView />}
        {tab === 'billing' && <BillingView />}
        {tab === 'crm' && <CrmView />}
        {tab === 'erp' && <ErpView />}
        {tab === 'reports' && <ReportsView />}
        {tab === 'categories' && <CategoriesView />}
        {tab === 'products' && <ProductsView />}
        {tab === 'orders' && <OrdersView />}
        {tab === 'reviews' && <ReviewsView />}
        {tab === 'storefront' && <StorefrontUiView />}
        {tab === 'settings' && <SettingsView />}
        {tab === 'delete-data' && <DeleteDataView />}
      </main>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AdminShell />
    </QueryClientProvider>
  );
}

export default App;
