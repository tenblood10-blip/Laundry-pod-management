export type Paket = 'REGULER' | 'EXPRESS';

export type OrderStatus =
  | 'MENUNGGU_KURIR'
  | 'DIAMBIL_KURIR'
  | 'SIAP_DIAMBIL'
  | 'SELESAI'
  | 'MANUAL';

/** Respon webhook n8n Production "buat-struk". */
export interface StrukN8n {
  qr_url: string;
  receipt_html: string;
}

export interface LaundryOrder {
  order_id: string;
  nama: string;
  no_wa: string;
  berat: number;
  paket: Paket;
  harga: number;
  loker: number;
  jam_masuk: string; // ISO
  jam_diambil_kurir_jadwal: string; // ISO
  jam_diambil_kurir_realisasi: string | null; // ISO
  jam_estimasi_selesai: string; // ISO
  status: OrderStatus;
  manual?: boolean;
  n8n_struk?: StrukN8n;
}

export interface LokerState {
  nomor: number;
  status: 'KOSONG' | 'TERISI';
  order_id: string | null;
  trap_terbuka?: boolean;
}

export interface LogError {
  id: string;
  waktu: string; // ISO
  pesan: string;
  solved: boolean;
}

export interface PendingOrder {
  order_id: string;
  endpoint: string;
  payload: string;
  gagal_pada: string; // ISO
}

export interface Settings {
  wemos_ip: string;
  wa_kurir: string;
  jadwal_kurir_1: string;
  jadwal_kurir_2: string;
  pin_kurir: string;
  pin_owner: string;
  n8n_url: string;
}

export interface CourierPickupToken {
  order_id: string;
  token: string;
  dibuat: string; // ISO
  dipakai: boolean;
}

export const KUNCI_ORDERS = 'laundry_orders';
export const KUNCI_BOXES = 'laundry_boxes';
export const KUNCI_PENDING = 'pending_orders';
export const KUNCI_SETTINGS = 'laundry_settings';
export const KUNCI_LOGS = 'laundry_error_logs';
export const KUNCI_TOKENS = 'laundry_qr_tokens';
export const KUNCI_KURIR_LAST = 'laundry_kurir_last_taken';

export const HARGA_REGULER = 18000;
export const HARGA_EXPRESS = 28000;
export const BERAT_MIN = 0.2;
export const BERAT_MAX = 15;
export const QR_EXPIRED_MENIT = 30;
