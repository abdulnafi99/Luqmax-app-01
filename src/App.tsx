import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  type User as FirebaseUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  signInWithPopup,
  signOut,
  updatePassword,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CalendarPlus,
  Check,
  ClipboardList,
  Copy,
  Gift,
  Home,
  LayoutDashboard,
  LogOut,
  MailCheck,
  Menu,
  MessageSquareQuote,
  RefreshCw,
  Settings,
  ShieldAlert,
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
  ADMIN_EMAIL,
  DEFAULT_ADDONS,
  DEFAULT_CFG,
  DEFAULT_REWARDS,
  OWNER_EMAIL,
  createInitialDatabaseState,
  defaultReviews,
  defaultServices,
  iso,
  uid,
} from './data/store';
import { OperationType, auth, db as firestoreDb, handleFirestoreError } from './firebase';
import type {
  AdminTab,
  BookedSlot,
  Booking,
  BookingDraft,
  BookingStatus,
  BusinessConfig,
  Database,
  OwnerReview,
  PointHistory,
  RedemptionRecord,
  Reward,
  Service,
  User,
  UserTab,
} from './types';

const INTENT_KEY = 'luqmax_login_intent';
const PENDING_ADMIN_KEY = 'luqmax_pending_admin';
const PENDING_REG_KEY = 'luqmax_pending_reg';

interface StoredConfigDoc {
  name?: string;
  logo?: string;
  contact?: string;
  open?: string;
  close?: string;
  days?: string;
  slot?: number;
  addons?: Array<{ name: string; price: number }>;
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [adminCheckReady, setAdminCheckReady] = useState(false);
  const [loginIntent, setLoginIntent] = useState<'user' | 'admin'>(() => {
    const saved = sessionStorage.getItem(INTENT_KEY);
    return saved === 'admin' ? 'admin' : 'user';
  });

  const [cfgState, setCfgState] = useState<BusinessConfig>(DEFAULT_CFG);
  const [addonsState, setAddonsState] = useState<[string, number][]>(DEFAULT_ADDONS);
  const [servicesState, setServicesState] = useState<Service[]>(() => defaultServices());
  const [rewardsState, setRewardsState] = useState<Reward[]>(DEFAULT_REWARDS);
  const [reviewsState, setReviewsState] = useState<OwnerReview[]>(() => defaultReviews());
  const [usersRaw, setUsersRaw] = useState<Omit<User, 'hist' | 'red'>[]>([]);
  const [currentUserDoc, setCurrentUserDoc] = useState<Omit<User, 'hist' | 'red'> | null>(null);
  const [historyList, setHistoryList] = useState<PointHistory[]>([]);
  const [redemptionsList, setRedemptionsList] = useState<RedemptionRecord[]>([]);
  const [bookingsState, setBookingsState] = useState<Booking[]>([]);
  const [bookedSlotsState, setBookedSlotsState] = useState<BookedSlot[]>([]);

  const [userTab, setUserTab] = useState<UserTab>('home');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [draft, setDraft] = useState<BookingDraft>({
    car: 0,
    date: iso(),
    method: 0,
    addons: [],
    photos: ['', '', '', ''],
  });
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const catalogSeededRef = useRef(false);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3400);
  }, []);

  const handleIntentChange = useCallback((intent: 'user' | 'admin') => {
    setLoginIntent(intent);
    sessionStorage.setItem(INTENT_KEY, intent);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setHasAdminDoc(false);
        setAdminCheckReady(true);
        setCurrentUserDoc(null);
        setUsersRaw([]);
        setHistoryList([]);
        setRedemptionsList([]);
        setBookingsState([]);
        setBookedSlotsState([]);
        catalogSeededRef.current = false;
      } else {
        setAdminCheckReady(false);
      }
    });
    return unsub;
  }, []);

  // Check admin membership doc in real-time when authenticated
  useEffect(() => {
    if (!firebaseUser) return;
    const adminRef = doc(firestoreDb, 'admins', firebaseUser.uid);
    const unsub = onSnapshot(
      adminRef,
      (snap) => {
        setHasAdminDoc(snap.exists());
        setAdminCheckReady(true);
      },
      () => {
        setHasAdminDoc(false);
        setAdminCheckReady(true);
      },
    );
    return unsub;
  }, [firebaseUser]);

  const userEmail = (firebaseUser?.email || '').toLowerCase();
  const isVerifiedAdminEmail =
    Boolean(firebaseUser?.emailVerified) &&
    (userEmail === ADMIN_EMAIL || userEmail === OWNER_EMAIL);
  const isAdmin = Boolean(firebaseUser) && (hasAdminDoc || isVerifiedAdminEmail);

  const activeRole: 'none' | 'admin' | 'pending_admin' | 'verify_email' | 'user' = useMemo(() => {
    if (!firebaseUser || !adminCheckReady) return 'none';
    if (isAdmin && (loginIntent === 'admin' || userEmail === ADMIN_EMAIL)) {
      return 'admin';
    }
    if (loginIntent === 'admin' || userEmail === ADMIN_EMAIL) {
      return 'pending_admin';
    }
    if (!firebaseUser.emailVerified) {
      return 'verify_email';
    }
    return 'user';
  }, [firebaseUser, adminCheckReady, isAdmin, loginIntent, userEmail]);

  // Persist pending admin UID so Owner can approve in 1 click from Settings or activation card
  const pendingAdmin = useMemo(() => {
    if (activeRole === 'pending_admin' && firebaseUser) {
      const payload = { uid: firebaseUser.uid, email: firebaseUser.email || ADMIN_EMAIL };
      localStorage.setItem(PENDING_ADMIN_KEY, JSON.stringify(payload));
      return payload;
    }
    try {
      const raw = localStorage.getItem(PENDING_ADMIN_KEY);
      return raw ? (JSON.parse(raw) as { uid: string; email: string }) : null;
    } catch {
      return null;
    }
  }, [activeRole, firebaseUser]);

  // Public catalog listeners (config, services, rewards)
  useEffect(() => {
    const unsubCfg = onSnapshot(
      doc(firestoreDb, 'config', 'business'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as StoredConfigDoc;
        setCfgState({
          name: data.name || DEFAULT_CFG.name,
          logo: data.logo ?? DEFAULT_CFG.logo,
          contact: data.contact || DEFAULT_CFG.contact,
          open: data.open || DEFAULT_CFG.open,
          close: data.close || DEFAULT_CFG.close,
          days: data.days || DEFAULT_CFG.days,
          slot: Number(data.slot) || DEFAULT_CFG.slot,
        });
        if (Array.isArray(data.addons) && data.addons.length > 0) {
          setAddonsState(data.addons.map((a) => [a.name, Number(a.price) || 0]));
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'config/business'),
    );

    const unsubServices = onSnapshot(
      query(collection(firestoreDb, 'services'), limit(50)),
      (snap) => {
        if (snap.empty) {
          setServicesState(defaultServices());
          return;
        }
        const items = snap.docs
          .map((d) => d.data() as Service)
          .sort((a, b) => a.id.localeCompare(b.id));
        setServicesState(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'services'),
    );

    const unsubRewards = onSnapshot(
      query(collection(firestoreDb, 'rewards'), limit(50)),
      (snap) => {
        if (snap.empty) {
          setRewardsState(DEFAULT_REWARDS);
          return;
        }
        const items = snap.docs
          .map((d) => d.data() as Reward)
          .sort((a, b) => a.pts - b.pts);
        setRewardsState(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'rewards'),
    );

    return () => {
      unsubCfg();
      unsubServices();
      unsubRewards();
    };
  }, []);

  // Reviews listener (filtered to active `on == true` for non-admins to obey security rules)
  useEffect(() => {
    const revQuery =
      activeRole === 'admin'
        ? query(collection(firestoreDb, 'reviews'), limit(50))
        : query(collection(firestoreDb, 'reviews'), where('on', '==', true), limit(50));

    const unsub = onSnapshot(
      revQuery,
      (snap) => {
        if (snap.empty && activeRole !== 'admin') {
          setReviewsState(defaultReviews());
          return;
        }
        const items = snap.docs.map((d) => d.data() as OwnerReview);
        setReviewsState(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reviews'),
    );

    return unsub;
  }, [activeRole]);

  // Ensure verified customer document exists in Firestore
  useEffect(() => {
    if (activeRole !== 'user' || !firebaseUser) return;
    let cancelled = false;

    const ensureUserDoc = async () => {
      const userRef = doc(firestoreDb, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists() && !cancelled) {
          let pendingName = '';
          let pendingPhone = '';
          try {
            const raw = sessionStorage.getItem(PENDING_REG_KEY);
            if (raw) {
              const parsed = JSON.parse(raw) as { name?: string; phone?: string };
              pendingName = parsed.name || '';
              pendingPhone = parsed.phone || '';
              sessionStorage.removeItem(PENDING_REG_KEY);
            }
          } catch {
            // ignore
          }
          const email = (firebaseUser.email || '').toLowerCase();
          const name = (pendingName || firebaseUser.displayName || email.split('@')[0] || 'Pelanggan').slice(0, 80);
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            name,
            email,
            phone: pendingPhone.slice(0, 30),
            photo: (firebaseUser.photoURL || '').slice(0, 400000),
            points: 0,
            earned: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    };

    void ensureUserDoc();
    return () => {
      cancelled = true;
    };
  }, [activeRole, firebaseUser]);

  // Auto-seed default catalog once when Admin connects to an empty database
  const seedCatalogDefaults = useCallback(async () => {
    const batch = writeBatch(firestoreDb);
    batch.set(doc(firestoreDb, 'config', 'business'), {
      ...DEFAULT_CFG,
      addons: DEFAULT_ADDONS.map(([name, price]) => ({ name, price })),
      updatedAt: serverTimestamp(),
    });
    for (const s of defaultServices()) {
      batch.set(doc(firestoreDb, 'services', s.id), {
        ...s,
        updatedAt: serverTimestamp(),
      });
    }
    for (const r of DEFAULT_REWARDS) {
      batch.set(doc(firestoreDb, 'rewards', r.id), {
        ...r,
        updatedAt: serverTimestamp(),
      });
    }
    for (const rev of defaultReviews()) {
      batch.set(doc(firestoreDb, 'reviews', rev.id), {
        ...rev,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }, []);

  useEffect(() => {
    if (activeRole !== 'admin' || catalogSeededRef.current) return;
    catalogSeededRef.current = true;
    void (async () => {
      try {
        const cfgSnap = await getDoc(doc(firestoreDb, 'config', 'business'));
        if (!cfgSnap.exists()) {
          await seedCatalogDefaults();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'config/business');
      }
    })();
  }, [activeRole, seedCatalogDefaults]);

  // Real-time listeners for Customer or Admin operational data
  useEffect(() => {
    if (!firebaseUser) return;

    if (activeRole === 'user') {
      const uidVal = firebaseUser.uid;
      const unsubUser = onSnapshot(
        doc(firestoreDb, 'users', uidVal),
        (snap) => {
          if (!snap.exists()) {
            setCurrentUserDoc(null);
            return;
          }
          const d = snap.data() as {
            uid: string;
            name: string;
            email: string;
            phone: string;
            photo: string;
            points: number;
            earned: number;
          };
          setCurrentUserDoc({
            id: d.uid,
            name: d.name,
            email: d.email,
            phone: d.phone,
            photo: d.photo,
            points: d.points,
            earned: d.earned,
          });
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uidVal}`),
      );

      const unsubHist = onSnapshot(
        query(collection(firestoreDb, 'pointHistory'), where('uid', '==', uidVal), limit(100)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<PointHistory, 'id'>) }))
            .sort((a, b) => b.d.localeCompare(a.d));
          setHistoryList(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'pointHistory'),
      );

      const unsubRed = onSnapshot(
        query(collection(firestoreDb, 'redemptions'), where('uid', '==', uidVal), limit(100)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<RedemptionRecord, 'id'>) }))
            .sort((a, b) => b.d.localeCompare(a.d));
          setRedemptionsList(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'redemptions'),
      );

      const unsubBookings = onSnapshot(
        query(collection(firestoreDb, 'bookings'), where('uid', '==', uidVal), limit(100)),
        (snap) => {
          setBookingsState(snap.docs.map((d) => d.data() as Booking));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'bookings'),
      );

      const unsubSlots = onSnapshot(
        query(collection(firestoreDb, 'bookedSlots'), where('date', '>=', iso()), limit(200)),
        (snap) => {
          setBookedSlotsState(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookedSlot, 'id'>) })),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'bookedSlots'),
      );

      return () => {
        unsubUser();
        unsubHist();
        unsubRed();
        unsubBookings();
        unsubSlots();
      };
    }

    if (activeRole === 'admin') {
      const unsubUsers = onSnapshot(
        query(collection(firestoreDb, 'users'), limit(100)),
        (snap) => {
          setUsersRaw(
            snap.docs.map((docSnap) => {
              const d = docSnap.data() as {
                uid: string;
                name: string;
                email: string;
                phone: string;
                photo: string;
                points: number;
                earned: number;
              };
              return {
                id: d.uid,
                name: d.name,
                email: d.email,
                phone: d.phone,
                photo: d.photo,
                points: d.points,
                earned: d.earned,
              };
            }),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
      );

      const unsubHist = onSnapshot(
        query(collection(firestoreDb, 'pointHistory'), limit(200)),
        (snap) => {
          setHistoryList(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PointHistory, 'id'>) })),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'pointHistory'),
      );

      const unsubRed = onSnapshot(
        query(collection(firestoreDb, 'redemptions'), limit(100)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<RedemptionRecord, 'id'>) }))
            .sort((a, b) => b.d.localeCompare(a.d));
          setRedemptionsList(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'redemptions'),
      );

      const unsubBookings = onSnapshot(
        query(collection(firestoreDb, 'bookings'), limit(100)),
        (snap) => {
          setBookingsState(snap.docs.map((d) => d.data() as Booking));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'bookings'),
      );

      return () => {
        unsubUsers();
        unsubHist();
        unsubRed();
        unsubBookings();
      };
    }
  }, [activeRole, firebaseUser]);

  // Assemble unified Database view model for existing UI components
  const db: Database = useMemo(() => {
    const base = createInitialDatabaseState();
    const histByUser = new Map<string, PointHistory[]>();
    for (const h of historyList) {
      if (!h.uid) continue;
      const arr = histByUser.get(h.uid) || [];
      arr.push(h);
      histByUser.set(h.uid, arr);
    }
    const redByUser = new Map<string, RedemptionRecord[]>();
    for (const r of redemptionsList) {
      if (!r.uid) continue;
      const arr = redByUser.get(r.uid) || [];
      arr.push(r);
      redByUser.set(r.uid, arr);
    }

    const users: User[] = usersRaw.map((u) => ({
      ...u,
      hist: (histByUser.get(u.id) || []).slice().sort((a, b) => b.d.localeCompare(a.d)),
      red: (redByUser.get(u.id) || []).slice().sort((a, b) => b.d.localeCompare(a.d)),
    }));

    return {
      ...base,
      users,
      services: servicesState,
      addons: addonsState,
      rewards: rewardsState,
      bookings: bookingsState,
      bookedSlots: bookedSlotsState,
      redemptions: redemptionsList,
      reviews: reviewsState,
      cfg: cfgState,
    };
  }, [
    usersRaw,
    historyList,
    redemptionsList,
    servicesState,
    addonsState,
    rewardsState,
    bookingsState,
    bookedSlotsState,
    reviewsState,
    cfgState,
  ]);

  const currentUser: User | null = useMemo(() => {
    if (!currentUserDoc) return null;
    return {
      ...currentUserDoc,
      hist: historyList,
      red: redemptionsList,
    };
  }, [currentUserDoc, historyList, redemptionsList]);

  const handleLogout = async () => {
    await signOut(auth);
    setDetailBooking(null);
    setUserTab('home');
    setAdminTab('overview');
    notify('Anda telah log keluar.');
  };

  const handleGrantAdmin = async (targetUid: string, targetEmail: string) => {
    try {
      await setDoc(doc(firestoreDb, 'admins', targetUid), {
        uid: targetUid,
        email: targetEmail,
        role: 'admin',
        createdAt: serverTimestamp(),
      });
      if (pendingAdmin?.uid === targetUid) {
        localStorage.removeItem(PENDING_ADMIN_KEY);
      }
      notify(`Akses admin diberi kepada ${targetEmail}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${targetUid}`);
    }
  };

  const handleOwnerApprovePending = async () => {
    if (!firebaseUser) return;
    const pendingTarget = { uid: firebaseUser.uid, email: firebaseUser.email || ADMIN_EMAIL };
    setActionBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const ownerEmail = (cred.user.email || '').toLowerCase();
      if (ownerEmail !== OWNER_EMAIL) {
        notify(`Sila pilih akaun Owner (${OWNER_EMAIL}) untuk meluluskan admin.`);
        setActionBusy(false);
        return;
      }
      await setDoc(doc(firestoreDb, 'admins', pendingTarget.uid), {
        uid: pendingTarget.uid,
        email: pendingTarget.email.toLowerCase(),
        role: 'admin',
        createdAt: serverTimestamp(),
      });
      localStorage.removeItem(PENDING_ADMIN_KEY);
      handleIntentChange('admin');
      notify(`Akses ${pendingTarget.email} diluluskan! Anda kini berada dalam Panel Admin.`);
    } catch (err) {
      console.error(err);
      notify('Gagal mengesahkan akses Owner. Sila cuba lagi.');
    } finally {
      setActionBusy(false);
    }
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

  const handleSubmitBooking = async (newBooking: Booking) => {
    try {
      const batch = writeBatch(firestoreDb);
      const minsInt = Math.round(newBooking.mins);
      batch.set(doc(firestoreDb, 'bookings', newBooking.id), {
        id: newBooking.id,
        uid: newBooking.uid,
        cust: newBooking.cust,
        phone: newBooking.phone,
        sname: newBooking.sname,
        car: newBooking.car,
        addons: newBooking.addons,
        date: newBooking.date,
        time: newBooking.time,
        mins: minsInt,
        price: newBooking.price,
        status: 'Pending',
        notes: newBooking.notes,
        loc: newBooking.loc,
        photos: newBooking.photos || [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(firestoreDb, 'bookedSlots', newBooking.id), {
        uid: newBooking.uid,
        date: newBooking.date,
        time: newBooking.time,
        mins: minsInt,
        status: 'Pending',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setDraft({ car: 0, date: iso(), method: 0, addons: [], photos: ['', '', '', ''] });
      setUserTab('home');
      notify(`Tempahan ${newBooking.id} dihantar. Menunggu pengesahan.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `bookings/${newBooking.id}`);
    }
  };

  const handleUpdateBookingStatus = async (id: string, nextStatus: BookingStatus) => {
    const target = db.bookings.find((b) => b.id === id);
    if (!target || target.status === nextStatus) return;

    const shouldAwardPoints = nextStatus === 'Completed' && target.status !== 'Completed';
    const targetUser = db.users.find((u) => u.id === target.uid);
    const ptsEarned = Math.round(target.price);

    try {
      const batch = writeBatch(firestoreDb);
      batch.update(doc(firestoreDb, 'bookings', id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(firestoreDb, 'bookedSlots', id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (shouldAwardPoints && targetUser && ptsEarned > 0) {
        batch.update(doc(firestoreDb, 'users', target.uid), {
          points: targetUser.points + ptsEarned,
          earned: targetUser.earned + ptsEarned,
          updatedAt: serverTimestamp(),
        });
        const histId = uid('H');
        batch.set(doc(firestoreDb, 'pointHistory', histId), {
          uid: target.uid,
          d: iso(),
          t: `Tempahan selesai (${target.id})`,
          p: ptsEarned,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();

      if (detailBooking?.id === id) {
        setDetailBooking({ ...detailBooking, status: nextStatus });
      }
      if (shouldAwardPoints) {
        notify(`Tempahan ${id} selesai. +${ptsEarned} mata dikreditkan.`);
      } else if (nextStatus === 'Approved') {
        notify(`Tempahan ${id} disahkan.`);
      } else {
        notify(`Status tempahan ${id} dikemas kini kepada ${nextStatus}.`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    }
  };

  const handleRedeemReward = async (rw: Reward) => {
    if (!currentUser || currentUser.points < rw.pts) {
      notify('Mata tidak mencukupi.');
      return;
    }
    const code = uid('LQM-');
    const redId = uid('RD');
    const histId = uid('H');
    const ptsInt = Math.round(rw.pts);

    try {
      const batch = writeBatch(firestoreDb);
      batch.update(doc(firestoreDb, 'users', currentUser.id), {
        points: currentUser.points - ptsInt,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(firestoreDb, 'redemptions', redId), {
        uid: currentUser.id,
        userName: currentUser.name,
        d: iso(),
        n: rw.name,
        code,
        pts: ptsInt,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(firestoreDb, 'pointHistory', histId), {
        uid: currentUser.id,
        d: iso(),
        t: `Tebus ${rw.name}`,
        p: -ptsInt,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      notify(`Berjaya tebus ${rw.name}! Kod baucar: ${code}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `redemptions/${redId}`);
    }
  };

  const handleUpdateProfile = async (patch: Partial<User>) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(firestoreDb, 'users', currentUser.id), {
        name: (patch.name ?? currentUser.name).slice(0, 80),
        phone: (patch.phone ?? currentUser.phone).slice(0, 30),
        photo: (patch.photo ?? currentUser.photo).slice(0, 400000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.id}`);
    }
  };

  const handleChangePassword = async (oldPass: string, newPass: string): Promise<boolean> => {
    if (!firebaseUser || !firebaseUser.email) return false;
    try {
      const credential = EmailAuthProvider.credential(firebaseUser.email, oldPass);
      await reauthenticateWithCredential(firebaseUser, credential);
      await updatePassword(firebaseUser, newPass);
      return true;
    } catch {
      return false;
    }
  };

  const handleAdjustPoints = async (userId: string, delta: number, reason: string) => {
    const targetUser = db.users.find((u) => u.id === userId);
    if (!targetUser) return;
    const deltaInt = Math.round(delta);
    if (deltaInt === 0) return;

    const nextPts = Math.max(0, targetUser.points + deltaInt);
    const nextEarned = deltaInt > 0 ? targetUser.earned + deltaInt : targetUser.earned;
    const histId = uid('H');

    try {
      const batch = writeBatch(firestoreDb);
      batch.update(doc(firestoreDb, 'users', userId), {
        points: nextPts,
        earned: nextEarned,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(firestoreDb, 'pointHistory', histId), {
        uid: userId,
        d: iso(),
        t: reason.slice(0, 160),
        p: deltaInt,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleSaveService = async (srv: Service) => {
    try {
      await setDoc(doc(firestoreDb, 'services', srv.id), {
        id: srv.id,
        name: srv.name,
        desc: srv.desc,
        prices: srv.prices.map((p) => Number(p) || 0),
        mins: Math.round(srv.mins),
        img: srv.img,
        on: srv.on,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `services/${srv.id}`);
    }
  };

  const handleToggleService = async (id: string) => {
    const target = db.services.find((s) => s.id === id);
    if (!target) return;
    try {
      await updateDoc(doc(firestoreDb, 'services', id), {
        on: !target.on,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `services/${id}`);
    }
  };

  const handleDeleteService = async (id: string) => {
    try {
      await deleteDoc(doc(firestoreDb, 'services', id));
      notify('Servis dipadam.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `services/${id}`);
    }
  };

  const handleSaveReview = async (rev: OwnerReview, isEdit: boolean) => {
    try {
      if (isEdit) {
        await updateDoc(doc(firestoreDb, 'reviews', rev.id), {
          car: rev.car,
          pkg: rev.pkg,
          rating: Math.round(rev.rating),
          title: rev.title,
          comment: rev.comment,
          ownerName: rev.ownerName,
          date: rev.date,
          img: rev.img,
          on: rev.on,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(firestoreDb, 'reviews', rev.id), {
          ...rev,
          rating: Math.round(rev.rating),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `reviews/${rev.id}`);
    }
  };

  const handleToggleReview = async (id: string) => {
    const target = db.reviews.find((r) => r.id === id);
    if (!target) return;
    try {
      await updateDoc(doc(firestoreDb, 'reviews', id), {
        on: !target.on,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reviews/${id}`);
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await deleteDoc(doc(firestoreDb, 'reviews', id));
      notify('Review owner dipadam.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reviews/${id}`);
    }
  };

  const handleSaveReward = async (rw: Reward) => {
    try {
      await setDoc(doc(firestoreDb, 'rewards', rw.id), {
        id: rw.id,
        name: rw.name,
        pts: Math.round(rw.pts),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rewards/${rw.id}`);
    }
  };

  const handleDeleteReward = async (id: string) => {
    try {
      await deleteDoc(doc(firestoreDb, 'rewards', id));
      notify('Ganjaran dipadam.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `rewards/${id}`);
    }
  };

  const handleSaveCfg = async (nextCfg: BusinessConfig) => {
    try {
      await setDoc(doc(firestoreDb, 'config', 'business'), {
        name: nextCfg.name,
        logo: nextCfg.logo,
        contact: nextCfg.contact,
        open: nextCfg.open,
        close: nextCfg.close,
        days: nextCfg.days,
        slot: Math.round(nextCfg.slot),
        addons: addonsState.map(([name, price]) => ({ name, price })),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/business');
    }
  };

  const handleRestoreCatalogDefaults = async () => {
    try {
      await seedCatalogDefaults();
      notify('Katalog servis, ganjaran, dan tetapan lalai dipulihkan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/business');
    }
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
    if (!authReady || (firebaseUser && !adminCheckReady)) {
      return (
        <motion.div
          key="screen-loading"
          {...viewMotionProps}
          className="min-h-[100dvh] flex items-center justify-center p-6"
        >
          <div className="text-center space-y-3">
            <div className="mx-auto h-8 w-8 rounded-full border-2 border-[#67b4ff] border-t-transparent animate-spin" />
            <p className="text-xs text-[#9cb6df]">Menyambung ke pelayan Luqmax...</p>
          </div>
        </motion.div>
      );
    }

    if (!firebaseUser) {
      return (
        <motion.div key="screen-auth" {...viewMotionProps}>
          <AuthView cfg={db.cfg} onIntentChange={handleIntentChange} onNotify={notify} />
        </motion.div>
      );
    }

    if (activeRole === 'verify_email') {
      return (
        <motion.div
          key="screen-verify-email"
          {...viewMotionProps}
          className="min-h-[100dvh] safe-area-root flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md glass-panel p-6 sm:p-8 space-y-4 text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2e7bff]/20 border border-[#67b4ff]/40 text-[#96d2ff]">
              <MailCheck className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-extrabold text-white">Sahkan Emel Anda</h1>
            <p className="text-xs sm:text-sm text-[#c8dcff] leading-relaxed">
              Pautan pengesahan telah dihantar ke{' '}
              <span className="font-semibold text-white">{firebaseUser.email}</span>. Klik pautan
              dalam emel tersebut sebelum meneruskan tempahan.
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={actionBusy}
                onClick={async () => {
                  setActionBusy(true);
                  try {
                    await reload(firebaseUser);
                    await firebaseUser.getIdToken(true);
                    setFirebaseUser({ ...firebaseUser } as FirebaseUser);
                    if (auth.currentUser?.emailVerified) {
                      notify('Emel disahkan! Selamat datang ke Luqmax.');
                    } else {
                      notify('Emel belum disahkan lagi. Sila semak peti masuk / spam anda.');
                    }
                  } finally {
                    setActionBusy(false);
                  }
                }}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Saya sudah sahkan emel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={async () => {
                  setActionBusy(true);
                  try {
                    await sendEmailVerification(firebaseUser);
                    notify('Emel pengesahan baharu telah dihantar.');
                  } catch {
                    notify('Sila tunggu sebentar sebelum menghantar semula.');
                  } finally {
                    setActionBusy(false);
                  }
                }}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer"
              >
                Hantar semula emel pengesahan
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full min-h-[42px] rounded-xl border border-rose-400/35 bg-rose-500/10 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                Log keluar
              </button>
            </div>
          </div>
        </motion.div>
      );
    }

    if (activeRole === 'pending_admin') {
      return (
        <motion.div
          key="screen-pending-admin"
          {...viewMotionProps}
          className="min-h-[100dvh] safe-area-root flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md glass-panel p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-300 shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-lg font-extrabold text-white">Pengaktifan Akses Admin</h1>
                <p className="text-xs text-[#9cb6df]">{firebaseUser.email}</p>
              </div>
            </div>

            <p className="text-xs text-[#c8dcff] leading-relaxed">
              Akaun admin baharu ini perlu disahkan oleh pemilik projek ({OWNER_EMAIL}) atau
              ditambah ke koleksi <span className="font-mono text-[#96d2ff]">admins</span> di
              Firestore sekali sahaja demi keselamatan pangkalan data.
            </p>

            <div className="rounded-xl border border-white/15 bg-black/30 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] text-[#9cb6df]">Firebase Auth UID</p>
                <p className="text-xs font-mono text-white truncate">{firebaseUser.uid}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(firebaseUser.uid);
                  setCopiedUid(true);
                  notify('UID disalin.');
                  setTimeout(() => setCopiedUid(false), 2000);
                }}
                className="min-h-[36px] px-3 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {copiedUid ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                Salin
              </button>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleOwnerApprovePending()}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-bold text-white cursor-pointer"
              >
                Luluskan dengan Google Owner ({OWNER_EMAIL})
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={async () => {
                  setActionBusy(true);
                  try {
                    await reload(firebaseUser);
                    await firebaseUser.getIdToken(true);
                    const snap = await getDoc(doc(firestoreDb, 'admins', firebaseUser.uid));
                    if (snap.exists() || firebaseUser.emailVerified) {
                      setHasAdminDoc(snap.exists());
                      setFirebaseUser({ ...firebaseUser } as FirebaseUser);
                      notify('Akses admin aktif!');
                    } else {
                      notify('Akses belum diaktifkan lagi.');
                    }
                  } finally {
                    setActionBusy(false);
                  }
                }}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Semak status pengaktifan
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full min-h-[42px] rounded-xl border border-rose-400/35 bg-rose-500/10 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                Log keluar
              </button>
            </div>
          </div>
        </motion.div>
      );
    }

    if (activeRole === 'admin') {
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
                            active
                              ? 'text-white bg-[#2e7bff] shadow shadow-[#2e7bff]/30'
                              : 'text-[#c8dcff] hover:bg-white/5 hover:text-white'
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
                      onClick={() => void handleLogout()}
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
                onClick={() => void handleLogout()}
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
                    onRestoreCatalogDefaults={handleRestoreCatalogDefaults}
                    onGrantAdmin={handleGrantAdmin}
                    pendingAdmin={pendingAdmin}
                    onNotify={notify}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>
          </main>
        </motion.div>
      );
    }

    if (!currentUser) {
      return (
        <motion.div
          key="screen-user-loading"
          {...viewMotionProps}
          className="min-h-[100dvh] flex items-center justify-center p-6"
        >
          <div className="text-center space-y-3">
            <div className="mx-auto h-8 w-8 rounded-full border-2 border-[#67b4ff] border-t-transparent animate-spin" />
            <p className="text-xs text-[#9cb6df]">Menyediakan profil anda...</p>
          </div>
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
              {userTab === 'home' ? (
                <HomeView
                  db={db}
                  user={currentUser}
                  onNavigate={setUserTab}
                  onSelectPackageForBooking={handleSelectPackageForBooking}
                  onOpenBookingDetail={setDetailBooking}
                  onUpdateBookingStatus={handleUpdateBookingStatus}
                />
              ) : null}
              {userTab === 'booking' ? (
                <BookingView
                  db={db}
                  user={currentUser}
                  draft={draft}
                  onChangeDraft={setDraft}
                  onSubmitBooking={handleSubmitBooking}
                  onNotify={notify}
                />
              ) : null}
              {userTab === 'reward' ? (
                <RewardView db={db} user={currentUser} onRedeem={handleRedeemReward} />
              ) : null}
              {userTab === 'profile' ? (
                <ProfileView
                  db={db}
                  user={currentUser}
                  onUpdateProfile={handleUpdateProfile}
                  onChangePassword={handleChangePassword}
                  onLogout={() => void handleLogout()}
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
