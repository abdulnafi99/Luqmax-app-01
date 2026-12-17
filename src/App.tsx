import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  CalendarPlus,
  ClipboardList,
  Gift,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Settings,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import {
  BookingsView,
  CustomersView,
  OverviewView,
  ReviewsView,
  RewardsAdminView,
  ServicesView,
  SettingsView,
} from './components/AdminViews';
import { AuthView } from './components/AuthView';
import { Logo, Modal, StatusLabel, Toast } from './components/Shared';
import { OfflineIndicator, PWAInstallButton } from './components/PWAComponents';
import { SplashScreen } from './components/SplashScreen';
import { BookingView, HomeView, ProfileView, RewardView } from './components/UserViews';
import {
  STORAGE_KEY,
  clearSession,
  iso,
  loadDb,
  loadSession,
  saveDb,
  saveSession,
  seed,
  uid,
} from './data/store';
import type {
  AdminTab,
  Booking,
  BookingDraft,
  BookingStatus,
  BusinessConfig,
  Database,
  OwnerReview,
  Reward,
  Service,
  Session,
  User,
  UserTab,
} from './types';

export default function App() {
  const [db, setDb] = useState<Database>(() => loadDb());
  const [ses, setSes] = useState<Session | null>(() => loadSession());
  const [userTab, setUserTab] = useState<UserTab>('home');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [draft, setDraft] = useState<BookingDraft>({ car: 0, date: iso(), method: 0, addons: [], photos: ['', '', '', ''] });
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3400);
  }, []);

  const commitDb = useCallback(
    (updater: (prev: Database) => Database) => {
      setDb((prev) => {
        const next = updater(prev);
        if (!saveDb(next)) {
          notify('Storan penuh — gagal menyimpan perubahan.');
        }
        return next;
      });
    },
    [notify],
  );

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setDb(loadDb());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const currentUser = useMemo(() => {
    if (!ses || ses.role !== 'user' || !ses.id) return null;
    return db.users.find((u) => u.id === ses.id) || null;
  }, [db.users, ses]);

  const handleLogin = (newSes: Session, keep: boolean, loggedUser?: User) => {
    saveSession(newSes, keep);
    setSes(newSes);
    setUserTab('home');
    setAdminTab('overview');
    if (newSes.role === 'admin') {
      notify('Log masuk sebagai Admin berjaya.');
    } else if (loggedUser) {
      const nextBook = db.bookings.find(
        (b) =>
          b.uid === loggedUser.id &&
          (b.status === 'Pending' || b.status === 'Approved') &&
          b.date >= iso(),
      );
      if (nextBook) {
        notify(`Selamat datang, ${loggedUser.name}. Tempahan seterusnya: ${nextBook.date} (${nextBook.time}).`);
      } else {
        notify(`Selamat datang, ${loggedUser.name}.`);
      }
    }
  };

  const handleLogout = () => {
    clearSession();
    setSes(null);
    setDetailBooking(null);
    notify('Anda telah log keluar.');
  };

  const handleRegister = (newUser: User) => {
    commitDb((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
  };

  const handleResetPass = (email: string, pass: string): boolean => {
    const exists = db.users.some((u) => u.email.toLowerCase() === email);
    if (!exists) return false;
    commitDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.email.toLowerCase() === email ? { ...u, pass } : u,
      ),
    }));
    return true;
  };

  const handleSelectPackageForBooking = (serviceName: string) => {
    const found = db.services.find(
      (s) => s.on && s.name.toLowerCase() === serviceName.toLowerCase(),
    );
    setDraft((prev) => ({
      ...prev,
      sid: found ? found.id : prev.sid,
      time: '',
    }));
    setUserTab('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitBooking = (newBooking: Booking) => {
    commitDb((prev) => ({
      ...prev,
      bookings: [newBooking, ...prev.bookings],
    }));
    setDraft({ car: 0, date: iso(), method: 0, addons: [], photos: ['', '', '', ''] });
    setUserTab('home');
    notify(`Tempahan ${newBooking.id} dihantar. Menunggu pengesahan.`);
  };

  const handleUpdateBookingStatus = (id: string, nextStatus: BookingStatus) => {
    const target = db.bookings.find((b) => b.id === id);
    if (!target || target.status === nextStatus) return;

    const shouldAwardPoints = nextStatus === 'Completed' && target.status !== 'Completed';

    commitDb((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id ? { ...b, status: nextStatus } : b,
      ),
      users: shouldAwardPoints
        ? prev.users.map((u) =>
            u.id === target.uid
              ? {
                  ...u,
                  points: u.points + target.price,
                  earned: u.earned + target.price,
                  hist: [
                    {
                      d: iso(),
                      t: `Tempahan selesai (${target.id})`,
                      p: target.price,
                    },
                    ...u.hist,
                  ],
                }
              : u,
          )
        : prev.users,
    }));

    if (detailBooking?.id === id) {
      setDetailBooking({ ...detailBooking, status: nextStatus });
    }
    if (shouldAwardPoints) {
      notify(`Tempahan ${id} selesai. +${target.price} mata dikreditkan.`);
    } else if (nextStatus === 'Approved') {
      notify(`Tempahan ${id} disahkan.`);
    } else {
      notify(`Status tempahan ${id} dikemas kini kepada ${nextStatus}.`);
    }
  };

  const handleRedeemReward = (rw: Reward) => {
    if (!currentUser || currentUser.points < rw.pts) {
      notify('Mata tidak mencukupi.');
      return;
    }
    const code = uid('LQM-');
    commitDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              points: u.points - rw.pts,
              hist: [{ d: iso(), t: `Tebus ${rw.name}`, p: -rw.pts }, ...u.hist],
              red: [{ d: iso(), n: rw.name, code }, ...u.red],
            }
          : u,
      ),
    }));
    notify(`Berjaya tebus ${rw.name}! Kod baucar: ${code}`);
  };

  const handleUpdateProfile = (patch: Partial<User>) => {
    if (!currentUser) return;
    commitDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, ...patch } : u,
      ),
    }));
  };

  const handleChangePassword = (oldPass: string, newPass: string): boolean => {
    if (!currentUser || currentUser.pass !== oldPass) return false;
    commitDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, pass: newPass } : u,
      ),
    }));
    return true;
  };

  const handleAdjustPoints = (userId: string, delta: number, reason: string) => {
    commitDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== userId) return u;
        const nextPts = Math.max(0, u.points + delta);
        const nextEarned = delta > 0 ? u.earned + delta : u.earned;
        return {
          ...u,
          points: nextPts,
          earned: nextEarned,
          hist: [{ d: iso(), t: reason, p: delta }, ...u.hist],
        };
      }),
    }));
  };

  const handleSaveService = (srv: Service, isEdit: boolean) => {
    commitDb((prev) => ({
      ...prev,
      services: isEdit
        ? prev.services.map((s) => (s.id === srv.id ? srv : s))
        : [...prev.services, srv],
    }));
  };

  const handleToggleService = (id: string) => {
    commitDb((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, on: !s.on } : s)),
    }));
  };

  const handleDeleteService = (id: string) => {
    commitDb((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== id),
    }));
    notify('Servis dipadam.');
  };

  const handleSaveReview = (rev: OwnerReview, isEdit: boolean) => {
    commitDb((prev) => ({
      ...prev,
      reviews: isEdit
        ? prev.reviews.map((r) => (r.id === rev.id ? rev : r))
        : [rev, ...prev.reviews],
    }));
  };

  const handleToggleReview = (id: string) => {
    commitDb((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => (r.id === id ? { ...r, on: !r.on } : r)),
    }));
  };

  const handleDeleteReview = (id: string) => {
    commitDb((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((r) => r.id !== id),
    }));
    notify('Review owner dipadam.');
  };

  const handleSaveReward = (rw: Reward, isEdit: boolean) => {
    commitDb((prev) => ({
      ...prev,
      rewards: isEdit
        ? prev.rewards.map((r) => (r.id === rw.id ? rw : r))
        : [...prev.rewards, rw],
    }));
  };

  const handleDeleteReward = (id: string) => {
    commitDb((prev) => ({
      ...prev,
      rewards: prev.rewards.filter((r) => r.id !== id),
    }));
    notify('Ganjaran dipadam.');
  };

  const handleSaveCfg = (cfg: BusinessConfig) => {
    commitDb((prev) => ({ ...prev, cfg }));
  };

  const handleResetDemo = () => {
    const fresh = seed();
    saveDb(fresh);
    setDb(fresh);
    notify('Data demo dipulihkan.');
  };

  const bookingDetailModal = (
    <Modal
      open={!!detailBooking}
      title={detailBooking ? `Butiran Tempahan ${detailBooking.id}` : ''}
      onClose={() => setDetailBooking(null)}
    >
      {detailBooking ? (
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <StatusLabel status={detailBooking.status} />
            <span className="text-base font-extrabold text-white tabular-nums">
              RM{detailBooking.price}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <p className="text-[#9cb6df]">Pakej</p>
              <p className="font-semibold text-white">{detailBooking.sname}</p>
            </div>
            <div>
              <p className="text-[#9cb6df]">Kenderaan</p>
              <p className="font-semibold text-white">{detailBooking.car}</p>
            </div>
            <div>
              <p className="text-[#9cb6df]">Tarikh & Masa</p>
              <p className="font-semibold text-white tabular-nums">
                {detailBooking.date} · {detailBooking.time}
              </p>
            </div>
            <div>
              <p className="text-[#9cb6df]">Durasi</p>
              <p className="font-semibold text-white tabular-nums">{detailBooking.mins} minit</p>
            </div>
            <div>
              <p className="text-[#9cb6df]">Pelanggan</p>
              <p className="font-semibold text-white">{detailBooking.cust}</p>
            </div>
            <div>
              <p className="text-[#9cb6df]">No. Telefon</p>
              <p className="font-semibold text-white tabular-nums">{detailBooking.phone}</p>
            </div>
          </div>
          <div className="text-xs">
            <p className="text-[#9cb6df]">Lokasi / Serahan</p>
            <p className="font-semibold text-white">{detailBooking.loc || 'Di premis'}</p>
          </div>
          {detailBooking.addons.length > 0 ? (
            <div className="text-xs">
              <p className="text-[#9cb6df]">Add-on</p>
              <p className="font-semibold text-white">{detailBooking.addons.join(', ')}</p>
            </div>
          ) : null}
          {detailBooking.notes ? (
            <div className="text-xs">
              <p className="text-[#9cb6df]">Nota pelanggan</p>
              <p className="font-semibold text-white">{detailBooking.notes}</p>
            </div>
          ) : null}
          {detailBooking.photos && detailBooking.photos.length > 0 ? (
            <div className="pt-2 border-t border-white/10 space-y-2">
              <p className="text-xs text-[#9cb6df]">
                Gambar seat &amp; keadaan dalam kereta ({detailBooking.photos.length})
              </p>
              <div className="grid grid-cols-2 gap-2">
                {detailBooking.photos.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Keadaan dalaman ${i + 1}`}
                    className="w-full h-24 object-cover rounded-xl border border-white/15"
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );

  const viewMotionProps = {
    initial: { opacity: 0, y: 10, scale: 0.992 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -8, scale: 0.992 },
    transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
  };

  const renderBody = () => {
    if (!ses || (ses.role === 'user' && !currentUser)) {
      return (
        <motion.div key="screen-auth" {...viewMotionProps}>
          <AuthView
            cfg={db.cfg}
            db={db}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onResetPass={handleResetPass}
            onNotify={notify}
          />
        </motion.div>
      );
    }

    if (ses.role === 'admin') {
      const adminNav: Array<{ id: AdminTab; label: string; Icon: typeof LayoutDashboard }> = [
        { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
        { id: 'bookings', label: 'Tempahan', Icon: ClipboardList },
        { id: 'customers', label: 'Pelanggan', Icon: Users },
        { id: 'services', label: 'Servis', Icon: Sparkles },
        { id: 'reviews', label: 'Review Owner', Icon: MessageSquareQuote },
        { id: 'rewards', label: 'Ganjaran', Icon: Gift },
        { id: 'settings', label: 'Tetapan', Icon: Settings },
      ];

      return (
        <motion.div
          key="screen-admin"
          {...viewMotionProps}
          className="min-h-[100dvh] flex flex-col lg:flex-row"
        >
          {/* Mobile Admin Header */}
          <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between safe-area-sticky-top pb-3 pl-[calc(1rem+env(safe-area-inset-left))] pr-[calc(1rem+env(safe-area-inset-right))] bg-[#030811]/90 backdrop-blur-md border-b border-white/10">
            <Logo cfg={db.cfg} />
            <button
              type="button"
              onClick={() => setAdminMenuOpen((v) => !v)}
              aria-label="Menu Admin"
              className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white cursor-pointer"
            >
              {adminMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </header>

          {/* Mobile Animated Drawer */}
          <AnimatePresence initial={false}>
            {adminMenuOpen ? (
              <motion.div
                key="admin-mobile-drawer"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="lg:hidden overflow-hidden border-b border-white/10 bg-[#050c1a]/95 z-20"
              >
                <div className="p-4 space-y-4">
                  <nav className="space-y-1">
                    {adminNav.map(({ id, label, Icon }) => {
                      const active = adminTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setAdminTab(id);
                            setAdminMenuOpen(false);
                          }}
                          className={`relative w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                            active ? 'text-white bg-[#2e7bff] shadow shadow-[#2e7bff]/30' : 'text-[#c8dcff] hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </nav>
                  <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
                    <PWAInstallButton />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-rose-400/35 bg-rose-500/10 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Log keluar</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Desktop Sidebar */}
          <aside className="hidden lg:flex lg:w-64 lg:shrink-0 border-r border-white/10 bg-[#050c1a]/95 p-4 lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:justify-between z-20">
            <div className="space-y-6">
              <div>
                <Logo cfg={db.cfg} />
                <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#96d2ff]">
                  Panel Owner / Admin
                </p>
              </div>
              <nav className="space-y-1">
                {adminNav.map(({ id, label, Icon }) => {
                  const active = adminTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAdminTab(id)}
                      className={`relative w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-[#c8dcff] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {active ? (
                        <motion.span
                          layoutId="admin-nav-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-xl bg-[#2e7bff] shadow shadow-[#2e7bff]/30"
                        />
                      ) : null}
                      <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 space-y-2">
              <div className="flex">
                <PWAInstallButton />
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-rose-400/35 bg-rose-500/10 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 flex items-center gap-2.5 cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Log keluar</span>
              </button>
            </div>
          </aside>

          {/* Admin Content */}
          <main className="flex-1 py-4 pl-[calc(1rem+env(safe-area-inset-left))] pr-[calc(1rem+env(safe-area-inset-right))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-6 lg:p-8 max-w-5xl w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div key={`admin-tab-${adminTab}`} {...viewMotionProps}>
                {adminTab === 'overview' ? (
                  <OverviewView
                    db={db}
                    onOpenBookingDetail={setDetailBooking}
                    onUpdateBookingStatus={handleUpdateBookingStatus}
                  />
                ) : null}
                {adminTab === 'bookings' ? (
                  <BookingsView
                    db={db}
                    onOpenBookingDetail={setDetailBooking}
                    onUpdateBookingStatus={handleUpdateBookingStatus}
                  />
                ) : null}
                {adminTab === 'customers' ? (
                  <CustomersView db={db} onAdjustPoints={handleAdjustPoints} onNotify={notify} />
                ) : null}
                {adminTab === 'services' ? (
                  <ServicesView
                    db={db}
                    onSaveService={handleSaveService}
                    onToggleService={handleToggleService}
                    onDeleteService={handleDeleteService}
                    onNotify={notify}
                  />
                ) : null}
                {adminTab === 'reviews' ? (
                  <ReviewsView
                    db={db}
                    onSaveReview={handleSaveReview}
                    onToggleReview={handleToggleReview}
                    onDeleteReview={handleDeleteReview}
                    onNotify={notify}
                  />
                ) : null}
                {adminTab === 'rewards' ? (
                  <RewardsAdminView
                    db={db}
                    onSaveReward={handleSaveReward}
                    onDeleteReward={handleDeleteReward}
                    onNotify={notify}
                  />
                ) : null}
                {adminTab === 'settings' ? (
                  <SettingsView
                    cfg={db.cfg}
                    onSaveCfg={handleSaveCfg}
                    onResetDemo={handleResetDemo}
                    onNotify={notify}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>
          </main>
        </motion.div>
      );
    }

    // User Workspace
    const userNav: Array<{ id: UserTab; label: string; Icon: typeof Home }> = [
      { id: 'home', label: 'Home', Icon: Home },
      { id: 'booking', label: 'Tempah', Icon: CalendarPlus },
      { id: 'reward', label: 'Ganjaran', Icon: Gift },
      { id: 'profile', label: 'Profil', Icon: UserIcon },
    ];

    return (
      <motion.div key="screen-user" {...viewMotionProps} className="min-h-[100dvh] safe-area-root safe-area-pb">
        <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
          <AnimatePresence mode="wait">
            <motion.div key={`user-tab-${userTab}`} {...viewMotionProps}>
              {userTab === 'home' && currentUser ? (
                <HomeView
                  db={db}
                  user={currentUser}
                  onNavigate={setUserTab}
                  onSelectPackageForBooking={handleSelectPackageForBooking}
                  onOpenBookingDetail={setDetailBooking}
                  onUpdateBookingStatus={handleUpdateBookingStatus}
                />
              ) : null}
              {userTab === 'booking' && currentUser ? (
                <BookingView
                  db={db}
                  user={currentUser}
                  draft={draft}
                  onChangeDraft={setDraft}
                  onSubmitBooking={handleSubmitBooking}
                  onNotify={notify}
                />
              ) : null}
              {userTab === 'reward' && currentUser ? (
                <RewardView db={db} user={currentUser} onRedeem={handleRedeemReward} />
              ) : null}
              {userTab === 'profile' && currentUser ? (
                <ProfileView
                  db={db}
                  user={currentUser}
                  onUpdateProfile={handleUpdateProfile}
                  onChangePassword={handleChangePassword}
                  onLogout={handleLogout}
                  onOpenBookingDetail={setDetailBooking}
                  onUpdateBookingStatus={handleUpdateBookingStatus}
                  onNotify={notify}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>

        <nav
          aria-label="Navigasi utama"
          className="fixed safe-area-bottom-nav left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem-env(safe-area-inset-left)-env(safe-area-inset-right))] max-w-md rounded-2xl border border-white/15 bg-[#061124]/92 backdrop-blur-xl px-2 py-1.5 shadow-2xl grid grid-cols-4 gap-1"
        >
          {userNav.map(({ id, label, Icon }) => {
            const active = userTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setUserTab(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-[#9cb6df] hover:text-white hover:bg-white/5'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="user-nav-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-[#2e7bff] shadow shadow-[#2e7bff]/30"
                  />
                ) : null}
                <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="relative z-10 whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </nav>
      </motion.div>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <SplashScreen />
      <OfflineIndicator />
      <AnimatePresence mode="wait">{renderBody()}</AnimatePresence>
      {bookingDetailModal}
      <Toast message={toastMsg} />
    </MotionConfig>
  );
}
