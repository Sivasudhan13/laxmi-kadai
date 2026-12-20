import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { useStore } from '../store/useStore';
import type { User } from '../types';
import { SEO } from '../components/SEO';

export function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuth(res.token, res.user);
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-[#FAF8F3] px-4 py-16">
      <SEO title="Sign In" />
      <div className="w-full max-w-md rounded-3xl border border-[#E8E4DE] bg-white p-8 sm:p-10 shadow-xs">
        <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
          LAXMI Patron Circle
        </span>
        <h1 className="mt-2 font-serif-editorial text-4xl text-[#24201E]">Welcome Back</h1>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm focus:border-[#671F32] focus:outline-none"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm focus:border-[#671F32] focus:outline-none"
          />
          <div className="text-right">
            <Link to="/forgot-password" className="text-xs text-[#671F32] hover:underline">
              Forgot password?
            </Link>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#671F32] py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-white hover:bg-[#3F1525] disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#24201E]/70">
          New to LAXMI?{' '}
          <Link to="/register" className="text-[#671F32] font-semibold hover:underline">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { setAuth } = useStore();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setAuth(res.token, res.user);
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-[#FAF8F3] px-4 py-16">
      <SEO title="Create Account" />
      <div className="w-full max-w-md rounded-3xl border border-[#E8E4DE] bg-white p-8 sm:p-10 shadow-xs">
        <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
          Join LAXMI
        </span>
        <h1 className="mt-2 font-serif-editorial text-4xl text-[#24201E]">Create Account</h1>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
          />
          <input
            type="tel"
            placeholder="Mobile Number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 characters)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#671F32] py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-white hover:bg-[#3F1525]"
          >
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#24201E]/70">
          Already have an account?{' '}
          <Link to="/login" className="text-[#671F32] font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch<{ message: string; devResetToken?: string }>(
        '/api/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email }) }
      );
      setMessage(res.message);
      if (res.devResetToken) setResetToken(res.devResetToken);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-[#FAF8F3] px-4 py-16">
      <SEO title="Reset Password" />
      <div className="w-full max-w-md rounded-3xl border border-[#E8E4DE] bg-white p-8 shadow-xs">
        <h1 className="font-serif-editorial text-3xl text-[#24201E]">Reset Password</h1>
        {message && <p className="mt-3 text-xs text-[#671F32]">{message}</p>}
        {error && <p className="mt-3 text-xs text-red-700">{error}</p>}

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="mt-6 space-y-4">
            <input
              type="email"
              required
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
            />
            <button className="w-full rounded-full bg-[#671F32] py-3 text-xs uppercase tracking-[0.18em] text-white">
              Send Reset Instructions
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <input
              type="text"
              required
              placeholder="Reset Token"
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
            />
            <button className="w-full rounded-full bg-[#671F32] py-3 text-xs uppercase tracking-[0.18em] text-white">
              Update Password
            </button>
            <div className="text-center">
              <Link to="/login" className="text-xs text-[#671F32] underline">
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
