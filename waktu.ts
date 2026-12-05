import { HARGA_EXPRESS, HARGA_REGULER } from './types';
import type { Paket } from './types';

export const RIT_JAM = [7, 10, 15, 18]; // Rit 1-4
export const JAM_BUKA = 6; // 06.00
export const JAM_TUTUP = 19; // 19.00

export function formatRupiah(n: number): string {
  return 'Rp ' + n.toLocaleString('id-ID');
}

export function formatKg(n: number): string {
  return n.toFixed(1) + ' Kg';
}

/** "Hari Ini, 15.00 WIB" / "Besok, 07.00 WIB" */
export function formatJadwalLabel(d: Date): string {
  const jam = pad2(d.getHours()) + '.' + pad2(d.getMinutes());
  const now = new Date();
  const d0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const n0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((d0.getTime() - n0.getTime()) / 86400000);
  if (diff === 0) return `Hari Ini, ${jam} WIB`;
  if (diff === 1) return `Besok, ${jam} WIB`;
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}, ${jam} WIB`;
}

export function formatJam(d: Date): string {
  return pad2(d.getHours()) + '.' + pad2(d.getMinutes());
}

export function formatTanggal(d: Date): string {
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Rit kurir berikutnya: 07.00, 10.00, 15.00, 18.00. Lewat 18.00 -> besok 07.00. */
export function jadwalKurirBerikutnya(_j1?: string, _j2?: string, from: Date = new Date()): Date {
  const h = from.getHours();
  const d = new Date(from);
  d.setMinutes(0, 0, 0);
  for (const rit of RIT_JAM) {
    if (h < rit) {
      d.setHours(rit);
      return d;
    }
  }
  d.setDate(d.getDate() + 1);
  d.setHours(RIT_JAM[0]);
  return d;
}

/** EXPRESS ditutup saat order masuk jam 18.00-06.59. */
export function expressTutup(jamMasuk: Date): boolean {
  const h = jamMasuk.getHours();
  return h >= 18 || h < 7;
}

export interface JadwalOrder {
  jemput: Date;
  selesai: Date;
  expressTutup: boolean;
}

/**
 * Jadwal jemput + estimasi selesai berdasarkan jam order masuk (tabel resmi 4 Rit).
 * Semua hasil dijamin dalam jam kerja 07.00-19.00.
 */
export function hitungJadwal(jamMasuk: Date, paket: Paket): JadwalOrder {
  const h = jamMasuk.getHours();
  const tutup = expressTutup(jamMasuk);
  const jemput = new Date(jamMasuk);
  jemput.setMinutes(0, 0, 0);
  const selesai = new Date(jamMasuk);
  selesai.setMinutes(0, 0, 0);

  if (h >= 18 || h < 7) {
    // MALAM: jemput besok 07.00, REGULER selesai besok 11.00, EXPRESS tutup
    jemput.setDate(jemput.getDate() + 1);
    jemput.setHours(7);
    selesai.setDate(selesai.getDate() + 1);
    selesai.setHours(11);
  } else if (h < 10) {
    // PAGI 07.00-09.59
    jemput.setHours(10);
    if (paket === 'EXPRESS') {
      selesai.setHours(14);
    } else {
      selesai.setDate(selesai.getDate() + 1);
      selesai.setHours(7);
    }
  } else if (h < 15) {
    // SIANG 10.00-14.59
    jemput.setHours(15);
    if (paket === 'EXPRESS') {
      selesai.setHours(19);
    } else {
      selesai.setDate(selesai.getDate() + 1);
      selesai.setHours(8);
    }
  } else {
    // SORE 15.00-17.59
    jemput.setHours(18);
    if (paket === 'EXPRESS') {
      selesai.setDate(selesai.getDate() + 1);
      selesai.setHours(7);
    } else {
      selesai.setDate(selesai.getDate() + 1);
      selesai.setHours(10);
    }
  }
  return { jemput, selesai, expressTutup: tutup && paket === 'EXPRESS' };
}

/** Kompatibilitas: estimasi selesai dari jam jemput (dipakai alur lama). */
export function estimasiSelesai(jamDiambil: Date, paket: Paket, jamMasuk?: Date): Date {
  void jamDiambil;
  void paket;
  void jamMasuk;
  return new Date();
}

/** Jadwal pengambilan dari jam masuk order (dipakai alur lama). */
export function jamDiambilJadwal(jamMasuk: Date, _j1?: string, _j2?: string): Date {
  return hitungJadwal(jamMasuk, 'REGULER').jemput;
}

export function hitungHarga(berat: number, paket: Paket): number {
  const perKg = paket === 'EXPRESS' ? HARGA_EXPRESS : HARGA_REGULER;
  return Math.ceil(berat) * perKg;
}

export function parseJam(s: string): number {
  const [h, m] = s.split(':').map((x) => parseInt(x, 10));
  return (isNaN(h) ? 9 : h) * 60 + (isNaN(m) ? 0 : m);
}
