import { X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { User } from '../types';

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, setAuth, lang, meta } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    phone: '+237 ',
    city: 'Douala',
    account_type: 'particulier' as 'particulier' | 'concessionnaire',
    company_name: '',
  });

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await apiRequest<{ user: User; token: string }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
        setAuth(res.user, res.token);
      } else {
        const res = await apiRequest<{ user: User; token: string }>('/auth/register', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setAuth(res.user, res.token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          className="absolute right-4 top-4 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-xl font-extrabold text-[#191919]">
          {mode === 'login'
            ? lang === 'fr' ? 'Connexion à MboaAuto.cm' : 'Sign in to MboaAuto.cm'
            : lang === 'fr' ? 'Créer un compte gratuit' : 'Create a free account'}
        </h2>

        <div className="mt-4 flex rounded-lg bg-gray-100 p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 rounded-md py-1.5 ${mode === 'login' ? 'bg-white text-[#191919] shadow-xs' : 'text-[#5C626B]'}`}
          >
            {lang === 'fr' ? 'Connexion' : 'Sign in'}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`flex-1 rounded-md py-1.5 ${mode === 'register' ? 'bg-white text-[#191919] shadow-xs' : 'text-[#5C626B]'}`}
          >
            {lang === 'fr' ? 'Inscription' : 'Register'}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-md bg-red-50 p-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'register' && (
            <>
              <input
                type="text"
                required
                placeholder={lang === 'fr' ? 'Nom complet' : 'Full name'}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#FA3C00] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="+237 6XX XX XX XX"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#FA3C00] focus:outline-none"
                />
                <select
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#FA3C00] focus:outline-none"
                >
                  {(meta?.cities ?? [{ name: 'Douala' }, { name: 'Yaoundé' }]).map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <select
                value={form.account_type}
                onChange={(e) => setForm({ ...form, account_type: e.target.value as 'particulier' | 'concessionnaire' })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#FA3C00] focus:outline-none"
              >
                <option value="particulier">{lang === 'fr' ? 'Compte Particulier' : 'Private Seller'}</option>
                <option value="concessionnaire">{lang === 'fr' ? 'Concessionnaire / Garage Pro' : 'Car Dealer'}</option>
              </select>
              {form.account_type === 'concessionnaire' && (
                <input
                  type="text"
                  placeholder={lang === 'fr' ? 'Nom de la société / garage' : 'Company name'}
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#FA3C00] focus:outline-none"
                />
              )}
            </>
          )}

          <input
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#FA3C00] focus:outline-none"
          />

          <input
            type="password"
            required
            placeholder={lang === 'fr' ? 'Mot de passe' : 'Password'}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#FA3C00] focus:outline-none"
          />

          {mode === 'register' && (
            <input
              type="password"
              required
              placeholder={lang === 'fr' ? 'Confirmer le mot de passe' : 'Confirm password'}
              value={form.password_confirmation}
              onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#FA3C00] focus:outline-none"
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#FA3C00] py-2.5 text-sm font-bold text-white transition hover:bg-[#D93400] disabled:opacity-60"
          >
            {loading
              ? '...'
              : mode === 'login'
                ? lang === 'fr' ? 'Se connecter' : 'Sign in'
                : lang === 'fr' ? 'Créer mon compte' : 'Create account'}
          </button>

          {mode === 'login' && (
            <p className="text-center text-xs text-[#5C626B]">
              Compte démo : <span className="font-mono">bonapriso.motors@mboaauto.cm</span> /{' '}
              <span className="font-mono">password123</span>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
