import type { Quote } from '../types';
import { formatFcfa } from './format';

export const DARK_INPUT_CLS =
  'w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none';

export const WORK_CATEGORIES = [
  { value: 'mecanique', label: 'Mécanique générale' },
  { value: 'carrosserie', label: 'Carrosserie & Peinture' },
  { value: 'pneus', label: 'Pneus & Géométrie' },
  { value: 'vidange', label: 'Vidange & Entretien' },
  { value: 'freinage', label: 'Freinage' },
  { value: 'suspension', label: 'Suspension & Train avant' },
  { value: 'electricite', label: 'Électricité & Diagnostic' },
  { value: 'climatisation', label: 'Climatisation' },
  { value: 'autre', label: 'Autre' },
] as const;

export const EXPENSE_CATEGORIES = [
  { value: 'reparation', label: 'Réparation / Devis' },
  { value: 'carburant', label: 'Carburant' },
  { value: 'assurance', label: 'Assurance' },
  { value: 'visite_technique', label: 'Visite technique' },
  { value: 'vignette', label: 'Vignette / Impôt' },
  { value: 'pieces', label: 'Pièces détachées' },
  { value: 'lavage', label: 'Lavage & Esthétique' },
  { value: 'autre', label: 'Autre' },
] as const;

export const GARAGE_VEHICLE_TYPES = [
  { value: 'auto', label: 'Auto (tous les véhicules)' },
  { value: 'car', label: 'Voitures' },
  { value: 'moto', label: 'Motos' },
  { value: 'pickup', label: '4x4 / Pick-up' },
  { value: 'utility', label: 'Utilitaires' },
  { value: 'truck', label: 'Camions / Poids lourds' },
  { value: 'heavy_machinery', label: 'Engins lourds' },
] as const;

export function getGarageVehicleTypeLabel(value: string): string {
  return GARAGE_VEHICLE_TYPES.find((t) => t.value === value)?.label ?? value;
}

export function getWorkCategoryLabel(value: string): string {
  return WORK_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function getExpenseCategoryLabel(value: string): string {
  return EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function getExpiryBadge(dateStr: string | null): { label: string; cls: string } | null {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: `Expiré (${Math.abs(diffDays)}j)`, cls: 'bg-red-500/20 text-red-400 border border-red-500/30' };
  }
  if (diffDays <= 1) {
    return { label: diffDays === 0 ? "Expire aujourd'hui" : 'Expire demain', cls: 'bg-red-500/20 text-red-400 border border-red-500/30' };
  }
  if (diffDays <= 7) {
    return { label: `J-${diffDays}`, cls: 'bg-orange-500/20 text-orange-400 border border-orange-500/30' };
  }
  if (diffDays <= 30) {
    return { label: `J-${diffDays}`, cls: 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' };
  }
  return { label: dateStr, cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function buildQuoteDocumentHtml(quote: Quote, showPrintButton = true): string {
  const header = quote.author?.quote_header || quote.author?.quoteHeader;
  const companyName = header?.company_name || quote.author?.company_name || quote.author?.name || 'MboaAuto.cm';
  const vehicle = quote.park_vehicle || quote.parkVehicle;
  const clientName = quote.is_standalone
    ? quote.standalone_client_name || 'Client'
    : quote.client?.name || 'Client';
  const clientPhone = quote.is_standalone
    ? quote.standalone_client_phone || ''
    : quote.client?.phone || '';
  const vehicleLabel = quote.is_standalone
    ? quote.standalone_vehicle_label || 'Non précisé'
    : vehicle
      ? `${vehicle.brand_name} ${vehicle.model_name}${vehicle.plate_number ? ` (${vehicle.plate_number})` : ''} [${vehicle.vehicle_code}]`
      : 'Non précisé';

  const remaining = Math.max(0, quote.total_fcfa - (quote.advance_paid_fcfa || 0));
  const logoHtml = header?.logo_path
    ? `<img src="${escapeHtml(header.logo_path)}" alt="Logo" style="max-height:64px;max-width:140px;object-fit:contain;" />`
    : '';

  const rowsHtml = (quote.items || [])
    .map(
      (item, idx) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">${idx + 1}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">
          ${escapeHtml(item.designation)}
          ${item.is_part_replaced ? '<span style="font-size:11px;color:#059669;font-weight:600;"> (Pièce changée)</span>' : ''}
        </td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">${item.item_type === 'part' ? 'Pièce' : "Main-d'œuvre"}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;">${item.quantity}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatFcfa(item.unit_price_fcfa)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;">${formatFcfa(item.total_price_fcfa ?? item.quantity * item.unit_price_fcfa)}</td>
      </tr>`
    )
    .join('');

  const constatHtml = quote.constat
    ? `<div style="margin-top:16px;padding:12px;border:1px solid #e5e7eb;border-radius:8px;background:#f9fafb;">
        <div style="font-size:12px;font-weight:700;color:#111827;margin-bottom:4px;">Constat associé : ${escapeHtml(quote.constat.title)}</div>
        ${quote.constat.description ? `<div style="font-size:12px;color:#374151;white-space:pre-line;">${escapeHtml(quote.constat.description)}</div>` : ''}
        ${quote.constat.audio_path ? `<div style="font-size:11px;color:#6b7280;margin-top:4px;">Note vocale jointe dans le dossier numérique (${quote.constat.audio_duration_sec ?? 0}s).</div>` : ''}
      </div>`
    : '';

  const html = `<!doctype html>
  <html lang="fr">
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(quote.quote_number)} — ${escapeHtml(quote.title)}</title>
      <style>
        body { font-family: Arial, Helvetica, sans-serif; color: #111827; margin: 28px; font-size: 13px; }
        @media print { body { margin: 14px; } .no-print { display: none; } }
      </style>
    </head>
    <body>
      ${
        showPrintButton
          ? `<div class="no-print" style="margin-bottom:16px;text-align:right;">
        <button onclick="window.print()" style="background:#FA3C00;color:#fff;border:none;padding:8px 16px;border-radius:6px;font-weight:700;cursor:pointer;">
          Imprimer / Enregistrer en PDF
        </button>
      </div>`
          : ''
      }
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #FA3C00;padding-bottom:14px;">
        <div style="display:flex;gap:14px;align-items:center;">
          ${logoHtml}
          <div>
            <div style="font-size:20px;font-weight:800;">${escapeHtml(companyName)}</div>
            ${header?.activity_label ? `<div style="color:#4b5563;font-size:12px;">${escapeHtml(header.activity_label)}</div>` : ''}
            ${header?.address || header?.city ? `<div style="color:#4b5563;font-size:12px;">${escapeHtml([header?.address, header?.city].filter(Boolean).join(', '))}</div>` : ''}
            ${header?.phone || header?.email ? `<div style="color:#4b5563;font-size:12px;">${escapeHtml([header?.phone, header?.email].filter(Boolean).join(' • '))}</div>` : ''}
            ${header?.tax_id ? `<div style="color:#6b7280;font-size:11px;">NIU / RC : ${escapeHtml(header.tax_id)}</div>` : ''}
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:18px;font-weight:800;color:#FA3C00;">${quote.status === 'validated' || quote.status === 'completed' ? 'FACTURE / DEVIS VALIDÉ' : 'DEVIS'}</div>
          <div style="font-weight:700;">N° ${escapeHtml(quote.quote_number)}</div>
          <div style="color:#4b5563;font-size:12px;">Date : ${new Date(quote.created_at).toLocaleDateString('fr-FR')}</div>
          ${quote.updated_count > 0 ? `<div style="color:#d97706;font-size:11px;">Révision #${quote.updated_count}</div>` : ''}
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;margin-top:16px;gap:16px;">
        <div style="flex:1;padding:10px;border:1px solid #e5e7eb;border-radius:8px;">
          <div style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;">Client</div>
          <div style="font-weight:700;margin-top:2px;">${escapeHtml(clientName)}</div>
          ${clientPhone ? `<div style="color:#374151;font-size:12px;">Tél : ${escapeHtml(clientPhone)}</div>` : ''}
          ${quote.client?.client_code ? `<div style="color:#6b7280;font-size:11px;">Code client : ${escapeHtml(quote.client.client_code)}</div>` : ''}
        </div>
        <div style="flex:1;padding:10px;border:1px solid #e5e7eb;border-radius:8px;">
          <div style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;">Véhicule & Travaux</div>
          <div style="font-weight:700;margin-top:2px;">${escapeHtml(vehicleLabel)}</div>
          <div style="color:#374151;font-size:12px;">Objet : ${escapeHtml(quote.title)}</div>
          <div style="color:#6b7280;font-size:11px;">Catégorie : ${escapeHtml(getWorkCategoryLabel(quote.work_category))}</div>
        </div>
      </div>

      ${constatHtml}

      <table style="width:100%;border-collapse:collapse;margin-top:18px;">
        <thead>
          <tr style="background:#111827;color:#ffffff;text-align:left;">
            <th style="padding:8px 10px;">#</th>
            <th style="padding:8px 10px;">Désignation</th>
            <th style="padding:8px 10px;">Type</th>
            <th style="padding:8px 10px;text-align:right;">Qté</th>
            <th style="padding:8px 10px;text-align:right;">P.U.</th>
            <th style="padding:8px 10px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div style="margin-top:18px;display:flex;justify-content:flex-end;">
        <div style="width:280px;border:1px solid #e5e7eb;border-radius:8px;padding:12px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span>Total devis :</span>
            <strong>${formatFcfa(quote.total_fcfa)}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#059669;">
            <span>Avance payée :</span>
            <strong>${formatFcfa(quote.advance_paid_fcfa || 0)}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;border-top:1px solid #e5e7eb;padding-top:6px;font-size:15px;">
            <strong>Reste à payer :</strong>
            <strong style="color:#FA3C00;">${formatFcfa(remaining)}</strong>
          </div>
        </div>
      </div>

      ${quote.notes ? `<div style="margin-top:16px;font-size:12px;color:#374151;"><strong>Notes :</strong> ${escapeHtml(quote.notes)}</div>` : ''}
      ${header?.footer_note ? `<div style="margin-top:24px;border-top:1px solid #e5e7eb;padding-top:10px;text-align:center;font-size:11px;color:#6b7280;">${escapeHtml(header.footer_note)}</div>` : ''}
    </body>
  </html>`;

  return html;
}

export function printQuotePdf(quote: Quote): void {
  const html = buildQuoteDocumentHtml(quote, true);
  const win = window.open('', '_blank', 'width=900,height=720');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}
