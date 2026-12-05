import type { LaundryOrder, LokerState, LogError, PendingOrder, Settings } from './types';
import {
  KUNCI_ORDERS,
  KUNCI_BOXES,
  KUNCI_PENDING,
  KUNCI_SETTINGS,
  KUNCI_LOGS,
  KUNCI_TOKENS,
  type CourierPickupToken,
} from './types';

function baca<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function tulis(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export const defaultSettings: Settings = {
  wemos_ip: 'http://192.168.1.50',
  wa_kurir: '08123456789',
  jadwal_kurir_1: '09:00',
  jadwal_kurir_2: '15:00',
  pin_kurir: '4321',
  pin_owner: '1234',
  n8n_url: 'https://laundry-pod.app.n8n.cloud/webhook/buat-struk',
};

export function loadSettings(): Settings {
  return { ...defaultSettings, ...baca<Partial<Settings>>(KUNCI_SETTINGS, {}) };
}

export function saveSettings(s: Settings) {
  tulis(KUNCI_SETTINGS, s);
}

export function loadOrders(): LaundryOrder[] {
  const orders = baca<LaundryOrder[]>(KUNCI_ORDERS, []);
  // status versi lama ('SELESAI_CUCI') dipetakan ke 'SIAP_DIAMBIL' agar tidak hilang dari semua list
  let berubah = false;
  for (const o of orders) {
    if ((o.status as string) === 'SELESAI_CUCI') {
      o.status = 'SIAP_DIAMBIL';
      berubah = true;
    }
  }
  if (berubah) tulis(KUNCI_ORDERS, orders);
  return orders;
}

export function saveOrders(orders: LaundryOrder[]) {
  tulis(KUNCI_ORDERS, orders);
}

export function loadBoxes(): LokerState[] {
  const boxes = baca<LokerState[] | null>(KUNCI_BOXES, null);
  if (!boxes || boxes.length !== 4) {
    return [1, 2, 3, 4].map((n) => ({ nomor: n, status: 'KOSONG' as const, order_id: null }));
  }
  return boxes;
}

export function saveBoxes(boxes: LokerState[]) {
  tulis(KUNCI_BOXES, boxes);
}

export function loadPending(): PendingOrder[] {
  return baca<PendingOrder[]>(KUNCI_PENDING, []);
}

export function savePending(p: PendingOrder[]) {
  tulis(KUNCI_PENDING, p);
}

export function loadLogs(): LogError[] {
  return baca<LogError[]>(KUNCI_LOGS, []);
}

export function saveLogs(l: LogError[]) {
  tulis(KUNCI_LOGS, l);
}

export function addLog(pesan: string) {
  const logs = loadLogs();
  logs.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    waktu: new Date().toISOString(),
    pesan,
    solved: false,
  });
  saveLogs(logs.slice(0, 50));
}

export function loadTokens(): CourierPickupToken[] {
  return baca<CourierPickupToken[]>(KUNCI_TOKENS, []);
}

export function saveTokens(t: CourierPickupToken[]) {
  tulis(KUNCI_TOKENS, t);
}

export function nextOrderId(orders: LaundryOrder[]): string {
  const num = orders.filter((o) => !o.order_id.startsWith('#POD-MANUAL')).length + 1;
  return `#POD-${String(num).padStart(3, '0')}`;
}

export function nextManualId(orders: LaundryOrder[]): string {
  const num = orders.filter((o) => o.order_id.startsWith('#POD-MANUAL')).length + 1;
  return `#POD-MANUAL-${String(num).padStart(3, '0')}`;
}
