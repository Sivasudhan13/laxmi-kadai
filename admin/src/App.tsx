import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
  LogOut,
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
