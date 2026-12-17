import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Bell,
  Calendar,
  Camera,
  Car,
  Check,
  ChevronRight,
  Clock,
  Gift,
  KeyRound,
  LogOut,
  MapPin,
  MessageSquareQuote,
  Pencil,
  Phone,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  CARS,
  METHODS,
  SERVICE_INFO,
  getSlots,
  iso,
  level,
  readImg,
  uid,
} from '../data/store';
import type {
  Booking,
  BookingDraft,
  BookingStatus,
  Database,
  OwnerReview,
  Reward,
  Service,
  User,
  UserTab,
} from '../types';
import { BookingCard, ConfirmModal, Logo, Modal, StarRating } from './Shared';
import { PWAInstallButton } from './PWAComponents';

export function HomeView({
  db,
  user,
  onNavigate,
  onSelectPackageForBooking,
  onOpenBookingDetail,
  onUpdateBookingStatus,
}: {
  db: Database;
  user: User;
  onNavigate: (tab: UserTab) => void;
  onSelectPackageForBooking: (serviceName: string) => void;
  onOpenBookingDetail: (b: Booking) => void;
  onUpdateBookingStatus: (id: string, status: BookingStatus) => void;
}) {
  const [posterFailed, setPosterFailed] = useState(false);
  const [pkgFilter, setPkgFilter] = useState<string>('Semua');
  const [activeReview, setActiveReview] = useState<OwnerReview | null>(null);

  const userBookings = useMemo(
    () =>
      db.bookings
        .filter((b) => b.uid === user.id)
        .slice()
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    [db.bookings, user.id],
  );

  const upcomingCount = useMemo(
    () =>
      userBookings.filter((b) => b.status === 'Pending' || b.status === 'Approved').length,
    [userBookings],
  );

  const activeReviews = useMemo(
    () =>
      db.reviews
        .filter((r) => r.on)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.reviews],
  );

  const pkgOptions = useMemo(() => {
    const names = new Set<string>(['Semua']);
    db.services.filter((s) => s.on).forEach((s) => names.add(s.name));
    activeReviews.forEach((r) => names.add(r.pkg));
    return Array.from(names);
  }, [db.services, activeReviews]);

  const filteredReviews = useMemo(() => {
    if (pkgFilter === 'Semua') return activeReviews;
    return activeReviews.filter((r) => r.pkg === pkgFilter);
  }, [activeReviews, pkgFilter]);

  const avgRating = useMemo(() => {
    if (!activeReviews.length) return 0;
    const sum = activeReviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / activeReviews.length;
  }, [activeReviews]);

  const tier = level(user);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <Logo cfg={db.cfg} />
        <div className="flex items-center gap-3">
          <PWAInstallButton compact />
          <div className="text-right">
            <p className="text-xs font-semibold text-[#96d2ff] uppercase tracking-wider">
              Ahli {tier}
            </p>
            <p className="text-xs text-[#9cb6df] tabular-nums">{user.points} mata</p>
          </div>
        </div>
      </header>

      <div>
        <p className="text-sm text-[#9cb6df]">
          Hai, <span className="text-white font-semibold">{user.name}</span>
        </p>
      </div>

      <section className="glass-panel p-5 sm:p-6 bg-gradient-to-br from-[#2e7bff]/15 via-transparent to-transparent border-[#67b4ff]/25">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#96d2ff]">
              Penjagaan Dalaman Premium
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              More than just clean.
            </h1>
            <p className="mt-1.5 text-sm text-[#c8dcff] max-w-lg">
              Tempah slot rawatan kabin anda di {db.cfg.contact} dengan servis di premis, pickup, atau terus ke lokasi anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('booking')}
            className="min-h-[46px] px-5 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-sm font-bold text-white shadow-lg shadow-[#2e7bff]/30 hover:brightness-110 transition cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            Tempah sekarang
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="glass-panel overflow-hidden">
        {!posterFailed ? (
          <img
            src="/poster.jpg"
            alt={`${db.cfg.name} — Senarai pakej penjagaan dalaman kereta`}
            referrerPolicy="no-referrer"
            onError={() => setPosterFailed(true)}
            className="w-full max-h-[340px] object-cover object-center"
          />
        ) : (
          <div className="p-6 bg-gradient-to-br from-[#0e2347] to-[#061124] text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#96d2ff]">
              {db.cfg.name}
            </p>
            <p className="mt-1 text-lg font-bold text-white">
              Essential Care · Deluxe Detail · Executive Finish
            </p>
            <p className="mt-1 text-xs text-[#9cb6df]">
              Dari RM80 · Penjagaan dalaman profesional di {db.cfg.contact}
            </p>
          </div>
        )}
      </section>

      <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="glass-panel p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-[#9cb6df]">Jumlah tempahan</p>
          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-white tabular-nums">
            {userBookings.length}
          </p>
        </div>
        <div className="glass-panel p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-[#9cb6df]">Mata ganjaran</p>
          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#96d2ff] tabular-nums">
            {user.points}
          </p>
        </div>
        <div className="glass-panel p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-[#9cb6df]">Akan datang</p>
          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-white tabular-nums">
            {upcomingCount}
          </p>
        </div>
      </section>

      {/* Review by Owner */}
      <section aria-labelledby="owner-reviews-heading" className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <MessageSquareQuote className="h-4 w-4 text-[#96d2ff]" aria-hidden="true" />
              <h2
                id="owner-reviews-heading"
                className="text-base sm:text-lg font-bold text-white"
              >
                Review by Owner
              </h2>
            </div>
            <p className="text-xs text-[#9cb6df] mt-0.5">
              Catatan hasil kerja sebenar & pemeriksaan kualiti terus daripada pemilik bengkel.
            </p>
          </div>
          {activeReviews.length > 0 ? (
            <div className="flex items-center gap-2">
              <StarRating rating={avgRating} size="sm" showNumeric />
              <span className="text-xs text-[#9cb6df] tabular-nums">
                · {activeReviews.length} ulasan
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {pkgOptions.map((pkg) => {
            const selected = pkgFilter === pkg;
            return (
              <button
                key={pkg}
                type="button"
                onClick={() => setPkgFilter(pkg)}
                className={`relative min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  selected
                    ? 'border-[#67b4ff] text-white'
                    : 'bg-white/5 border-white/15 text-[#c8dcff] hover:bg-white/10'
                }`}
              >
                {selected ? (
                  <motion.span
                    layoutId="review-pkg-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-[11px] bg-[#2e7bff] shadow shadow-[#2e7bff]/30"
                  />
                ) : null}
                <span className="relative z-10">{pkg}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="popLayout">
          {filteredReviews.length === 0 ? (
            <motion.div
              key="reviews-empty"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="glass-panel p-5 text-center text-sm text-[#9cb6df]"
            >
              Tiada review owner untuk pakej ini buat masa sekarang.
            </motion.div>
          ) : (
            <motion.div
              key="reviews-grid"
              layout
              className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
            >
              <AnimatePresence mode="popLayout">
                {filteredReviews.map((rev) => (
                  <motion.article
                    key={rev.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={{ y: -2 }}
                    className="glass-panel p-4 flex flex-col justify-between gap-3 hover:border-[#67b4ff]/40 transition-colors"
                  >
                    <div>
                      {rev.img ? (
                        <img
                          src={rev.img}
                          alt={`${rev.car} — ${rev.pkg}`}
                          className="w-full h-36 object-cover rounded-xl mb-3 border border-white/10"
                        />
                      ) : null}

                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[#96d2ff] font-semibold truncate">
                          {rev.car} <span className="text-white/40">·</span> {rev.pkg}
                        </p>
                        <StarRating rating={rev.rating} />
                      </div>

                      <h3 className="mt-1.5 font-bold text-sm text-white leading-snug">
                        {rev.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#c8dcff] leading-relaxed line-clamp-3">
                        {rev.comment}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#9cb6df] truncate">
                        Oleh <span className="text-white font-semibold">{rev.ownerName}</span> · Owner ·{' '}
                        <span className="tabular-nums">{rev.date}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveReview(rev)}
                        className="text-[#96d2ff] font-semibold hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        Baca lanjut
                      </button>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-white">Aktiviti terkini</h2>
          {userBookings.length > 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-semibold text-[#96d2ff] hover:underline cursor-pointer"
            >
              Lihat semua
            </button>
          ) : null}
        </div>

        {userBookings.length === 0 ? (
          <div className="glass-panel p-6 text-center">
            <p className="text-sm text-[#c8dcff]">Belum ada rekod tempahan.</p>
            <button
              type="button"
              onClick={() => onNavigate('booking')}
              className="mt-3 min-h-[42px] px-4 rounded-xl bg-[#2e7bff]/20 border border-[#67b4ff]/40 text-xs font-semibold text-[#96d2ff] hover:bg-[#2e7bff]/30 transition cursor-pointer"
            >
              Buat tempahan pertama
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {userBookings.slice(0, 4).map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                onOpenDetail={onOpenBookingDetail}
                onUpdateStatus={onUpdateBookingStatus}
              />
            ))}
          </div>
        )}
      </section>

      <Modal
        open={!!activeReview}
        title={activeReview ? activeReview.title : ''}
        onClose={() => setActiveReview(null)}
      >
        {activeReview ? (
          <div className="space-y-4">
            {activeReview.img ? (
              <img
                src={activeReview.img}
                alt={`${activeReview.car} — ${activeReview.pkg}`}
                className="w-full max-h-60 object-cover rounded-xl border border-white/10"
              />
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#96d2ff]">
                {activeReview.car} · {activeReview.pkg}
              </span>
              <StarRating rating={activeReview.rating} size="md" showNumeric />
            </div>
            <p className="text-sm text-[#c8dcff] leading-relaxed whitespace-pre-line">
              {activeReview.comment}
            </p>
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#9cb6df]">
                Ditulis oleh <span className="text-white font-semibold">{activeReview.ownerName}</span> (Owner) ·{' '}
                <span className="tabular-nums">{activeReview.date}</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  const pkgName = activeReview.pkg;
                  setActiveReview(null);
                  onSelectPackageForBooking(pkgName);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white shadow-lg shadow-[#2e7bff]/30 hover:brightness-110 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Tempah pakej ini
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export function BookingView({
  db,
  user,
  draft,
  onChangeDraft,
  onSubmitBooking,
  onNotify,
}: {
  db: Database;
  user: User;
  draft: BookingDraft;
  onChangeDraft: (next: BookingDraft) => void;
  onSubmitBooking: (b: Booking) => void;
  onNotify: (msg: string) => void;
}) {
  const activeServices = useMemo(() => db.services.filter((s) => s.on), [db.services]);
  const carIdx = draft.car ?? 0;
  const selectedService: Service | undefined =
    activeServices.find((s) => s.id === draft.sid) || activeServices[0];
  const selectedAddons = draft.addons || [];
  const selectedDate = draft.date || iso();
  const selectedTime = draft.time || '';
  const custName = draft.cust ?? user.name;
  const custPhone = draft.phone ?? user.phone;
  const methodIdx = draft.method ?? 0;
  const locText = draft.loc ?? '';
  const notesText = draft.notes ?? '';
  const photos =
    draft.photos && draft.photos.length === 4 ? draft.photos : ['', '', '', ''];
  const uploadedPhotoCount = photos.filter(Boolean).length;

  const [detailService, setDetailService] = useState<Service | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const slots = useMemo(
    () =>
      selectedService
        ? getSlots(
            selectedDate,
            selectedService.mins,
            db.cfg,
            db.bookedSlots.length > 0 ? db.bookedSlots : db.bookings,
          )
        : [],
    [selectedDate, selectedService, db.cfg, db.bookedSlots, db.bookings],
  );

  const addonTotal = useMemo(
    () =>
      selectedAddons.reduce((sum, idx) => sum + (db.addons[idx]?.[1] || 0), 0),
    [selectedAddons, db.addons],
  );

  const totalPrice = (selectedService?.prices[carIdx] || 0) + addonTotal;

  const toggleAddon = (idx: number) => {
    const exists = selectedAddons.includes(idx);
    const next = exists
      ? selectedAddons.filter((i) => i !== idx)
      : [...selectedAddons, idx];
    onChangeDraft({ ...draft, addons: next });
  };

  const handlePhotoSelect = async (slotIdx: number, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, 4);
    const next = [...photos];
    let target = slotIdx;
    for (const file of files) {
      const encoded = await readImg(file);
      if (!encoded) continue;
      if (target < 4 && !next[target]) {
        next[target] = encoded;
      } else if (files.length === 1) {
        next[slotIdx] = encoded;
      } else {
        const emptyIdx = next.findIndex((p) => !p);
        if (emptyIdx !== -1) next[emptyIdx] = encoded;
      }
      target++;
    }
    onChangeDraft({ ...draft, photos: next });
  };

  const handleRemovePhoto = (slotIdx: number) => {
    const next = [...photos];
    next[slotIdx] = '';
    onChangeDraft({ ...draft, photos: next });
  };

  const handleReviewBeforeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) {
      onNotify('Tiada pakej servis aktif.');
      return;
    }
    if (!selectedDate || !selectedTime) {
      onNotify('Sila pilih tarikh dan slot masa yang tersedia.');
      return;
    }
    const stillValid = slots.find(([t, busy]) => t === selectedTime && !busy);
    if (!stillValid) {
      onNotify('Slot masa dipilih tidak lagi tersedia. Sila pilih slot lain.');
      return;
    }
    if (!custName.trim() || !custPhone.trim()) {
      onNotify('Sila lengkapkan nama dan nombor telefon.');
      return;
    }
    if (methodIdx > 0 && !locText.trim()) {
      onNotify('Sila masukkan alamat pickup atau lokasi servis mobile.');
      return;
    }
    if (uploadedPhotoCount < 4) {
      onNotify(`Sila muat naik 4 gambar seat dan keadaan dalam kereta (${uploadedPhotoCount}/4).`);
      return;
    }
    setConfirmOpen(true);
  };

  const finalizeBooking = () => {
    if (!selectedService) return;
    const addonNames = selectedAddons
      .map((i) => db.addons[i]?.[0])
      .filter((n): n is string => Boolean(n));
    const methodLabel = METHODS[methodIdx] || METHODS[0];
    const finalLoc =
      methodIdx === 0 ? methodLabel : `${methodLabel}: ${locText.trim()}`;

    const newBooking: Booking = {
      id: uid('LQ-'),
      uid: user.id,
      cust: custName.trim(),
      phone: custPhone.trim(),
      sname: selectedService.name,
      car: CARS[carIdx],
      addons: addonNames,
      date: selectedDate,
      time: selectedTime,
      mins: selectedService.mins,
      price: totalPrice,
      status: 'Pending',
      notes: notesText.trim(),
      loc: finalLoc,
      photos: photos.filter(Boolean),
    };

    setConfirmOpen(false);
    onSubmitBooking(newBooking);
  };

  const serviceInfo = detailService ? SERVICE_INFO[detailService.id] : undefined;

  return (
    <form onSubmit={handleReviewBeforeSubmit} className="space-y-6 pb-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white">Tempah Servis</h1>
        <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
          Pilih kategori kenderaan, pakej dalaman, add-on, dan slot masa pilihan anda.
        </p>
      </div>

      {/* 1. Car Category */}
      <section className="glass-panel p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Car className="h-4 w-4 text-[#96d2ff]" aria-hidden="true" />
          <span>1. Kategori Kenderaan</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {CARS.map((label, idx) => {
            const active = carIdx === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onChangeDraft({ ...draft, car: idx })}
                className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer text-left sm:text-center ${
                  active
                    ? 'bg-[#2e7bff]/25 border-[#67b4ff] text-white shadow shadow-[#2e7bff]/20'
                    : 'bg-white/5 border-white/15 text-[#c8dcff] hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Packages */}
      <section className="glass-panel p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Sparkles className="h-4 w-4 text-[#96d2ff]" aria-hidden="true" />
          <span>2. Pilih Pakej Dalaman</span>
        </div>

        <div className="space-y-3">
          {activeServices.map((srv) => {
            const active = selectedService?.id === srv.id;
            const price = srv.prices[carIdx];
            const showPlus = carIdx === 2 && srv.id === 'S3';
            return (
              <div
                key={srv.id}
                onClick={() => onChangeDraft({ ...draft, sid: srv.id, time: '' })}
                className={`rounded-2xl border p-4 transition cursor-pointer ${
                  active
                    ? 'bg-[#2e7bff]/15 border-[#67b4ff] shadow-lg shadow-[#2e7bff]/10'
                    : 'bg-white/[0.03] border-white/15 hover:border-white/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {srv.img ? (
                      <img
                        src={srv.img}
                        alt={srv.name}
                        className="h-14 w-14 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <h3 className="font-bold text-white text-sm sm:text-base">{srv.name}</h3>
                      <p className="text-xs text-[#c8dcff] mt-0.5 leading-relaxed">{srv.desc}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base sm:text-lg font-extrabold text-[#96d2ff] tabular-nums">
                      RM{price}{showPlus ? '+' : ''}
                    </p>
                    <p className="text-[11px] text-[#9cb6df] tabular-nums">{srv.mins} min</p>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#9cb6df]">
                    {active ? 'Dipilih untuk tempahan' : 'Klik untuk pilih pakej'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetailService(srv);
                    }}
                    className="text-xs font-semibold text-[#96d2ff] hover:underline cursor-pointer"
                  >
                    Lihat butiran
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Add-ons */}
      <section className="glass-panel p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-white">3. Servis Tambahan (Add-on)</span>
          <span className="text-xs text-[#9cb6df] tabular-nums">
            +{selectedAddons.length} dipilih
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {db.addons.map(([name, price], idx) => {
            const checked = selectedAddons.includes(idx);
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggleAddon(idx)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                  checked
                    ? 'bg-[#2e7bff]/20 border-[#67b4ff] text-white'
                    : 'bg-white/5 border-white/15 text-[#c8dcff] hover:bg-white/10'
                }`}
              >
                <span className="text-xs font-medium flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded border shrink-0 ${
                      checked ? 'bg-[#2e7bff] border-[#67b4ff] text-white' : 'border-white/30'
                    }`}
                  >
                    {checked ? <Check className="h-3 w-3" /> : null}
                  </span>
                  <span className="truncate">{name}</span>
                </span>
                <span className="text-xs font-bold text-[#96d2ff] tabular-nums shrink-0">
                  +RM{price}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Date & Time Slot */}
      <section className="glass-panel p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Calendar className="h-4 w-4 text-[#96d2ff]" aria-hidden="true" />
          <span>4. Tarikh & Slot Masa</span>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#c8dcff] mb-1.5">
            Tarikh tempahan
          </label>
          <input
            type="date"
            min={iso()}
            value={selectedDate}
            onChange={(e) => onChangeDraft({ ...draft, date: e.target.value, time: '' })}
            className="w-full sm:w-64 min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white tabular-nums"
            required
          />
        </div>

        <div>
          <p className="text-xs font-semibold text-[#c8dcff] mb-2">
            Slot tersedia ({db.cfg.open} – {db.cfg.close})
          </p>
          {slots.length === 0 ? (
            <p className="text-xs text-amber-300">
              Bengkel tutup pada hari ini atau tiada slot muat untuk durasi pakej. Sila pilih tarikh lain.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {slots.map(([time, busy]) => {
                const chosen = selectedTime === time;
                return (
                  <button
                    key={time}
                    type="button"
                    disabled={busy}
                    onClick={() => onChangeDraft({ ...draft, time })}
                    className={`min-h-[44px] rounded-xl text-xs font-bold tabular-nums border transition ${
                      busy
                        ? 'bg-white/[0.02] border-white/10 text-white/25 line-through cursor-not-allowed'
                        : chosen
                          ? 'bg-[#2e7bff] border-[#67b4ff] text-white shadow shadow-[#2e7bff]/30 cursor-pointer'
                          : 'bg-white/5 border-white/15 text-white hover:bg-white/10 cursor-pointer'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. Customer & Delivery Method */}
      <section className="glass-panel p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <MapPin className="h-4 w-4 text-[#96d2ff]" aria-hidden="true" />
          <span>5. Maklumat Pelanggan & Kaedah Serahan</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Nama</label>
            <input
              type="text"
              value={custName}
              onChange={(e) => onChangeDraft({ ...draft, cust: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">No. Telefon</label>
            <input
              type="tel"
              value={custPhone}
              onChange={(e) => onChangeDraft({ ...draft, phone: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white tabular-nums"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#c8dcff] mb-1.5">
            Kaedah serahan
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {METHODS.map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeDraft({ ...draft, method: idx })}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  methodIdx === idx
                    ? 'bg-[#2e7bff]/25 border-[#67b4ff] text-white'
                    : 'bg-white/5 border-white/15 text-[#c8dcff] hover:bg-white/10'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {methodIdx > 0 ? (
            <motion.div
              key="pickup-loc"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <label className="block text-xs font-semibold text-[#c8dcff] mb-1">
                Alamat lokasi ({METHODS[methodIdx]})
              </label>
              <input
                type="text"
                value={locText}
                onChange={(e) => onChangeDraft({ ...draft, loc: e.target.value })}
                placeholder="Contoh: No. 12 Jalan Taman Taiping..."
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
                required
              />
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div>
          <label className="block text-xs font-semibold text-[#c8dcff] mb-1">
            Nota tambahan (pilihan)
          </label>
          <textarea
            rows={2}
            value={notesText}
            onChange={(e) => onChangeDraft({ ...draft, notes: e.target.value })}
            placeholder="Contoh: Ada kesan tumpahan di kerusi belakang..."
            className="w-full rounded-xl border border-white/15 bg-black/30 p-3 text-sm text-white"
          />
        </div>
      </section>

      {/* 6. 4 Interior Condition Photos (Mandatory) */}
      <section className="glass-panel p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Camera className="h-4 w-4 text-[#96d2ff]" aria-hidden="true" />
            <span>6. Gambar Seat &amp; Keadaan Dalam Kereta (Wajib)</span>
          </div>
          <span
            className={`text-xs font-bold tabular-nums ${
              uploadedPhotoCount === 4 ? 'text-emerald-300' : 'text-[#96d2ff]'
            }`}
          >
            {uploadedPhotoCount}/4 gambar
          </span>
        </div>
        <p className="text-xs text-[#9cb6df]">
          Sila muat naik 4 gambar keadaan semasa seat kereta dan ruang dalaman untuk rujukan pemeriksaan sebelum servis.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {[
            'Seat Hadapan',
            'Seat Belakang',
            'Dashboard & Konsol',
            'Keadaan Dalam / Karpet',
          ].map((slotLabel, slotIdx) => {
            const imgSrc = photos[slotIdx];
            return (
              <div
                key={slotLabel}
                className={`relative rounded-xl border overflow-hidden transition ${
                  imgSrc
                    ? 'border-[#67b4ff]/50 bg-black/30'
                    : 'border-dashed border-white/25 bg-white/[0.03] hover:border-[#67b4ff]/60'
                }`}
              >
                {imgSrc ? (
                  <div className="relative h-32 sm:h-36">
                    <img
                      src={imgSrc}
                      alt={slotLabel}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 py-2 flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-white truncate">
                        {slotIdx + 1}. {slotLabel}
                      </span>
                      <label className="text-[11px] font-semibold text-[#96d2ff] hover:underline cursor-pointer shrink-0">
                        Tukar
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            void handlePhotoSelect(slotIdx, e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(slotIdx)}
                      aria-label={`Padam gambar ${slotLabel}`}
                      className="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-black/70 border border-white/20 text-white inline-flex items-center justify-center hover:bg-rose-500/80 transition cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="h-32 sm:h-36 p-3 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#2e7bff]/15 border border-[#67b4ff]/35 text-[#96d2ff]">
                      <Camera className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold text-white leading-tight">
                      {slotIdx + 1}. {slotLabel}
                    </span>
                    <span className="text-[11px] text-[#9cb6df]">Ketik untuk muat naik</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        void handlePhotoSelect(slotIdx, e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Summary & Submit */}
      <section className="glass-panel p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-[#67b4ff]/30">
        <div>
          <p className="text-xs text-[#9cb6df]">Anggaran jumlah bayaran</p>
          <p className="text-2xl font-extrabold text-white tabular-nums">
            RM{totalPrice}
            {carIdx === 2 && selectedService?.id === 'S3' ? '+' : ''}
          </p>
          <p className="text-xs text-[#96d2ff]">
            {selectedService?.name} · {CARS[carIdx]} · +{totalPrice} mata bila selesai
          </p>
        </div>
        <button
          type="submit"
          className="min-h-[48px] px-6 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-sm font-bold text-white shadow-lg shadow-[#2e7bff]/30 hover:brightness-110 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          Semak & Hantar Tempahan
        </button>
      </section>

      <Modal
        open={!!detailService}
        title={detailService ? `${detailService.name} — Butiran Pakej` : ''}
        onClose={() => setDetailService(null)}
      >
        {detailService ? (
          <div className="space-y-3.5 text-sm">
            {serviceInfo ? (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-[#96d2ff]">
                  {serviceInfo.tagline} · {serviceInfo.durationLabel}
                </p>
                <p className="text-[#c8dcff]">{serviceInfo.fit}</p>
                <div className="pt-2 border-t border-white/10">
                  <p className="text-xs font-bold text-white mb-2">Termasuk dalam pakej:</p>
                  <ul className="space-y-1.5 text-xs text-[#c8dcff]">
                    {serviceInfo.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-[#34d399] mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <p className="text-[#c8dcff]">{detailService.desc}</p>
            )}
            <div className="pt-3 border-t border-white/10 grid grid-cols-3 gap-2 text-center text-xs">
              {CARS.map((c, idx) => (
                <div key={c} className="rounded-xl bg-white/5 p-2.5 border border-white/10">
                  <p className="text-[11px] text-[#9cb6df] truncate">{c}</p>
                  <p className="font-bold text-white tabular-nums mt-0.5">
                    RM{detailService.prices[idx]}
                    {idx === 2 && detailService.id === 'S3' ? '+' : ''}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        title="Sahkan tempahan anda"
        message={`Tempah ${selectedService?.name || ''} (${CARS[carIdx]}) pada ${selectedDate} jam ${selectedTime} dengan anggaran RM${totalPrice}?`}
        confirmLabel="Hantar Tempahan"
        onConfirm={finalizeBooking}
        onCancel={() => setConfirmOpen(false)}
      />
    </form>
  );
}

export function RewardView({
  db,
  user,
  onRedeem,
}: {
  db: Database;
  user: User;
  onRedeem: (reward: Reward) => void;
}) {
  const [confirmReward, setConfirmReward] = useState<Reward | null>(null);
  const tier = level(user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white">Ganjaran & Mata</h1>
        <p className="text-xs sm:text-sm text-[#9cb6df] mt-1">
          Kumpul 1 mata untuk setiap RM1 tempahan selesai dan tebus baucar menarik.
        </p>
      </div>

      <section className="glass-panel p-5 flex items-center justify-between gap-4 bg-gradient-to-br from-[#2e7bff]/15 via-transparent to-transparent">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#96d2ff]">
            Tahap Ahli: {tier}
          </p>
          <p className="mt-1 text-3xl font-extrabold text-white tabular-nums">
            {user.points} <span className="text-sm font-semibold text-[#9cb6df]">mata</span>
          </p>
          <p className="mt-1 text-xs text-[#9cb6df] tabular-nums">
            Jumlah terkumpul sepanjang masa: {user.earned} mata
          </p>
        </div>
        <Award className="h-10 w-10 text-[#96d2ff] shrink-0" aria-hidden="true" />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Gift className="h-4 w-4 text-[#96d2ff]" aria-hidden="true" />
          Ganjaran tersedia
        </h2>
        <div className="space-y-2.5">
          {db.rewards.map((rw) => {
            const enough = user.points >= rw.pts;
            return (
              <div
                key={rw.id}
                className="glass-panel p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-bold text-white text-sm">{rw.name}</h3>
                  <p className="text-xs text-[#9cb6df] tabular-nums mt-0.5">
                    Memerlukan {rw.pts} mata
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!enough}
                  onClick={() => setConfirmReward(rw)}
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                    enough
                      ? 'bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-white cursor-pointer hover:brightness-110'
                      : 'bg-white/5 border border-white/10 text-white/35 cursor-not-allowed'
                  }`}
                >
                  {enough ? 'Tebus' : 'Mata tidak cukup'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {user.red.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-white">Baucar ditebus</h2>
          <div className="space-y-2">
            {user.red.map((r, i) => (
              <div
                key={`${r.code}-${i}`}
                className="glass-panel p-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{r.n}</p>
                  <p className="text-[#9cb6df] tabular-nums mt-0.5">{r.d}</p>
                </div>
                <span className="font-mono font-bold text-[#96d2ff] tabular-nums">{r.code}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">Sejarah mata</h2>
        {user.hist.length === 0 ? (
          <p className="text-xs text-[#9cb6df]">Tiada sejarah mata direkodkan.</p>
        ) : (
          <div className="glass-panel divide-y divide-white/10">
            {user.hist.map((h, i) => (
              <div key={`${h.d}-${i}`} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="text-white font-medium">{h.t}</p>
                  <p className="text-[#9cb6df] tabular-nums mt-0.5">{h.d}</p>
                </div>
                <span
                  className={`font-bold tabular-nums ${
                    h.p >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {h.p >= 0 ? `+${h.p}` : h.p}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmModal
        open={!!confirmReward}
        title="Sahkan penebusan ganjaran"
        message={
          confirmReward
            ? `Tebus ${confirmReward.name} dengan menolak ${confirmReward.pts} mata daripada baki anda?`
            : ''
        }
        confirmLabel="Tebus sekarang"
        onConfirm={() => {
          if (confirmReward) onRedeem(confirmReward);
          setConfirmReward(null);
        }}
        onCancel={() => setConfirmReward(null)}
      />
    </div>
  );
}

export function ProfileView({
  db,
  user,
  onUpdateProfile,
  onChangePassword,
  onLogout,
  onOpenBookingDetail,
  onUpdateBookingStatus,
  onNotify,
}: {
  db: Database;
  user: User;
  onUpdateProfile: (patch: Partial<User>) => void;
  onChangePassword: (oldPass: string, newPass: string) => Promise<boolean>;
  onLogout: () => void;
  onOpenBookingDetail: (b: Booking) => void;
  onUpdateBookingStatus: (id: string, status: BookingStatus) => void;
  onNotify: (msg: string) => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [photo, setPhoto] = useState(user.photo);

  const [passOpen, setPassOpen] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const userBookings = useMemo(
    () =>
      db.bookings
        .filter((b) => b.uid === user.id)
        .slice()
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    [db.bookings, user.id],
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      onNotify('Nama dan nombor telefon diperlukan.');
      return;
    }
    onUpdateProfile({ name: name.trim(), phone: phone.trim(), photo });
    setEditOpen(false);
    onNotify('Profil berjaya dikemas kini.');
  };

  const handleSavePass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 6) {
      onNotify('Kata laluan baharu minimum 6 aksara.');
      return;
    }
    const ok = await onChangePassword(oldPass, newPass);
    if (!ok) {
      onNotify('Kata laluan semasa tidak tepat atau akaun menggunakan log masuk Google.');
      return;
    }
    setPassOpen(false);
    setOldPass('');
    setNewPass('');
    onNotify('Kata laluan berjaya ditukar.');
  };

  const handleRequestNotif = async () => {
    if (!('Notification' in window)) {
      onNotify('Pelayar ini tidak menyokong notifikasi web.');
      return;
    }
    const perm = await Notification.requestPermission();
    onNotify(
      perm === 'granted'
        ? 'Notifikasi tempahan diaktifkan.'
        : 'Kebenaran notifikasi tidak diberikan.',
    );
  };

  return (
    <div className="space-y-6">
      <section className="glass-panel p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          {user.photo ? (
            <img
              src={user.photo}
              alt={user.name}
              className="h-16 w-16 rounded-2xl object-cover border border-white/20 shrink-0"
            />
          ) : (
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2e7bff]/20 border border-[#67b4ff]/40 text-[#96d2ff] shrink-0">
              <UserIcon className="h-7 w-7" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold text-white truncate">{user.name}</h1>
            <p className="text-xs text-[#9cb6df] truncate">{user.email}</p>
            <p className="text-xs text-[#c8dcff] tabular-nums mt-0.5 flex items-center gap-1.5">
              <Phone className="h-3 w-3 text-[#96d2ff]" aria-hidden="true" />
              {user.phone} · ID: <span className="font-mono text-[#96d2ff]">LQM-{user.id}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setName(user.name);
              setPhone(user.phone);
              setPhoto(user.photo);
              setEditOpen(true);
            }}
            className="min-h-[42px] px-3.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white hover:bg-white/10 transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit profil
          </button>
          <button
            type="button"
            onClick={() => setPassOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white hover:bg-white/10 transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Tukar kata laluan
          </button>
          <button
            type="button"
            onClick={handleRequestNotif}
            className="min-h-[42px] px-3.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white hover:bg-white/10 transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            Notifikasi
          </button>
          <PWAInstallButton />
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[42px] px-3.5 rounded-xl border border-rose-400/40 bg-rose-500/15 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Log keluar
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#96d2ff]" aria-hidden="true" />
            Sejarah tempahan ({userBookings.length})
          </h2>
        </div>
        {userBookings.length === 0 ? (
          <div className="glass-panel p-6 text-center text-sm text-[#9cb6df]">
            Tiada rekod tempahan lagi.
          </div>
        ) : (
          <div className="space-y-3">
            {userBookings.map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                onOpenDetail={onOpenBookingDetail}
                onUpdateStatus={onUpdateBookingStatus}
              />
            ))}
          </div>
        )}
      </section>

      <Modal open={editOpen} title="Edit profil" onClose={() => setEditOpen(false)}>
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Nama</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">No. Telefon</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Gambar profil</label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setPhoto(await readImg(f));
              }}
              className="block w-full text-xs text-[#c8dcff]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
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

      <Modal open={passOpen} title="Tukar kata laluan" onClose={() => setPassOpen(false)}>
        <form onSubmit={handleSavePass} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Kata laluan semasa</label>
            <input
              type="password"
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Kata laluan baharu</label>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPassOpen(false)}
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
