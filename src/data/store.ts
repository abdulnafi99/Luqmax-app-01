import type { Booking, BusinessConfig, Database, OwnerReview, Service, Session, User } from '../types';

export const STORAGE_KEY = 'luqmax_v1';
export const SESSION_KEY = STORAGE_KEY + 's';

export const CARS = ['Sedan / Hatchback', 'SUV / MPV', '4x4 / Large MPV'] as const;
export const METHODS = ['Hantar sendiri ke premis', 'Pickup by owner', 'Servis mobile di lokasi saya'] as const;

export const SERVICE_INFO: Record<
  string,
  { tagline: string; fit: string; durationLabel: string; defaultMins: number; items: string[] }
> = {
  S1: {
    tagline: 'Clean & Maintain',
    fit: 'Sesuai untuk kereta yang masih dalam keadaan baik. Refresh interior agar sentiasa nampak kemas dan segar.',
    durationLabel: '± 1 – 1.5 jam',
    defaultMins: 90,
    items: [
      'Interior vacuum',
      'Dashboard & console cleaning',
      'Door panel cleaning',
      'Cup holder & compartment cleaning',
      'Interior glass cleaning',
      'Basic plastic trim dressing',
      'Floor mat cleaning',
      'Final interior wipe-down',
      'Light interior fragrance',
    ],
  },
  S2: {
    tagline: 'Deep Clean',
    fit: 'Untuk interior yang sudah mula kotor dan perlukan pembersihan lebih mendalam.',
    durationLabel: '± 2 – 3 jam',
    defaultMins: 180,
    items: [
      'Everything in Essential Care',
      'Deep vacuum',
      'Deep cleaning dashboard & console',
      'Deep door panel cleaning',
      'Seat cleaning',
      'Carpet & floor cleaning',
      'Detail brush cleaning (celah-celah)',
      'Steam cleaning (selected areas)',
      'Stain spot treatment',
      'Odour treatment',
      'Premium interior finishing',
    ],
  },
  S3: {
    tagline: 'Steril & Detail',
    fit: 'Pilihan terbaik untuk interior yang betul-betul perlu reset. Bersih menyeluruh dari A-Z untuk hasil yang maksimum.',
    durationLabel: '± 3 – 5 jam',
    defaultMins: 300,
    items: [
      'Everything in Deluxe Detail',
      'Intensive vacuuming',
      'Deep seat cleaning',
      'Deep carpet & floor cleaning',
      'Headliner cleaning',
      'Steam cleaning (seluruh ruang sesuai)',
      'Deep cleaning air vents',
      'Deep cleaning buttons & switches',
      'Deep cleaning hard-to-reach areas',
      'Heavy stain treatment',
      'Odour elimination',
      'Interior trim rejuvenation',
      'Final quality inspection',
      'LUQMAX finishing touch',
    ],
  },
};

export function iso(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function uid(prefix: string): string {
  return prefix + Date.now().toString(36).slice(-5).toUpperCase() + Math.floor(Math.random() * 90 + 10);
}

export function mins(t: string): number {
  return +t.slice(0, 2) * 60 + +t.slice(3);
}

export function hm(m: number): string {
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

export function level(u: User): 'Platinum' | 'Gold' | 'Silver' {
  if (u.earned >= 800) return 'Platinum';
  if (u.earned >= 300) return 'Gold';
  return 'Silver';
}

export function defaultReviews(): OwnerReview[] {
  const today = new Date();
  const d1 = new Date(today);
  d1.setDate(today.getDate() - 2);
  const d2 = new Date(today);
  d2.setDate(today.getDate() - 5);
  const d3 = new Date(today);
  d3.setDate(today.getDate() - 9);

  return [
    {
      id: 'REV1',
      car: 'Toyota Alphard',
      pkg: 'Executive Finish',
      rating: 5,
      title: 'Reset penuh kabin MPV keluarga — bebas bau & kulat halus',
      comment:
        'Kereta masuk dengan kesan susu tumpah di karpet baris kedua dan bau hapak aircond. Kami buat deep extraction, steam menyeluruh serta rawatan headliner. Hasil akhir kabin terasa segar dan steril semula.',
      ownerName: 'Luqman',
      date: iso(d1),
      img: '',
      on: true,
    },
    {
      id: 'REV2',
      car: 'Honda Civic FC',
      pkg: 'Deluxe Detail',
      rating: 5,
      title: 'Kesan kopi lama pada kerusi fabrik berjaya dihilangkan',
      comment:
        'Pemilik mengadu tompok kopi pada kerusi pemandu sudah lebih sebulan. Selepas spot stain treatment dan cucian kusyen mendalam, warna fabrik kembali sekata tanpa meninggalkan bau lembap.',
      ownerName: 'Luqman',
      date: iso(d2),
      img: '',
      on: true,
    },
    {
      id: 'REV3',
      car: 'Perodua Myvi',
      pkg: 'Essential Care',
      rating: 5,
      title: 'Kemasan pantas 90 minit untuk kereta kegunaan harian',
      comment:
        'Keadaan interior masih baik tetapi penuh habuk halus di celah konsol, panel pintu dan floor mat. Pakej Essential Care memulihkan kemasan plastik trim dan memberi kesegaran ringan dalam kabin.',
      ownerName: 'Luqman',
      date: iso(d3),
      img: '',
      on: true,
    },
  ];
}

export function seed(): Database {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  if (!d.getDay()) d.setDate(d.getDate() + 1);

  const s = (id: string, name: string, desc: string, prices: [number, number, number], m: number): Service => ({
    id,
    name,
    desc,
    prices,
    mins: m,
    img: '',
    on: true,
  });

  return {
    users: [
      {
        id: 'U1',
        name: 'Pelanggan Demo',
        email: 'user@demo.com',
        phone: '0123456789',
        pass: '123456',
        photo: '',
        points: 250,
        earned: 400,
        hist: [{ d: iso(), t: 'Mata permulaan demo', p: 250 }],
        red: [],
      },
    ],
    services: [
      s(
        'S1',
        'Essential Care',
        'Clean & maintain: vacuum, dashboard, panel pintu, cermin dalam, floor mat dan pewangi ringan.',
        [80, 120, 140],
        90,
      ),
      s(
        'S2',
        'Deluxe Detail',
        'Deep clean: semua dalam Essential, cucian kusyen & karpet, steam kawasan terpilih, rawatan kotoran dan bau.',
        [150, 190, 250],
        180,
      ),
      s(
        'S3',
        'Executive Finish',
        'Steril & detail: semua dalam Deluxe, headliner, air vent, steam menyeluruh, penghapusan bau dan pemeriksaan akhir.',
        [280, 330, 380],
        300,
      ),
    ],
    addons: [
      ['Headliner Cleaning', 50],
      ['Seat Deep Clean', 40],
      ['Carpet Deep Clean', 30],
      ['Pet Hair Remover', 40],
      ['Odour Treatment', 30],
      ['Leather Clean & Conditioner', 50],
      ['Heavy Stain Remover', 50],
    ],
    rewards: [
      { id: 'R1', name: 'Baucar RM5', pts: 100 },
      { id: 'R2', name: 'Baucar RM10', pts: 200 },
      { id: 'R3', name: 'Baucar servis percuma', pts: 500 },
    ],
    bookings: [
      {
        id: 'LQ-DEMO1',
        uid: 'U1',
        cust: 'Pelanggan Demo',
        phone: '0123456789',
        sname: 'Deluxe Detail',
        car: CARS[0],
        addons: [],
        date: iso(d),
        time: '10:00',
        mins: 180,
        price: 150,
        status: 'Pending',
        notes: '',
        loc: 'Di premis',
      },
    ],
    reviews: defaultReviews(),
    cfg: {
      name: 'Luqmax Car Care',
      logo: '',
      contact: 'Taiping & kawasan sekitar',
      open: '09:00',
      close: '19:00',
      days: '1,2,3,4,5,6',
      slot: 60,
    },
  };
}

export function loadDb(): Database {
  const base = seed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Database>;
    return {
      ...base,
      ...parsed,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : base.reviews,
      cfg: { ...base.cfg, ...(parsed.cfg || {}) },
    };
  } catch {
    return base;
  }
}

export function saveDb(db: Database): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return true;
  } catch {
    return false;
  }
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(ses: Session, keep: boolean): void {
  const target = keep ? localStorage : sessionStorage;
  target.setItem(SESSION_KEY, JSON.stringify(ses));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function getSlots(
  date: string,
  dur: number,
  cfg: BusinessConfig,
  bookings: Booking[],
): Array<[string, boolean]> {
  const out: Array<[string, boolean]> = [];
  if (!date) return out;
  const allowedDays = cfg.days.split(',').map(Number);
  if (!allowedDays.includes(new Date(date + 'T00:00').getDay())) return out;
  const now = new Date();
  const nm = now.getHours() * 60 + now.getMinutes();
  for (let t = mins(cfg.open); t + dur <= mins(cfg.close); t += Number(cfg.slot)) {
    const busy =
      (date === iso() && t <= nm) ||
      bookings.some(
        (b) =>
          b.date === date &&
          b.status !== 'Cancelled' &&
          t < mins(b.time) + b.mins &&
          t + dur > mins(b.time),
      );
    out.push([hm(t), busy]);
  }
  return out;
}

export function readImg(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 500 / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = img.width * k;
      canvas.height = img.height * k;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    img.src = url;
  });
}
