import type { Settings } from './types';
import { loadSettings } from './store';

export {
  formatRupiah,
  formatKg,
  formatJam,
  formatTanggal,
  formatJadwalLabel,
  jadwalKurirBerikutnya,
  jamDiambilJadwal,
  hitungJadwal,
  expressTutup,
  hitungHarga,
  pad2,
} from './waktu';

export const loadSettingsSafe = (): Settings => loadSettings();
