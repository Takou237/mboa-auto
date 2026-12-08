import { Check, Search, Shield, Trash2, Wrench } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { adminRequest } from '../../lib/adminApi';
import type { User } from '../../types';

interface AdminUser extends User {
  vehicles_count?: number;
  park_vehicles_count?: number;
}

export function AdminUsersSection({ currentAdminId }: { currentAdminId: number }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (filterType === 'garage') params.set('only_garages', '1');
      else if (filterType === 'admin') params.set('only_admins', '1');
      else if (filterType) params.set('account_type', filterType);

      const res = await adminRequest<{ data: AdminUser[] }>(`/admin/users?${params.toString()}`);
      setUsers(res.data || []);
    } finally {
      setLoading(false);
    }
  }, [search, filterType]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleField = async (target: AdminUser, field: 'is_verified' | 'is_garage' | 'is_admin') => {
    setMessage('');
    try {
      const res = await adminRequest<{ user: AdminUser }>(`/admin/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: !target[field] }),
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...res.user } : u)));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    }
  };

  const deleteUser = async (target: AdminUser) => {
    if (!window.confirm(`Supprimer le compte de ${target.name} ?`)) return;
    setMessage('');
    try {
      await adminRequest(`/admin/users/${target.id}`, { method: 'DELETE' });
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Suppression impossible.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-white sm:text-xl">Gestion des Utilisateurs & Garages</h2>
          <p className="text-xs text-gray-400">Vérifiez les comptes, activez les profils garages ou attribuez les droits admin.</p>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">{message}</div>
      )}

      <div className="flex flex-col gap-2.5 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3.5 sm:flex-row sm:flex-wrap sm:gap-3 sm:p-4">
        <div className="relative w-full sm:min-w-[220px] sm:flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom, email, code client, ville..."
            className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] py-2 pl-9 pr-3 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none sm:w-auto"
        >
          <option value="">Tous les profils</option>
          <option value="particulier">Particuliers</option>
          <option value="concessionnaire">Concessionnaires</option>
          <option value="garage">Garages</option>
          <option value="admin">Administrateurs</option>
        </select>
      </div>

      {/* Vue mobile en cartes */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">Chargement...</div>
        ) : users.length === 0 ? (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">Aucun utilisateur trouvé.</div>
        ) : (
          users.map((u) => (
            <div key={u.id} className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-white">{u.company_name || u.name}</p>
                  <p className="truncate text-[11px] text-gray-400">{u.email}</p>
                  <p className="mt-0.5 text-[11px] text-gray-400">
                    {u.client_code} · {u.city} · <span className="capitalize">{u.account_type}</span>
                  </p>
                </div>
                {currentAdminId !== u.id && (
                  <button
                    type="button"
                    onClick={() => deleteUser(u)}
                    title="Supprimer"
                    className="shrink-0 rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:bg-red-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-[#2B2D35] pt-2.5 text-[11px] text-gray-300">
                <span>{u.vehicles_count ?? 0} annonces · {u.park_vehicles_count ?? 0} parc</span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggleField(u, 'is_verified')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    u.is_verified ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#2B2D35] text-gray-400'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" /> Vérifié
                </button>
                <button
                  type="button"
                  onClick={() => toggleField(u, 'is_garage')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    u.is_garage ? 'bg-amber-500/20 text-amber-300' : 'bg-[#2B2D35] text-gray-400'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5" /> Garage
                </button>
                <button
                  type="button"
                  onClick={() => toggleField(u, 'is_admin')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    u.is_admin ? 'bg-[#FA3C00]/20 text-[#FA3C00]' : 'bg-[#2B2D35] text-gray-400'
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" /> Admin
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Vue desktop en tableau */}
      <div className="hidden overflow-x-auto rounded-xl border border-[#2B2D35] bg-[#1C1D22] md:block">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#2B2D35] bg-[#141519] text-[11px] uppercase text-gray-400">
            <tr>
              <th className="px-4 py-3">Utilisateur</th>
              <th className="px-4 py-3">Ville / Type</th>
              <th className="px-4 py-3">Activité</th>
              <th className="px-4 py-3">Statuts</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2B2D35]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">Chargement...</td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">Aucun utilisateur trouvé.</td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-[#23252C]/50">
                  <td className="px-4 py-3">
                    <p className="font-bold text-white">{u.company_name || u.name}</p>
                    <p className="text-[11px] text-gray-400">{u.email} · {u.client_code}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-200">{u.city}</p>
                    <p className="text-[11px] capitalize text-gray-400">{u.account_type}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-300">
                    {u.vehicles_count ?? 0} annonces · {u.park_vehicles_count ?? 0} parc
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleField(u, 'is_verified')}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                          u.is_verified ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#2B2D35] text-gray-400'
                        }`}
                      >
                        <Check className="h-3 w-3" /> Vérifié
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleField(u, 'is_garage')}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                          u.is_garage ? 'bg-amber-500/20 text-amber-300' : 'bg-[#2B2D35] text-gray-400'
                        }`}
                      >
                        <Wrench className="h-3 w-3" /> Garage
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleField(u, 'is_admin')}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                          u.is_admin ? 'bg-[#FA3C00]/20 text-[#FA3C00]' : 'bg-[#2B2D35] text-gray-400'
                        }`}
                      >
                        <Shield className="h-3 w-3" /> Admin
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {currentAdminId !== u.id && (
                      <button
                        type="button"
                        onClick={() => deleteUser(u)}
                        title="Supprimer"
                        className="rounded p-1.5 text-gray-400 transition hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
