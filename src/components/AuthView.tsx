import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { Lock, Shield, UserCheck } from 'lucide-react';
import { ADMIN_EMAIL } from '../data/store';
import { auth } from '../firebase';
import type { BusinessConfig } from '../types';
import { Logo, Modal } from './Shared';
import { PWAInstallButton } from './PWAComponents';

const PENDING_REG_KEY = 'luqmax_pending_reg';

function mapAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'Format emel tidak sah.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Emel atau kata laluan tidak sepadan.';
    case 'auth/email-already-in-use':
      return 'Emel ini telah berdaftar. Sila log masuk.';
    case 'auth/weak-password':
      return 'Kata laluan mestilah sekurang-kurangnya 6 aksara.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percubaan. Sila cuba sebentar lagi.';
    case 'auth/operation-not-allowed':
      return 'Log masuk Emel/Kata Laluan belum diaktifkan dalam Firebase Authentication.';
    case 'auth/popup-closed-by-user':
      return 'Tetingkap log masuk Google ditutup.';
    case 'auth/network-request-failed':
      return 'Tiada sambungan internet. Sila semak rangkaian anda.';
    default:
      return 'Gagal log masuk. Sila cuba lagi.';
  }
}

export function AuthView({
  cfg,
  onIntentChange,
  onNotify,
}: {
  cfg: BusinessConfig;
  onIntentChange: (intent: 'user' | 'admin') => void;
  onNotify: (msg: string) => void;
}) {
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);

  const [regOpen, setRegOpen] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPass, setRegPass] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [fgEmail, setFgEmail] = useState('');

  const applyPersistence = async () => {
    await setPersistence(auth, keep ? browserLocalPersistence : browserSessionPersistence);
  };

  const handleRoleSwitch = (nextRole: 'user' | 'admin') => {
    setRole(nextRole);
    onIntentChange(nextRole);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = identifier.trim().toLowerCase();
    if (!email || !password) {
      onNotify('Sila masukkan emel dan kata laluan.');
      return;
    }

    setBusy(true);
    try {
      await applyPersistence();
      onIntentChange(role);
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        role === 'admin' &&
        email === ADMIN_EMAIL &&
        (code === 'auth/user-not-found' || code === 'auth/invalid-credential') &&
        password.length >= 6
      ) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email, password);
          await updateProfile(cred.user, { displayName: 'Admin Luqmax' });
          try {
            await sendEmailVerification(cred.user);
          } catch {
            // Verification email best-effort
          }
          onNotify('Akaun Admin didaftarkan. Teruskan pengaktifan akses admin.');
          setBusy(false);
          return;
        } catch (createErr: unknown) {
          const createCode = (createErr as { code?: string })?.code || '';
          if (createCode === 'auth/email-already-in-use') {
            onNotify('Kata laluan admin tidak tepat.');
          } else {
            onNotify(mapAuthError(createCode));
          }
          setBusy(false);
          return;
        }
      }
      onNotify(mapAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async (intent: 'user' | 'admin') => {
    setBusy(true);
    try {
      await applyPersistence();
      onIntentChange(intent);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      onNotify(mapAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = regName.trim();
    const email = regEmail.trim().toLowerCase();
    const phone = regPhone.trim();
    const pass = regPass;

    if (!name || !email || !phone || pass.length < 6) {
      onNotify('Sila lengkapkan semua maklumat (kata laluan minimum 6 aksara).');
      return;
    }

    setBusy(true);
    try {
      await applyPersistence();
      onIntentChange('user');
      sessionStorage.setItem(PENDING_REG_KEY, JSON.stringify({ name, phone }));
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(cred.user, { displayName: name });
      await sendEmailVerification(cred.user);
      setRegOpen(false);
      setRegName('');
      setRegEmail('');
      setRegPhone('');
      setRegPass('');
      onNotify('Akaun didaftarkan! Sila semak emel anda untuk pautan pengesahan.');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      onNotify(mapAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = fgEmail.trim().toLowerCase();
    if (!email) {
      onNotify('Sila masukkan emel berdaftar.');
      return;
    }

    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setForgotOpen(false);
      setFgEmail('');
      onNotify('Pautan set semula kata laluan telah dihantar ke emel anda.');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      onNotify(mapAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] safe-area-root flex items-center justify-center p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md glass-panel p-6 sm:p-8 shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Logo cfg={cfg} />
          <div className="flex items-center gap-2">
            <PWAInstallButton compact />
            <span className="text-xs font-medium text-[#9cb6df]">{cfg.contact}</span>
          </div>
        </div>

        <div className="mt-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Selamat kembali
          </h1>
          <p className="mt-1 text-sm text-[#c8dcff]">
            Log masuk untuk mengurus tempahan penjagaan dalaman kereta anda.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-white/5 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => handleRoleSwitch('user')}
            className={`relative min-h-[42px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              role === 'user' ? 'text-white' : 'text-[#c8dcff] hover:text-white'
            }`}
          >
            {role === 'user' ? (
              <motion.span
                layoutId="auth-role-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-[#2e7bff] shadow"
              />
            ) : null}
            <UserCheck className="relative z-10 h-4 w-4" aria-hidden="true" />
            <span className="relative z-10">Pelanggan</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch('admin')}
            className={`relative min-h-[42px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              role === 'admin' ? 'text-white' : 'text-[#c8dcff] hover:text-white'
            }`}
          >
            {role === 'admin' ? (
              <motion.span
                layoutId="auth-role-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-[#2e7bff] shadow"
              />
            ) : null}
            <Shield className="relative z-10 h-4 w-4" aria-hidden="true" />
            <span className="relative z-10">Admin / Owner</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1.5">
              {role === 'admin' ? 'Emel Admin' : 'Emel'}
            </label>
            <input
              type="email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={role === 'admin' ? ADMIN_EMAIL : 'nama@emel.com'}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#67b4ff]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1.5">
              Kata laluan
            </label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 pr-10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#67b4ff]"
                required
              />
              <Lock className="h-4 w-4 text-white/35 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-[#c8dcff] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={keep}
                onChange={(e) => setKeep(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2e7bff]"
              />
              Ingat saya
            </label>
            <button
              type="button"
              onClick={() => {
                setFgEmail(identifier.includes('@') ? identifier : '');
                setForgotOpen(true);
              }}
              className="text-[#96d2ff] hover:underline font-medium cursor-pointer"
            >
              Lupa kata laluan?
            </button>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-sm font-bold text-white shadow-lg shadow-[#2e7bff]/30 hover:brightness-110 disabled:opacity-60 transition cursor-pointer"
          >
            {busy ? 'Sedang log masuk...' : role === 'admin' ? 'Log masuk sebagai Admin' : 'Log masuk'}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleSignIn(role)}
            className="w-full min-h-[44px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
              />
            </svg>
            {role === 'admin' ? 'Log masuk Owner (Google)' : 'Teruskan dengan Google'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-white/10 text-xs text-[#9cb6df]">
          <AnimatePresence mode="wait">
            {role === 'user' ? (
              <motion.div
                key="hint-user"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="flex items-center justify-between gap-2"
              >
                <span>Pelanggan baharu di Luqmax?</span>
                <button
                  type="button"
                  onClick={() => setRegOpen(true)}
                  className="text-[#96d2ff] font-semibold hover:underline cursor-pointer shrink-0"
                >
                  Daftar akaun baharu
                </button>
              </motion.div>
            ) : (
              <motion.p
                key="hint-admin"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                Akses pengurusan bengkel untuk akaun <span className="text-white font-mono">{ADMIN_EMAIL}</span> atau Owner berdaftar.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <Modal open={regOpen} title="Daftar akaun baharu" onClose={() => setRegOpen(false)}>
        <form onSubmit={handleRegister} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Nama penuh</label>
            <input
              type="text"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Emel</label>
            <input
              type="email"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="nama@emel.com"
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">No. Telefon</label>
            <input
              type="tel"
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
              placeholder="01XXXXXXXX"
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Kata laluan (min. 6 aksara)</label>
            <input
              type="password"
              value={regPass}
              onChange={(e) => setRegPass(e.target.value)}
              minLength={6}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setRegOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              Daftar akaun
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={forgotOpen} title="Set semula kata laluan" onClose={() => setForgotOpen(false)}>
        <form onSubmit={handleForgot} className="space-y-3.5">
          <p className="text-xs text-[#9cb6df]">
            Masukkan emel berdaftar anda. Kami akan menghantar pautan rasmi untuk menetapkan kata laluan baharu.
          </p>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Emel berdaftar</label>
            <input
              type="email"
              value={fgEmail}
              onChange={(e) => setFgEmail(e.target.value)}
              placeholder="nama@emel.com"
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              Hantar pautan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
