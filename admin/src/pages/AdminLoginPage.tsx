import { useState } from 'react';
import { Lock } from 'lucide-react';
import { adminFetch } from '../lib/api';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function AdminLoginPage({ onLogin }: { onLogin: (user: AdminUser) => void }) {
  const [email, setEmail] = useState('admin@laxmisilks.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminFetch<{ token: string; user: AdminUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.user.role !== 'admin') {
        throw new Error('This account does not have administrator privileges.');
      }
      localStorage.setItem('laxmi_admin_token', res.token);
      onLogin(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#3F1525] px-4">
      <div className="w-full max-w-md rounded-3xl bg-[#FAF8F3] p-8 sm:p-10 shadow-2xl border border-[#C5A46D]/40">
        <div className="text-center mb-6">
          <div className="font-serif-editorial text-4xl tracking-[0.24em] text-[#671F32] font-semibold">
            LAXMI
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#24201E]/60 mt-1">
            Atelier Admin Console
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-[0.16em] text-[#24201E]/65 mb-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#E8E4DE] bg-white px-4 py-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-[0.16em] text-[#24201E]/65 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#E8E4DE] bg-white px-4 py-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-[#671F32] py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-white hover:bg-[#3F1525] disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{loading ? 'Authenticating...' : 'Enter Console'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
