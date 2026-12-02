'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';
import { useAdminDispatch, setAdminAuth } from '@/store/admin/store';

export function AdminLogin() {
  const dispatch = useAdminDispatch();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.post('/auth/admin/login', form);
      const { token, role, name, userId } = res.data.data;
      if (role !== 'admin') {
        setError('Access denied. Admin accounts only.');
        return;
      }
      adminApi.defaults.headers.common.Authorization = `Bearer ${token}`;
      localStorage.setItem('royace_admin_last_login_at', new Date().toISOString());
      dispatch(setAdminAuth({ token, admin: { _id: userId, name, email: form.email, role } }));
    } catch (err: any) {
      setError(err.response?.data?.message || (err.response ? 'Sign-in failed. Please try again.' : 'Cannot reach the admin API. Check that the backend is running.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <Image
              src="/royace-logo.png"
              alt="Royace Lighting"
              fill
              sizes="64px"
              className="object-contain p-2"
              priority
            />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Admin Access</h2>
          <p className="text-gray-500 text-sm mt-1">Royace Lighting Admin Panel</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input
              type="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm text-gray-900 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
              placeholder="admin@royace.in"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'} required value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 pr-11 text-sm text-gray-900 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
                placeholder="********"
              />
              <button type="button" onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full btn-admin flex items-center justify-center gap-2 py-3 text-base disabled:opacity-60">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
