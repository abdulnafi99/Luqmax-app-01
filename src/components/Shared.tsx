import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import type { Booking, BookingStatus, BusinessConfig } from '../types';

export function Logo({ cfg }: { cfg: BusinessConfig }) {
  const words = cfg.name.trim().split(/\s+/);
  const first = words[0] || 'Luqmax';
  const rest = words.slice(1).join(' ');

  return (
    <div className="flex items-center gap-2.5 select-none">
      {cfg.logo ? (
        <img
          src={cfg.logo}
          alt={cfg.name}
          className="h-9 w-9 rounded-lg object-cover border border-white/20 shrink-0"
        />
      ) : (
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#2e7bff]/20 border border-[#67b4ff]/40 text-[#96d2ff] font-extrabold text-sm shrink-0">
          L
        </span>
      )}
      <span className="font-bold tracking-wide text-sm text-white uppercase">
        {first}
        {rest ? <span className="text-[#96d2ff] font-semibold"> {rest}</span> : null}
      </span>
    </div>
  );
}

const STATUS_META: Record<
  BookingStatus,
  { label: string; colorClass: string; Icon: typeof Clock }
> = {
  Pending: { label: 'Menunggu', colorClass: 'text-[#fbbf24]', Icon: Clock },
  Approved: { label: 'Disahkan', colorClass: 'text-[#96d2ff]', Icon: ShieldCheck },
  Completed: { label: 'Selesai', colorClass: 'text-[#34d399]', Icon: CheckCircle2 },
  Cancelled: { label: 'Dibatalkan', colorClass: 'text-[#fb7185]', Icon: XCircle },
};

export function StatusLabel({ status }: { status: BookingStatus }) {
  const meta = STATUS_META[status] || STATUS_META.Pending;
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 whitespace-nowrap ${meta.colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function StarRating({
  rating,
  size = 'sm',
  showNumeric = false,
}: {
  rating: number;
  size?: 'sm' | 'md';
  showNumeric?: boolean;
}) {
  const iconCls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const clamped = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${rating} daripada 5 bintang`}>
      <span className="inline-flex items-center gap-0.5 text-[#fbbf24]">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`${iconCls} ${i <= clamped ? 'fill-[#fbbf24] text-[#fbbf24]' : 'text-white/20'}`}
            aria-hidden="true"
          />
        ))}
      </span>
      {showNumeric ? (
        <span className="text-xs font-semibold text-white/80 tabular-nums ml-0.5">
          {rating.toFixed(1)}
        </span>
      ) : null}
    </span>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-black/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="modal-panel"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
            className="glass-panel w-full max-w-lg max-h-[calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto p-5 sm:p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/10">
              <h3 className="text-base sm:text-lg font-bold text-white leading-snug">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded-xl border border-white/15 bg-white/5 text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Sahkan',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-sm text-[#c8dcff] leading-relaxed">{message}</p>
      <div className="mt-5 flex justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 rounded-xl border border-white/20 bg-white/5 text-sm font-semibold text-white hover:bg-white/10 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
            danger
              ? 'bg-rose-500/20 border border-rose-400/50 text-rose-200 hover:bg-rose-500/30'
              : 'bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-white shadow-lg shadow-[#2e7bff]/30 hover:brightness-110'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function BookingCard({
  booking,
  isAdmin = false,
  onOpenDetail,
  onUpdateStatus,
}: {
  booking: Booking;
  isAdmin?: boolean;
  onOpenDetail: (b: Booking) => void;
  onUpdateStatus: (id: string, status: BookingStatus) => void;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className="glass-panel p-4 transition-colors hover:border-white/25"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9cb6df]">
            <span className="font-mono font-semibold text-[#96d2ff] tabular-nums">{booking.id}</span>
            <span>·</span>
            <span className="tabular-nums">{booking.date}</span>
            <span>·</span>
            <span className="tabular-nums">{booking.time}</span>
          </div>
          <h4 className="mt-1 font-bold text-white text-sm sm:text-base truncate">
            {booking.sname}
          </h4>
          <p className="text-xs text-[#c8dcff] mt-0.5">
            {booking.car}
            {isAdmin ? ` · ${booking.cust} (${booking.phone})` : ''}
            {booking.loc ? ` · ${booking.loc}` : ''}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <StatusLabel status={booking.status} />
          <span className="text-sm font-bold text-white tabular-nums">RM{booking.price}</span>
        </div>
      </div>

      {booking.addons.length > 0 ? (
        <p className="mt-2 text-xs text-[#9cb6df] flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#67b4ff] shrink-0" aria-hidden="true" />
          <span className="truncate">Add-on: {booking.addons.join(', ')}</span>
        </p>
      ) : null}

      <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenDetail(booking)}
          className="min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white hover:bg-white/10 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          Lihat butiran
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && booking.status === 'Pending' ? (
            <>
              <button
                type="button"
                onClick={() => onUpdateStatus(booking.id, 'Approved')}
                className="min-h-[38px] px-3 rounded-lg bg-[#2e7bff]/20 border border-[#67b4ff]/40 text-xs font-semibold text-[#96d2ff] hover:bg-[#2e7bff]/30 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Sahkan
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(booking.id, 'Cancelled')}
                className="min-h-[38px] px-3 rounded-lg bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Tolak
              </button>
            </>
          ) : null}

          {isAdmin && booking.status === 'Approved' ? (
            <>
              <button
                type="button"
                onClick={() => onUpdateStatus(booking.id, 'Completed')}
                className="min-h-[38px] px-3 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Tandakan selesai
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(booking.id, 'Cancelled')}
                className="min-h-[38px] px-3 rounded-lg bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Batal
              </button>
            </>
          ) : null}

          {!isAdmin && (booking.status === 'Pending' || booking.status === 'Approved') ? (
            <button
              type="button"
              onClick={() => onUpdateStatus(booking.id, 'Cancelled')}
              className="min-h-[38px] px-3 rounded-lg bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Batalkan tempahan
            </button>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}

export function Toast({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          key={message}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 440, damping: 32 }}
          className="fixed safe-area-toast left-1/2 -translate-x-1/2 z-50 max-w-sm w-[calc(100%-2rem)] rounded-xl border border-[#67b4ff]/45 bg-[#081529]/95 px-4 py-3 text-center text-sm font-medium text-white shadow-2xl backdrop-blur-md"
        >
          {message}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
