import { AlertTriangle, Info, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '../../lib/api';
import { WORK_CATEGORIES } from '../../lib/userSpace';
import type { MetaFilters, User } from '../../types';

interface SettingsSectionProps {
  user: User;
  meta: MetaFilters | null;
  onUserUpdated: (user: User) => void;
  onAccountDeleted: () => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

type ActiveEditor = 'email' | 'password' | 'name' | 'address' | 'phone' | 'delete' | null;

export function SettingsSection({
  user,
  meta,
  onUserUpdated,
  onAccountDeleted,
  onNavigateTab,
}: SettingsSectionProps) {
  const [activeEditor, setActiveEditor] = useState<ActiveEditor>(null);
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [pageFeedback, setPageFeedback] = useState<'yes' | 'no' | null>(null);

  const [emailForm, setEmailForm] = useState({ email: user.email, current_password: '' });
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [profileForm, setProfileForm] = useState({
    name: user.name || '',
    phone: user.phone || '',
    whatsapp_number: user.whatsapp_number || '',
    city: user.city || 'Douala',
    account_type: user.account_type || 'particulier',
    company_name: user.company_name || '',
    is_garage: Boolean(user.is_garage),
    garage_address: user.garage_address || '',
    garage_specialties: user.garage_specialties || [],
    garage_description: user.garage_description || '',
    garage_photo_url: user.garage_photo_path || '',
  });
  const [deletePassword, setDeletePassword] = useState('');

  const initials = (user.company_name || user.name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const registeredYear = user.created_at ? new Date(user.created_at).getFullYear() : new Date().getFullYear();
  const inputClass =
    'w-full rounded-lg border border-[#323542] bg-[#121318] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-purple-400 focus:outline-none';
  const outlineBtnClass =
    'shrink-0 rounded-lg border border-purple-500/70 px-4 py-1.5 text-xs font-bold text-purple-300 transition hover:bg-purple-500/15';

  const openEditor = (editor: ActiveEditor) => {
    setFeedbackMsg('');
    setErrorMsg('');
    setActiveEditor((prev) => (prev === editor ? null : editor));
  };

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await apiRequest<{ user: User }>('/auth/email', {
        method: 'PUT',
        body: JSON.stringify(emailForm),
      });
      onUserUpdated(res.user);
      setEmailForm({ email: res.user.email, current_password: '' });
      setActiveEditor(null);
      setFeedbackMsg('Adresse e-mail mise à jour avec succès.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la modification.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      await apiRequest<{ message: string }>('/auth/password', {
        method: 'PUT',
        body: JSON.stringify(passwordForm),
      });
      setPasswordForm({ current_password: '', password: '', password_confirmation: '' });
      setActiveEditor(null);
      setFeedbackMsg('Mot de passe mis à jour avec succès.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la modification.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await apiRequest<{ user: User }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profileForm,
          phone: profileForm.phone || null,
          whatsapp_number: profileForm.whatsapp_number || null,
          company_name: profileForm.account_type === 'concessionnaire' ? profileForm.company_name || null : null,
        }),
      });
      onUserUpdated(res.user);
      setActiveEditor(null);
      setFeedbackMsg('Coordonnées mises à jour avec succès.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyPhone = async () => {
    if (!user.phone) {
      openEditor('phone');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await apiRequest<{ user: User }>('/auth/verify-phone', {
        method: 'POST',
        body: JSON.stringify({ phone: user.phone }),
      });
      onUserUpdated(res.user);
      setFeedbackMsg('Numéro de téléphone vérifié avec succès.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de vérifier le numéro.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await apiRequest<{ message: string }>('/auth/account', {
        method: 'DELETE',
        body: JSON.stringify({ password: deletePassword }),
      });
      await onAccountDeleted();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Suppression impossible.');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 rounded-2xl border border-[#2B2D35] bg-[#16171C] p-5 sm:p-7">
      {/* En-tête */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Mes paramètres de compte</h1>
        <p className="mt-1.5 text-xs text-gray-300 sm:text-sm">
          Votre numéro client est : <span className="font-semibold text-white">{user.client_code || user.id}</span>
        </p>
      </div>

      {feedbackMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">
          {feedbackMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Section 1 : Données de connexion */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">Données de connexion</h2>
        <div className="divide-y divide-[#2B2D35] rounded-xl border border-[#2B2D35] bg-[#1B1C22]">
          {/* Adresse e-mail */}
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Adresse e-mail</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="truncate text-xs text-gray-300">{user.email}</span>
                  <span className="rounded bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">
                    Vérifié
                  </span>
                </div>
              </div>
              <button type="button" onClick={() => openEditor('email')} className={outlineBtnClass}>
                {activeEditor === 'email' ? 'Fermer' : 'Modifier'}
              </button>
            </div>

            <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-amber-600/40 bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Si vous modifiez votre adresse e-mail, vous devrez utiliser la nouvelle adresse lors de vos prochaines connexions.
              </span>
            </div>

            {activeEditor === 'email' && (
              <form onSubmit={handleSaveEmail} className="mt-4 space-y-3 border-t border-[#2B2D35] pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Nouvelle adresse e-mail</label>
                    <input
                      type="email"
                      required
                      value={emailForm.email}
                      onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Mot de passe actuel</label>
                    <input
                      type="password"
                      required
                      value={emailForm.current_password}
                      onChange={(e) => setEmailForm({ ...emailForm, current_password: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveEditor(null)}
                    className="rounded-lg border border-[#323542] px-3.5 py-1.5 text-xs font-semibold text-gray-300 hover:bg-[#252730]"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#FA3C00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-50"
                  >
                    {saving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Mot de passe */}
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">Mot de passe</p>
                <p className="mt-1 text-xs tracking-widest text-gray-400">••••••••••••</p>
              </div>
              <button type="button" onClick={() => openEditor('password')} className={outlineBtnClass}>
                {activeEditor === 'password' ? 'Fermer' : 'Modifier'}
              </button>
            </div>

            {activeEditor === 'password' && (
              <form onSubmit={handleSavePassword} className="mt-4 space-y-3 border-t border-[#2B2D35] pt-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Mot de passe actuel</label>
                    <input
                      type="password"
                      required
                      value={passwordForm.current_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Nouveau mot de passe</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={passwordForm.password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Confirmer</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={passwordForm.password_confirmation}
                      onChange={(e) => setPasswordForm({ ...passwordForm, password_confirmation: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveEditor(null)}
                    className="rounded-lg border border-[#323542] px-3.5 py-1.5 text-xs font-semibold text-gray-300 hover:bg-[#252730]"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#FA3C00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-50"
                  >
                    {saving ? 'Enregistrement...' : 'Mettre à jour'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Section 2 : Coordonnées */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">Coordonnées</h2>
        <div className="divide-y divide-[#2B2D35] rounded-xl border border-[#2B2D35] bg-[#1B1C22]">
          {/* Nom */}
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">Nom</p>
                <p className="mt-1 text-xs text-gray-300">
                  {user.name}
                  {user.company_name ? ` — ${user.company_name}` : ''}
                </p>
              </div>
              <button type="button" onClick={() => openEditor('name')} className={outlineBtnClass}>
                {activeEditor === 'name' ? 'Fermer' : 'Modifier'}
              </button>
            </div>

            {activeEditor === 'name' && (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-3 border-t border-[#2B2D35] pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Nom complet</label>
                    <input
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Type de compte</label>
                    <select
                      value={profileForm.account_type}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, account_type: e.target.value as User['account_type'] })
                      }
                      className={inputClass}
                    >
                      <option value="particulier">Particulier</option>
                      <option value="concessionnaire">Concessionnaire / Pro</option>
                    </select>
                  </div>
                </div>
                {profileForm.account_type === 'concessionnaire' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Nom de l’entreprise / garage</label>
                    <input
                      type="text"
                      value={profileForm.company_name}
                      onChange={(e) => setProfileForm({ ...profileForm, company_name: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveEditor(null)}
                    className="rounded-lg border border-[#323542] px-3.5 py-1.5 text-xs font-semibold text-gray-300 hover:bg-[#252730]"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#FA3C00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-50"
                  >
                    {saving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Adresse */}
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">Adresse</p>
                <p className="mt-1 text-xs text-gray-300">
                  {user.garage_address ? `${user.garage_address}, ` : ''}
                  {user.city || 'Cameroun'}
                </p>
              </div>
              <button type="button" onClick={() => openEditor('address')} className={outlineBtnClass}>
                {activeEditor === 'address' ? 'Fermer' : 'Modifier'}
              </button>
            </div>

            {activeEditor === 'address' && (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-3 border-t border-[#2B2D35] pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Ville</label>
                    <select
                      value={profileForm.city}
                      onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                      className={inputClass}
                    >
                      {(
                        meta?.cities.map((c) => c.name) || [
                          'Douala',
                          'Yaoundé',
                          'Bafoussam',
                          'Garoua',
                          'Bamenda',
                          'Limbé',
                          'Kribi',
                        ]
                      ).map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Quartier / Rue</label>
                    <input
                      type="text"
                      value={profileForm.garage_address}
                      onChange={(e) => setProfileForm({ ...profileForm, garage_address: e.target.value })}
                      placeholder="Ex: Akwa, Rue Castelnau"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#2B2D35] pt-3">
                  <label className="flex items-center gap-2 text-xs font-semibold text-white">
                    <input
                      type="checkbox"
                      checked={profileForm.is_garage}
                      onChange={(e) => setProfileForm({ ...profileForm, is_garage: e.target.checked })}
                    />
                    Apparaître dans l’annuaire public des Garages & Spécialistes
                  </label>
                  {profileForm.is_garage && (
                    <div className="space-y-3 rounded-lg border border-[#2B2D35] bg-[#121318] p-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-400">Photo du garage (URL)</label>
                        <input
                          type="text"
                          value={profileForm.garage_photo_url}
                          onChange={(e) => setProfileForm({ ...profileForm, garage_photo_url: e.target.value })}
                          placeholder="https://..."
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-400">Spécialités</label>
                        <div className="flex flex-wrap gap-2">
                          {WORK_CATEGORIES.map((w) => {
                            const checked = profileForm.garage_specialties.includes(w.value);
                            return (
                              <label key={w.value} className="flex items-center gap-1.5 text-xs text-gray-300">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    const next = e.target.checked
                                      ? [...profileForm.garage_specialties, w.value]
                                      : profileForm.garage_specialties.filter((s) => s !== w.value);
                                    setProfileForm({ ...profileForm, garage_specialties: next });
                                  }}
                                />
                                {w.label}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-400">Présentation du garage</label>
                        <textarea
                          rows={2}
                          value={profileForm.garage_description}
                          onChange={(e) => setProfileForm({ ...profileForm, garage_description: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveEditor(null)}
                    className="rounded-lg border border-[#323542] px-3.5 py-1.5 text-xs font-semibold text-gray-300 hover:bg-[#252730]"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#FA3C00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-50"
                  >
                    {saving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Numéro de téléphone */}
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">Numéro de téléphone</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-gray-300">{user.phone || 'Non renseigné'}</span>
                  {user.is_verified && user.phone ? (
                    <span className="rounded bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">
                      Vérifié
                    </span>
                  ) : (
                    <span className="rounded bg-[#991B1B] px-2 py-0.5 text-[10px] font-bold text-white">
                      Non vérifié
                    </span>
                  )}
                </div>
              </div>
              <button type="button" onClick={() => openEditor('phone')} className={outlineBtnClass}>
                {activeEditor === 'phone' ? 'Fermer' : 'Modifier'}
              </button>
            </div>

            {(!user.is_verified || !user.phone) && (
              <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-red-700/40 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-300">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>
                  Vous pouvez débloquer des fonctionnalités supplémentaires :{' '}
                  <button
                    type="button"
                    onClick={handleVerifyPhone}
                    disabled={saving}
                    className="font-semibold text-red-200 underline underline-offset-2 hover:text-white"
                  >
                    Vérifier le numéro de téléphone maintenant
                  </button>
                </span>
              </div>
            )}

            {activeEditor === 'phone' && (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-3 border-t border-[#2B2D35] pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Téléphone</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="+237 6XX XX XX XX"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Numéro WhatsApp</label>
                    <input
                      type="text"
                      value={profileForm.whatsapp_number}
                      onChange={(e) => setProfileForm({ ...profileForm, whatsapp_number: e.target.value })}
                      placeholder="2376XXXXXXXX"
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveEditor(null)}
                    className="rounded-lg border border-[#323542] px-3.5 py-1.5 text-xs font-semibold text-gray-300 hover:bg-[#252730]"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#FA3C00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-50"
                  >
                    {saving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Section 3 : Documents */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">Documents</h2>
        <div className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-white">Mes factures</p>
              <p className="mt-1 text-xs text-gray-400">
                Vous trouverez ici un aperçu de vos forfaits, options et devis enregistrés
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('quotes')}
              className="shrink-0 rounded-lg bg-[#2C2F3A] px-4 py-1.5 text-xs font-bold text-gray-300 transition hover:bg-[#373A47] hover:text-white"
            >
              Afficher
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2.5 rounded-lg bg-[#121318] px-3.5 py-2.5 text-xs text-gray-400">
            <Info className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Aucune facture disponible</span>
          </div>
        </div>
      </section>

      {/* Section 4 : Supprimer le compte */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">Supprimer le compte</h2>
        <div className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C7D2FE] text-sm font-extrabold text-[#1E1B4B]">
                {initials || 'MB'}
              </div>
              <div>
                <p className="text-xs font-bold text-white">{user.email}</p>
                <p className="mt-0.5 text-xs text-gray-400">
                  Compte {user.account_type === 'concessionnaire' ? 'Professionnel' : 'Particulier'}, inscrit depuis{' '}
                  {registeredYear}
                </p>
              </div>
            </div>
            <button type="button" onClick={() => openEditor('delete')} className={outlineBtnClass}>
              {activeEditor === 'delete' ? 'Annuler' : 'Supprimer le compte'}
            </button>
          </div>

          {activeEditor === 'delete' && (
            <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3 border-t border-[#2B2D35] pt-4">
              <p className="text-xs text-red-300">
                Attention : cette action est irréversible. Toutes vos annonces et données associées seront supprimées.
                Confirmez avec votre mot de passe :
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="password"
                  required
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Votre mot de passe"
                  className={`${inputClass} max-w-xs`}
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {saving ? 'Suppression...' : 'Confirmer la suppression'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Section 5 : Feedback utile */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#2B2D35] bg-[#1B1C22] px-4 py-3.5 sm:px-5">
        <p className="text-xs text-gray-300">
          {pageFeedback
            ? 'Merci pour votre retour !'
            : 'Avez-vous trouvé ce que vous cherchiez sur cette page ?'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPageFeedback('yes')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-1.5 text-xs font-bold transition ${
              pageFeedback === 'yes'
                ? 'border-purple-400 bg-purple-500/20 text-white'
                : 'border-purple-500/70 text-purple-300 hover:bg-purple-500/15'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            Oui
          </button>
          <button
            type="button"
            onClick={() => setPageFeedback('no')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-1.5 text-xs font-bold transition ${
              pageFeedback === 'no'
                ? 'border-purple-400 bg-purple-500/20 text-white'
                : 'border-purple-500/70 text-purple-300 hover:bg-purple-500/15'
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" />
            Non
          </button>
        </div>
      </div>
    </div>
  );
}
