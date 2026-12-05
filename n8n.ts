import { addLog, loadOrders, loadPending, savePending, saveOrders } from './store';
import type { LaundryOrder, PendingOrder, StrukN8n } from './types';
import { KUNCI_PENDING } from './types';
import { formatJam } from './waktu';

export const N8N_BUAT_STRUK_URL = 'https://laundry-pod.app.n8n.cloud/webhook/buat-struk';

function n8nUrl(): string {
  const s = localStorage.getItem('laundry_settings');
  if (!s) return N8N_BUAT_STRUK_URL;
  try {
    const parsed = JSON.parse(s) as { n8n_url?: string };
    return parsed.n8n_url || N8N_BUAT_STRUK_URL;
  } catch {
    return N8N_BUAT_STRUK_URL;
  }
}

/** Payload persis format webhook "buat-struk" n8n Production.
 *  package_id = pilihan asli customer (tanpa konversi), n8n yang konversi EXPRESS->REGULER. */
export function payloadBuatStruk(order: LaundryOrder) {
  return {
    order_id: order.order_id.replace(/^#/, ''),
    customer_name: order.nama,
    customer_phone: order.no_wa,
    package_id: order.paket,
    package_name: order.paket,
    weight_kg: order.berat,
    total_price: order.harga,
    locker: `L${order.loker}`,
    order_time: formatJam(new Date(order.jam_masuk)),
    pickup_time: formatJam(new Date(order.jam_diambil_kurir_jadwal)),
  };
}

/** POST ke n8n Production. Balik {qr_url, receipt_html} atau NULL jika n8n error (jangan buat struk palsu). */
export async function buatStrukN8n(order: LaundryOrder): Promise<StrukN8n | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(n8nUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payloadBuatStruk(order)),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<StrukN8n>;
    if (!data || typeof data.qr_url !== 'string' || typeof data.receipt_html !== 'string') {
      throw new Error('Respon n8n tidak lengkap');
    }
    return { qr_url: data.qr_url, receipt_html: data.receipt_html };
  } catch {
    addLog(`Gagal buat struk n8n untuk ${order.order_id}`);
    return null;
  }
}

/** Simpan hasil struk n8n ke order di localStorage agar bisa diprint ulang. */
export function simpanStrukKeOrder(orderId: string, struk: StrukN8n) {
  const orders = loadOrders().map((o) => (o.order_id === orderId ? { ...o, n8n_struk: struk } : o));
  saveOrders(orders);
}

/** Kirim event ke n8n (dipakai courier-pickup). Jika gagal -> simpan ke pending_orders (dikirim ulang tiap 30 detik). */
export async function kirimKeN8n(endpoint: 'laundry-start' | 'courier-pickup', order: LaundryOrder): Promise<boolean> {
  const base = n8nUrl().replace(/\/webhook\/.*$/, `/webhook/${endpoint}`);
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    if (res.ok) return true;
    throw new Error(`HTTP ${res.status}`);
  } catch {
    const pending = loadPending();
    pending.push({
      order_id: order.order_id,
      endpoint,
      payload: JSON.stringify(order),
      gagal_pada: new Date().toISOString(),
    });
    savePending(pending);
    addLog(`n8n offline - order ${order.order_id} tersimpan ke pending`);
    return false;
  }
}

/** Kirim ulang semua pending order. Panggil tiap 30 detik. */
export async function retryPending(): Promise<number> {
  const pending = loadPending();
  if (pending.length === 0) return 0;
  const sisa: PendingOrder[] = [];
  let terkirim = 0;
  for (const p of pending) {
    try {
      const base = n8nUrl().replace(/\/webhook\/.*$/, `/webhook/${p.endpoint}`);
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: p.payload,
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (res.ok) {
        terkirim++;
        continue;
      }
      sisa.push(p);
    } catch {
      sisa.push(p);
    }
  }
  savePending(sisa);
  return terkirim;
}

export function hitungPendingCount(): number {
  return loadPending().length;
}

export function pendingOrderIds(): string[] {
  return loadPending().map((p) => p.order_id);
}

export function orderDariPending(orderId: string): LaundryOrder | null {
  const p = loadPending().find((x) => x.order_id === orderId);
  if (!p) return null;
  try {
    return JSON.parse(p.payload) as LaundryOrder;
  } catch {
    return null;
  }
}

export function semuaOrdersDariStore(): LaundryOrder[] {
  return loadOrders();
}

export { KUNCI_PENDING };
