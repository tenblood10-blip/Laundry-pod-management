import { loadSettings } from './store';

export interface WemosResult {
  ok: boolean;
  simulated: boolean;
  berat?: number; // untuk /tutup
}

const TIMEOUT_MS = 4000;

async function fetchWemos(ip: string, path: string): Promise<Response | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${ip}${path}`, { signal: ctrl.signal });
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function call(ip: string, path: string, fallbackBerat?: number): Promise<WemosResult> {
  const res = await fetchWemos(ip, path);
  if (!res || !res.ok) {
    return { ok: true, simulated: true, berat: fallbackBerat };
  }
  try {
    const data = (await res.json()) as { berat?: number };
    return { ok: true, simulated: false, berat: data.berat ?? fallbackBerat };
  } catch {
    return { ok: true, simulated: false, berat: fallbackBerat };
  }
}

export function randomBeratSimulasi(): number {
  return Math.round((1 + Math.random() * 8) * 10) / 10;
}

export async function wemosMulai(beratSimulasi: number): Promise<WemosResult> {
  return call(loadSettings().wemos_ip, '/mulai');
}

export async function wemosTutup(beratSimulasi: number): Promise<WemosResult> {
  return call(loadSettings().wemos_ip, '/tutup', beratSimulasi);
}

export async function wemosBatal(): Promise<WemosResult> {
  return call(loadSettings().wemos_ip, '/batal');
}

export async function wemosLunas(loker: number): Promise<WemosResult> {
  return call(loadSettings().wemos_ip, `/lunas?loker=${loker}`);
}

export async function wemosBukaDarurat(loker: number): Promise<WemosResult> {
  return call(loadSettings().wemos_ip, `/lunas?loker=${loker}`);
}

export async function testWemos(): Promise<boolean> {
  const res = await fetchWemos(loadSettings().wemos_ip, '/status');
  return !!res && res.ok;
}
