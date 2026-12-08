import { Check, Eye, EyeOff } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { User } from '../types';

type Tab = 'login' | 'register';

export function LoginPage() {
  const { lang, setAuth } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/';
  const redirectTo = rawRedirect.startsWith('/') ? rawRedirect : '/';

  const [tab, setTab] = useState<Tab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  /* ——— Password strength checks (register only) ——— */
  const pwdChecks = useMemo(() => {
    const hasMinLength = password.length >= 8;
    const hasLetters = /[a-zA-Z]/.test(password);
    const hasSpecialAndDigit = /[^a-zA-Z0-9]/.test(password) && /\d/.test(password);
    return { hasMinLength, hasLetters, hasSpecialAndDigit };
  }, [password]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuth(res.user, res.token);
      navigate(redirectTo);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!pwdChecks.hasMinLength || !pwdChecks.hasLetters || !pwdChecks.hasSpecialAndDigit) {
      setError(
        lang === 'fr'
          ? 'Le mot de passe ne respecte pas les critères requis.'
          : 'Password does not meet the required criteria.',
      );
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ user: User; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          password_confirmation: password,
        }),
      });
      setAuth(res.user, res.token);
      navigate(redirectTo);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const benefits = [
    lang === 'fr' ? 'Annonces sauvegardées disponibles partout' : 'Saved ads available everywhere',
    lang === 'fr' ? 'Enregistrer les recherches' : 'Save your searches',
    lang === 'fr' ? 'Toujours recevoir les dernières offres' : 'Always receive the latest offers',
  ];

  const inputClass =
    'w-full rounded-lg border border-[#3B3E47] bg-[#1C1D22] px-4 py-3 text-sm text-gray-100 placeholder:text-gray-500 focus:border-[#7C5DFA] focus:outline-none focus:ring-1 focus:ring-[#7C5DFA] transition';

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#121316] px-4 py-10 sm:py-16">
      <div className="mx-auto flex max-w-[960px] flex-col gap-10 lg:flex-row lg:gap-16">
        {/* ——— Left: Form Card ——— */}
        <div className="w-full rounded-2xl border border-[#2B2D35] bg-[#1C1D22] lg:max-w-[520px]">
          {/* Tabs — mobile.de style */}
          <div className="flex">
            <button
              type="button"
              onClick={() => { setTab('login'); setError(''); setPassword(''); }}
              className={`flex-1 py-4 text-center text-sm font-bold transition ${
                tab === 'login'
                  ? 'border-b-2 border-[#7C5DFA] text-[#FA3C00]'
                  : 'border-b border-[#2B2D35] text-gray-400 hover:text-white'
              }`}
            >
              {lang === 'fr' ? 'Connexion' : 'Login'}
            </button>
            <button
              type="button"
              onClick={() => { setTab('register'); setError(''); setPassword(''); }}
              className={`flex-1 py-4 text-center text-sm font-bold transition ${
                tab === 'register'
                  ? 'border-b-2 border-[#7C5DFA] text-[#FA3C00]'
                  : 'border-b border-[#2B2D35] text-gray-400 hover:text-white'
              }`}
            >
              {lang === 'fr' ? "S'inscrire" : 'Register'}
            </button>
          </div>

          <div className="p-6 sm:p-8">
            {/* Greeting */}
            <h1 className="mb-6 text-xl font-extrabold text-white sm:text-2xl">
              {tab === 'login'
                ? lang === 'fr'
                  ? 'Bonjour ! Bon retour !'
                  : 'Hello! Welcome back!'
                : lang === 'fr'
                  ? 'Créez votre compte MboaAuto.cm !'
                  : 'Create your MboaAuto.cm account!'}
            </h1>

            {/* Social buttons */}
            <div className="flex flex-col gap-3">
              <button
                type="button"
                className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#3B3E47] bg-[#1C1D22] px-4 py-3 text-sm font-medium text-white transition hover:border-[#555] hover:bg-[#25262D]"
              >
                {/* Google "G" icon */}
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                <span>
                  {tab === 'login'
                    ? lang === 'fr' ? 'Se connecter avec Google' : 'Sign in with Google'
                    : lang === 'fr' ? "S'inscrire avec Google" : 'Sign up with Google'}
                </span>
              </button>

              <button
                type="button"
                className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#3B3E47] bg-[#1C1D22] px-4 py-3 text-sm font-medium text-white transition hover:border-[#555] hover:bg-[#25262D]"
              >
                {/* Apple icon */}
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                </svg>
                <span>
                  {tab === 'login'
                    ? lang === 'fr' ? 'Se connecter avec Apple' : 'Sign in with Apple'
                    : lang === 'fr' ? "S'inscrire avec Apple" : 'Sign up with Apple'}
                </span>
              </button>
            </div>

            {/* Divider */}
            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#2B2D35]" />
              <span className="text-xs text-gray-500">or</span>
              <div className="h-px flex-1 bg-[#2B2D35]" />
            </div>

            {/* Error */}
            {error && (
              <div className="mb-4 rounded-lg bg-red-900/40 px-4 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            {/* ——— LOGIN FORM ——— */}
            {tab === 'login' && (
              <form onSubmit={handleLogin} className="flex flex-col gap-5">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-200">
                    {lang === 'fr' ? 'Adresse e-mail' : 'Email address'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-200">
                    {lang === 'fr' ? 'Mot de passe' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                      tabIndex={-1}
                    >
                      {showPwd ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <Link
                  to="/mot-de-passe-oublie"
                  className="self-start text-sm font-medium text-gray-200 underline hover:text-white"
                >
                  {lang === 'fr' ? 'Mot de passe oublié ?' : 'Forgot password?'}
                </Link>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 w-full rounded-lg bg-[#FA3C00] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#D93400] disabled:opacity-60"
                >
                  {loading
                    ? '...'
                    : lang === 'fr'
                      ? 'Connexion'
                      : 'Login'}
                </button>
              </form>
            )}

            {/* ——— REGISTER FORM ——— */}
            {tab === 'register' && (
              <form onSubmit={handleRegister} className="flex flex-col gap-5">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-200">
                    {lang === 'fr' ? 'Adresse e-mail' : 'Email address'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-200">
                    {lang === 'fr' ? 'Mot de passe' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                      tabIndex={-1}
                    >
                      {showPwd ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>

                  {/* Password strength indicators — mobile.de style */}
                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                    <span className="flex items-center gap-2 text-xs text-gray-400">
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full border ${
                          pwdChecks.hasMinLength
                            ? 'border-emerald-500 bg-emerald-500'
                            : 'border-gray-500'
                        }`}
                      />
                      {lang === 'fr' ? 'Au moins 8 caractères' : 'At least 8 characters'}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-gray-400">
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full border ${
                          pwdChecks.hasLetters
                            ? 'border-emerald-500 bg-emerald-500'
                            : 'border-gray-500'
                        }`}
                      />
                      {lang === 'fr' ? 'Lettres' : 'Letters'}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-gray-400">
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full border ${
                          pwdChecks.hasSpecialAndDigit
                            ? 'border-emerald-500 bg-emerald-500'
                            : 'border-gray-500'
                        }`}
                      />
                      {lang === 'fr' ? 'Caractère spécial et chiffre' : 'Special character & digit'}
                    </span>
                  </div>
                </div>

                {/* Legal text — mobile.de style */}
                <p className="text-xs leading-relaxed text-gray-400">
                  {lang === 'fr' ? (
                    <>
                      Les{' '}
                      <a href="/conditions" className="font-medium text-[#FA3C00] underline hover:text-[#D93400]">
                        Conditions générales d'adhésion et d'utilisation
                      </a>{' '}
                      de MboaAuto.cm s'appliquent. Les informations relatives au traitement de
                      l'ensemble des données sont décrites dans la{' '}
                      <a href="/confidentialite" className="font-medium text-[#FA3C00] underline hover:text-[#D93400]">
                        Protection des données
                      </a>{' '}
                      de MboaAuto.cm.
                    </>
                  ) : (
                    <>
                      The{' '}
                      <a href="/terms" className="font-medium text-[#FA3C00] underline hover:text-[#D93400]">
                        General Terms and Conditions
                      </a>{' '}
                      of MboaAuto.cm apply. Information on data processing is described in the{' '}
                      <a href="/privacy" className="font-medium text-[#FA3C00] underline hover:text-[#D93400]">
                        Privacy Policy
                      </a>{' '}
                      of MboaAuto.cm.
                    </>
                  )}
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 w-full rounded-lg bg-[#FA3C00] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#D93400] disabled:opacity-60"
                >
                  {loading
                    ? '...'
                    : lang === 'fr'
                      ? "S'enregistrer"
                      : 'Register'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* ——— Right: Promotional Side ——— */}
        <div className="flex flex-col justify-center lg:flex-1">
          <h2 className="text-2xl font-extrabold leading-snug text-white sm:text-3xl">
            {lang === 'fr'
              ? <>Le site spécialisé petites<br />annonces auto moto</>
              : <>The specialist site for<br />car & bike classifieds</>}
          </h2>

          <ul className="mt-8 flex flex-col gap-5">
            {benefits.map((b) => (
              <li key={b} className="flex items-center gap-3">
                <Check className="h-5 w-5 shrink-0 text-emerald-400" />
                <span className="text-base font-medium text-gray-200">{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
