import { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  MessageSquareQuote,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { iso, level, readImg, uid } from '../data/store';
import type {
  Booking,
  BookingStatus,
  BusinessConfig,
  Database,
  OwnerReview,
  Reward,
  Service,
  User,
} from '../types';
import { BookingCard, ConfirmModal, Modal, StarRating } from './Shared';

export function OverviewView({
  db,
  onOpenBookingDetail,
  onUpdateBookingStatus,
}: {
  db: Database;
  onOpenBookingDetail: (b: Booking) => void;
  onUpdateBookingStatus: (id: string, status: BookingStatus) => void;
}) {
  const totalSales = useMemo(
    () =>
      db.bookings
        .filter((b) => b.status === 'Completed')
        .reduce((sum, b) => sum + b.price, 0),
    [db.bookings],
  );
  const pendingCount = useMemo(
    () => db.bookings.filter((b) => b.status === 'Pending').length,
    [db.bookings],
  );
  const activeReviewCount = useMemo(
    () => db.reviews.filter((r) => r.on).length,
    [db.reviews],
  );

  const packageCounts = useMemo(() => {
    const map = new Map<string, number>();
    db.services.forEach((s) => map.set(s.name, 0));
    db.bookings.forEach((b) => {
      map.set(b.sname, (map.get(b.sname) || 0) + 1);
    });
    const entries = Array.from(map.entries());
    const max = Math.max(1, ...entries.map(([, c]) => c));
    return { entries, max };
  }, [db.services, db.bookings]);

  const recentBookings = useMemo(
    () =>
      db.bookings
        .slice()
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
        .slice(0, 5),
    [db.bookings],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white">Ringkasan Operasi</h1>
        <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
          Pantau tempahan masuk, jualan selesai, pelanggan berdaftar, dan review owner.
        </p>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel p-4">
          <p className="text-xs text-[#9cb6df]">Jumlah tempahan</p>
          <p className="mt-1 text-2xl font-extrabold text-white tabular-nums">{db.bookings.length}</p>
        </div>
        <div className="glass-panel p-4">
          <p className="text-xs text-[#9cb6df]">Menunggu pengesahan</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-300 tabular-nums">{pendingCount}</p>
        </div>
        <div className="glass-panel p-4">
          <p className="text-xs text-[#9cb6df]">Jualan selesai</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-300 tabular-nums">RM{totalSales}</p>
        </div>
        <div className="glass-panel p-4">
          <p className="text-xs text-[#9cb6df]">Review Owner aktif</p>
          <p className="mt-1 text-2xl font-extrabold text-[#96d2ff] tabular-nums">{activeReviewCount}</p>
        </div>
      </section>

      <section className="glass-panel p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-bold text-white">Pecahan tempahan mengikut pakej</h2>
        <div className="space-y-2.5">
          {packageCounts.entries.map(([name, count]) => (
            <div key={name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#c8dcff] font-medium">{name}</span>
                <span className="text-white font-bold tabular-nums">{count}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2e7bff] to-[#67b4ff]"
                  style={{ width: `${Math.round((count / packageCounts.max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">Tempahan terkini</h2>
        <div className="space-y-3">
          {recentBookings.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              isAdmin
              onOpenDetail={onOpenBookingDetail}
              onUpdateStatus={onUpdateBookingStatus}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export function BookingsView({
  db,
  onOpenBookingDetail,
  onUpdateBookingStatus,
}: {
  db: Database;
  onOpenBookingDetail: (b: Booking) => void;
  onUpdateBookingStatus: (id: string, status: BookingStatus) => void;
}) {
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Semua');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.bookings
      .filter((b) => {
        if (statusFilter !== 'Semua' && b.status !== statusFilter) return false;
        if (dateFilter && b.date !== dateFilter) return false;
        if (
          q &&
          !`${b.id} ${b.cust} ${b.phone} ${b.sname} ${b.car}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .slice()
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  }, [db.bookings, query, dateFilter, statusFilter]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white">Pengurusan Tempahan</h1>
        <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
          Sahkan, tolak, atau tandakan selesai untuk mengkreditkan mata ganjaran pelanggan.
        </p>
      </div>

      <div className="glass-panel p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari ID, nama, telefon..."
            className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 pl-9 pr-3 text-xs text-white"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-xs text-white tabular-nums"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#071326] px-3 text-xs text-white"
        >
          <option value="Semua">Semua status</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel p-6 text-center text-sm text-[#9cb6df]">
          Tiada tempahan sepadan dengan penapis.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              isAdmin
              onOpenDetail={onOpenBookingDetail}
              onUpdateStatus={onUpdateBookingStatus}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CustomersView({
  db,
  onAdjustPoints,
  onNotify,
}: {
  db: Database;
  onAdjustPoints: (uid: string, delta: number, reason: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pointsModalUser, setPointsModalUser] = useState<User | null>(null);
  const [delta, setDelta] = useState('50');
  const [reason, setReason] = useState('Pelarasan mata oleh admin');

  const handleApplyPoints = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pointsModalUser) return;
    const val = Number(delta);
    if (!Number.isFinite(val) || val === 0) {
      onNotify('Masukkan jumlah mata yang sah (bukan 0).');
      return;
    }
    onAdjustPoints(pointsModalUser.id, val, reason.trim() || 'Pelarasan admin');
    setPointsModalUser(null);
    onNotify('Mata pelanggan berjaya dikemas kini.');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white">Pelanggan Berdaftar</h1>
        <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
          Semak profil pelanggan, sejarah tempahan, dan laraskan mata ganjaran.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {db.users.map((u) => {
          const count = db.bookings.filter((b) => b.uid === u.id).length;
          return (
            <div key={u.id} className="glass-panel p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-white text-sm truncate">{u.name}</h3>
                    <p className="text-xs text-[#9cb6df] truncate">{u.email}</p>
                    <p className="text-xs text-[#c8dcff] tabular-nums mt-0.5">{u.phone}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold text-[#96d2ff]">{level(u)}</p>
                    <p className="text-sm font-bold text-white tabular-nums">{u.points} mata</p>
                  </div>
                </div>
              </div>
              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="text-[#9cb6df] tabular-nums">{count} tempahan</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUser(u)}
                    className="min-h-[36px] px-3 rounded-lg border border-white/15 bg-white/5 text-white font-semibold cursor-pointer"
                  >
                    Butiran
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDelta('50');
                      setReason('Pelarasan mata oleh admin');
                      setPointsModalUser(u);
                    }}
                    className="min-h-[36px] px-3 rounded-lg bg-[#2e7bff]/20 border border-[#67b4ff]/40 text-[#96d2ff] font-semibold cursor-pointer"
                  >
                    Laras mata
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={!!selectedUser}
        title={selectedUser ? `Profil ${selectedUser.name}` : ''}
        onClose={() => setSelectedUser(null)}
      >
        {selectedUser ? (
          <div className="space-y-3 text-xs text-[#c8dcff]">
            <p>ID Ahli: <span className="font-mono text-[#96d2ff]">LQM-{selectedUser.id}</span></p>
            <p>Emel: {selectedUser.email} · Telefon: {selectedUser.phone}</p>
            <p className="tabular-nums">Baki mata: {selectedUser.points} · Terkumpul: {selectedUser.earned}</p>
            <div className="pt-2 border-t border-white/10">
              <p className="font-bold text-white mb-1.5">Sejarah mata terkini</p>
              {selectedUser.hist.slice(0, 6).map((h, i) => (
                <div key={i} className="flex justify-between py-1">
                  <span>{h.t} ({h.d})</span>
                  <span className="font-bold tabular-nums">{h.p >= 0 ? `+${h.p}` : h.p}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={!!pointsModalUser}
        title={pointsModalUser ? `Laras mata — ${pointsModalUser.name}` : ''}
        onClose={() => setPointsModalUser(null)}
      >
        <form onSubmit={handleApplyPoints} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">
              Jumlah mata (contoh: 50 atau -50)
            </label>
            <input
              type="number"
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white tabular-nums"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Sebab</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPointsModalUser(null)}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-semibold text-white cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ServicesView({
  db,
  onSaveService,
  onDeleteService,
  onToggleService,
  onNotify,
}: {
  db: Database;
  onSaveService: (srv: Service, isEdit: boolean) => void;
  onDeleteService: (id: string) => void;
  onToggleService: (id: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [p1, setP1] = useState('80');
  const [p2, setP2] = useState('120');
  const [p3, setP3] = useState('140');
  const [minsVal, setMinsVal] = useState('90');
  const [img, setImg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setDesc('');
    setP1('80');
    setP2('120');
    setP3('140');
    setMinsVal('90');
    setImg('');
    setModalOpen(true);
  };

  const openEdit = (s: Service) => {
    setEditingId(s.id);
    setName(s.name);
    setDesc(s.desc);
    setP1(String(s.prices[0]));
    setP2(String(s.prices[1]));
    setP3(String(s.prices[2]));
    setMinsVal(String(s.mins));
    setImg(s.img);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !desc.trim()) {
      onNotify('Nama dan penerangan pakej diperlukan.');
      return;
    }
    const existing = editingId ? db.services.find((s) => s.id === editingId) : undefined;
    const srv: Service = {
      id: editingId || uid('S'),
      name: name.trim(),
      desc: desc.trim(),
      prices: [Number(p1) || 0, Number(p2) || 0, Number(p3) || 0],
      mins: Math.max(30, Number(minsVal) || 60),
      img,
      on: existing ? existing.on : true,
    };
    onSaveService(srv, Boolean(editingId));
    setModalOpen(false);
    onNotify(editingId ? 'Servis dikemas kini.' : 'Servis baharu ditambah.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">Pakej Servis</h1>
          <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
            Urus senarai pakej penjagaan kereta, harga mengikut saiz, dan status aktif.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" />
          Tambah servis
        </button>
      </div>

      <div className="space-y-3">
        {db.services.map((s) => (
          <div key={s.id} className="glass-panel p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              {s.img ? (
                <img src={s.img} alt={s.name} className="h-14 w-14 rounded-xl object-cover border border-white/15 shrink-0" />
              ) : null}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white text-sm sm:text-base">{s.name}</h3>
                  <span className={`text-xs font-semibold ${s.on ? 'text-emerald-300' : 'text-white/40'}`}>
                    · {s.on ? 'Aktif' : 'Disembunyi'}
                  </span>
                </div>
                <p className="text-xs text-[#c8dcff] mt-0.5">{s.desc}</p>
                <p className="text-xs text-[#96d2ff] tabular-nums mt-1">
                  RM{s.prices[0]} / RM{s.prices[1]} / RM{s.prices[2]} · {s.mins} min
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleService(s.id)}
                className="min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer"
              >
                {s.on ? 'Nyahaktif' : 'Aktifkan'}
              </button>
              <button
                type="button"
                onClick={() => openEdit(s)}
                className="min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(s)}
                className="min-h-[38px] px-3 rounded-lg border border-rose-400/40 bg-rose-500/15 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                Padam
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit pakej servis' : 'Tambah pakej servis'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Nama pakej</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Penerangan</label>
            <textarea
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/30 p-3 text-sm text-white"
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#c8dcff] mb-1">Sedan (RM)</label>
              <input
                type="number"
                value={p1}
                onChange={(e) => setP1(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#c8dcff] mb-1">SUV/MPV (RM)</label>
              <input
                type="number"
                value={p2}
                onChange={(e) => setP2(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#c8dcff] mb-1">4x4 (RM)</label>
              <input
                type="number"
                value={p3}
                onChange={(e) => setP3(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Durasi (minit)</label>
            <input
              type="number"
              value={minsVal}
              onChange={(e) => setMinsVal(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Gambar pakej (pilihan)</label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setImg(await readImg(f));
              }}
              className="block w-full text-xs text-[#c8dcff]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-semibold text-white cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        title="Padam pakej servis"
        message={deleteTarget ? `Adakah anda pasti mahu memadam ${deleteTarget.name}?` : ''}
        confirmLabel="Padam"
        danger
        onConfirm={() => {
          if (deleteTarget) onDeleteService(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function ReviewsView({
  db,
  onSaveReview,
  onToggleReview,
  onDeleteReview,
  onNotify,
}: {
  db: Database;
  onSaveReview: (rev: OwnerReview, isEdit: boolean) => void;
  onToggleReview: (id: string) => void;
  onDeleteReview: (id: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [car, setCar] = useState('');
  const [pkg, setPkg] = useState(db.services[0]?.name || 'Essential Care');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [ownerName, setOwnerName] = useState('Luqman');
  const [date, setDate] = useState(iso());
  const [img, setImg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<OwnerReview | null>(null);

  const openAdd = () => {
    setEditingId(null);
    setCar('');
    setPkg(db.services[0]?.name || 'Essential Care');
    setRating(5);
    setTitle('');
    setComment('');
    setOwnerName('Luqman');
    setDate(iso());
    setImg('');
    setModalOpen(true);
  };

  const openEdit = (r: OwnerReview) => {
    setEditingId(r.id);
    setCar(r.car);
    setPkg(r.pkg);
    setRating(r.rating);
    setTitle(r.title);
    setComment(r.comment);
    setOwnerName(r.ownerName);
    setDate(r.date);
    setImg(r.img);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!car.trim() || !title.trim() || !comment.trim() || !ownerName.trim()) {
      onNotify('Sila lengkapkan model kereta, tajuk, ulasan, dan nama owner.');
      return;
    }
    const existing = editingId ? db.reviews.find((r) => r.id === editingId) : undefined;
    const rev: OwnerReview = {
      id: editingId || uid('REV'),
      car: car.trim(),
      pkg,
      rating,
      title: title.trim(),
      comment: comment.trim(),
      ownerName: ownerName.trim(),
      date: date || iso(),
      img,
      on: existing ? existing.on : true,
    };
    onSaveReview(rev, Boolean(editingId));
    setModalOpen(false);
    onNotify(editingId ? 'Review owner dikemas kini.' : 'Review owner baharu diterbitkan di Home.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
            <MessageSquareQuote className="h-5 w-5 text-[#96d2ff]" aria-hidden="true" />
            Review by Owner
          </h1>
          <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
            Tambah atau urus catatan review daripada pemilik yang dipaparkan di bahagian Home pelanggan.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" />
          Tambah review owner
        </button>
      </div>

      {db.reviews.length === 0 ? (
        <div className="glass-panel p-6 text-center text-sm text-[#9cb6df]">
          Belum ada review owner. Klik &ldquo;Tambah review owner&rdquo; untuk menerbitkan ulasan pertama.
        </div>
      ) : (
        <div className="space-y-3">
          {db.reviews.map((rev) => (
            <div key={rev.id} className="glass-panel p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                {rev.img ? (
                  <img
                    src={rev.img}
                    alt={rev.car}
                    className="h-16 w-20 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                ) : null}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#96d2ff]">{rev.car} · {rev.pkg}</span>
                    <StarRating rating={rev.rating} />
                    <span className={`font-semibold ${rev.on ? 'text-emerald-300' : 'text-white/40'}`}>
                      · {rev.on ? 'Dipaparkan di Home' : 'Disembunyikan'}
                    </span>
                  </div>
                  <h3 className="mt-1 font-bold text-white text-sm sm:text-base">{rev.title}</h3>
                  <p className="mt-1 text-xs text-[#c8dcff] leading-relaxed">{rev.comment}</p>
                  <p className="mt-1.5 text-[11px] text-[#9cb6df] tabular-nums">
                    Oleh {rev.ownerName} · {rev.date}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleReview(rev.id)}
                  className="min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer inline-flex items-center gap-1.5"
                >
                  {rev.on ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {rev.on ? 'Sembunyi' : 'Papar'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(rev)}
                  className="min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(rev)}
                  className="min-h-[38px] px-3 rounded-lg border border-rose-400/40 bg-rose-500/15 text-xs font-semibold text-rose-200 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Padam
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Review by Owner' : 'Tambah Review by Owner'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Model kereta</label>
              <input
                type="text"
                value={car}
                onChange={(e) => setCar(e.target.value)}
                placeholder="Contoh: Proton X70"
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Pakej</label>
              <select
                value={pkg}
                onChange={(e) => setPkg(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#071326] px-3 text-sm text-white"
              >
                {db.services.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Penilaian hasil</label>
              <div className="flex items-center gap-1.5 min-h-[42px]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} bintang`}
                    className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating ? 'fill-[#fbbf24] text-[#fbbf24]' : 'text-white/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Tarikh</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Tajuk ringkas review</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pembersihan penuh kerusi kulit & bau hapak hilang"
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Ulasan Owner</label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Terangkan keadaan asal kenderaan, teknik pembersihan, dan hasil akhir..."
              className="w-full rounded-xl border border-white/15 bg-black/30 p-3 text-sm text-white"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Nama Owner</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Gambar hasil (pilihan)</label>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setImg(await readImg(f));
                }}
                className="block w-full text-xs text-[#c8dcff] pt-2"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-semibold text-white cursor-pointer"
            >
              Simpan review
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        title="Padam review owner"
        message={deleteTarget ? `Padam ulasan "${deleteTarget.title}"?` : ''}
        confirmLabel="Padam"
        danger
        onConfirm={() => {
          if (deleteTarget) onDeleteReview(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function RewardsAdminView({
  db,
  onSaveReward,
  onDeleteReward,
  onNotify,
}: {
  db: Database;
  onSaveReward: (rw: Reward, isEdit: boolean) => void;
  onDeleteReward: (id: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [pts, setPts] = useState('100');
  const [deleteTarget, setDeleteTarget] = useState<Reward | null>(null);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setPts('100');
    setModalOpen(true);
  };

  const openEdit = (rw: Reward) => {
    setEditingId(rw.id);
    setName(rw.name);
    setPts(String(rw.pts));
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onNotify('Nama ganjaran diperlukan.');
      return;
    }
    const rw: Reward = {
      id: editingId || uid('R'),
      name: name.trim(),
      pts: Math.max(10, Number(pts) || 100),
    };
    onSaveReward(rw, Boolean(editingId));
    setModalOpen(false);
    onNotify(editingId ? 'Ganjaran dikemas kini.' : 'Ganjaran baharu ditambah.');
  };

  const allRedemptions = useMemo(
    () =>
      db.redemptions.length > 0
        ? db.redemptions.map((r) => ({ ...r, userName: r.userName || 'Pelanggan' }))
        : db.users.flatMap((u) => u.red.map((r) => ({ ...r, userName: u.name }))),
    [db.redemptions, db.users],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">Pengurusan Ganjaran</h1>
          <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
            Tetapkan baucar ganjaran dan pantau penebusan pelanggan.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" />
          Tambah ganjaran
        </button>
      </div>

      <div className="space-y-2.5">
        {db.rewards.map((rw) => (
          <div key={rw.id} className="glass-panel p-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-white text-sm">{rw.name}</h3>
              <p className="text-xs text-[#96d2ff] tabular-nums">{rw.pts} mata</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openEdit(rw)}
                className="min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(rw)}
                className="min-h-[38px] px-3 rounded-lg border border-rose-400/40 bg-rose-500/15 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                Padam
              </button>
            </div>
          </div>
        ))}
      </div>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-white">Rekod penebusan pelanggan</h2>
        {allRedemptions.length === 0 ? (
          <div className="glass-panel p-5 text-xs text-[#9cb6df]">Belum ada penebusan dibuat.</div>
        ) : (
          <div className="glass-panel divide-y divide-white/10">
            {allRedemptions.map((r, i) => (
              <div key={`${r.code}-${i}`} className="p-3.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-white">{r.userName} — {r.n}</p>
                  <p className="text-[#9cb6df] tabular-nums">{r.d}</p>
                </div>
                <span className="font-mono font-bold text-[#96d2ff] tabular-nums">{r.code}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit ganjaran' : 'Tambah ganjaran'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Nama ganjaran</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Mata diperlukan</label>
            <input
              type="number"
              value={pts}
              onChange={(e) => setPts(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-semibold text-white cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        title="Padam ganjaran"
        message={deleteTarget ? `Padam ganjaran "${deleteTarget.name}"?` : ''}
        confirmLabel="Padam"
        danger
        onConfirm={() => {
          if (deleteTarget) onDeleteReward(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function SettingsView({
  cfg,
  onSaveCfg,
  onRestoreCatalogDefaults,
  onGrantAdmin,
  pendingAdmin,
  onNotify,
}: {
  cfg: BusinessConfig;
  onSaveCfg: (next: BusinessConfig) => void;
  onRestoreCatalogDefaults: () => void;
  onGrantAdmin: (uid: string, email: string) => Promise<void>;
  pendingAdmin: { uid: string; email: string } | null;
  onNotify: (msg: string) => void;
}) {
  const [form, setForm] = useState<BusinessConfig>(cfg);
  const [resetOpen, setResetOpen] = useState(false);
  const [adminUidInput, setAdminUidInput] = useState('');
  const [adminEmailInput, setAdminEmailInput] = useState('admin@luqmax.app');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onNotify('Nama perniagaan diperlukan.');
      return;
    }
    onSaveCfg(form);
    onNotify('Tetapan bengkel disimpan.');
  };

  const handleGrantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUidInput.trim() || !adminEmailInput.trim()) {
      onNotify('Sila masukkan UID dan emel admin.');
      return;
    }
    await onGrantAdmin(adminUidInput.trim(), adminEmailInput.trim().toLowerCase());
    setAdminUidInput('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white">Tetapan Bengkel</h1>
        <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
          Kemas kini nama jenama, waktu operasi, hari bekerja, logo, dan akses admin.
        </p>
      </div>

      {pendingAdmin ? (
        <div className="glass-panel p-4 border-[#67b4ff]/40 bg-[#2e7bff]/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <p className="font-bold text-white">Permintaan Pengaktifan Admin</p>
            <p className="text-[#c8dcff]">
              Akaun <span className="font-mono text-[#96d2ff]">{pendingAdmin.email}</span> (UID:{' '}
              <span className="font-mono">{pendingAdmin.uid}</span>) menunggu kelulusan akses admin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onGrantAdmin(pendingAdmin.uid, pendingAdmin.email)}
            className="min-h-[40px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white cursor-pointer shrink-0"
          >
            Luluskan Admin Ini
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="glass-panel p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Nama perniagaan</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Lokasi / Hubungi</label>
            <input
              type="text"
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Waktu buka</label>
            <input
              type="time"
              value={form.open}
              onChange={(e) => setForm({ ...form, open: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Waktu tutup</label>
            <input
              type="time"
              value={form.close}
              onChange={(e) => setForm({ ...form, close: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Hari beroperasi (0=Ahad..6=Sabtu)</label>
            <input
              type="text"
              value={form.days}
              onChange={(e) => setForm({ ...form, days: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Sela slot (minit)</label>
            <input
              type="number"
              value={form.slot}
              onChange={(e) => setForm({ ...form, slot: Math.max(15, Number(e.target.value) || 60) })}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white tabular-nums"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Logo bengkel (pilihan)</label>
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setForm({ ...form, logo: await readImg(f) });
            }}
            className="block w-full text-xs text-[#c8dcff]"
          />
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="min-h-[42px] px-4 rounded-xl border border-amber-400/40 bg-amber-500/15 text-xs font-semibold text-amber-200 cursor-pointer inline-flex items-center gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Pulih katalog lalai
          </button>
          <button
            type="submit"
            className="min-h-[42px] px-5 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white cursor-pointer"
          >
            Simpan tetapan
          </button>
        </div>
      </form>

      <form onSubmit={handleGrantSubmit} className="glass-panel p-5 space-y-3.5">
        <div>
          <h2 className="text-sm font-bold text-white">Tambah Akses Admin Baharu</h2>
          <p className="text-xs text-[#9cb6df] mt-0.5">
            Masukkan Firebase Auth UID akaun admin (contoh: UID bagi admin@luqmax.app) untuk memberi akses pengurusan.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Firebase UID</label>
            <input
              type="text"
              value={adminUidInput}
              onChange={(e) => setAdminUidInput(e.target.value)}
              placeholder="Contoh: xYz123AbC..."
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white font-mono"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Emel Admin</label>
            <input
              type="email"
              value={adminEmailInput}
              onChange={(e) => setAdminEmailInput(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
              required
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-xl border border-[#67b4ff]/40 bg-[#2e7bff]/20 text-xs font-semibold text-[#96d2ff] cursor-pointer"
          >
            Beri Akses Admin
          </button>
        </div>
      </form>

      <ConfirmModal
        open={resetOpen}
        title="Pulih katalog & tetapan lalai"
        message="Pakej servis, ganjaran, dan tetapan bengkel akan dipulihkan ke tetapan lalai Luqmax Car Care (akaun pelanggan & rekod tempahan kekal selamat). Teruskan?"
        confirmLabel="Pulih sekarang"
        danger
        onConfirm={() => {
          setResetOpen(false);
          onRestoreCatalogDefaults();
        }}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
