import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, Shield, UserCheck } from 'lucide-react';
import { iso, uid } from '../data/store';
import type { BusinessConfig, Database, Session, User } from '../types';
import { Logo, Modal } from './Shared';
import { PWAInstallButton } from './PWAComponents';

export function AuthView({
  cfg,
  db,
  onLogin,
  onRegister,
  onResetPass,
  onNotify,
}: {
  cfg: BusinessConfig;
  db: Database;
  onLogin: (ses: Session, keep: boolean, user?: User) => void;
  onRegister: (newUser: User) => void;
  onResetPass: (email: string, pass: string) => boolean;
  onNotify: (msg: string) => void;
}) {
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [keep, setKeep] = useState(true);

  const [regOpen, setRegOpen] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPass, setRegPass] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [fgEmail, setFgEmail] = useState('');
  const [fgPass, setFgPass] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const idTrim = identifier.trim();
    const idLower = idTrim.toLowerCase();

    if (role === 'admin') {
      if (idLower === 'admin@demo.com' && password === 'admin123') {
        onLogin({ role: 'admin' }, keep);
        return;
      }
      onNotify('Maklumat log masuk admin tidak sah.');
      return;
    }

    const found = db.users.find(
      (u) =>
        (u.email.toLowerCase() === idLower || u.phone === idTrim) &&
        u.pass === password,
    );
    if (!found) {
      onNotify('Emel/telefon atau kata laluan tidak sepadan.');
      return;
    }
    onLogin({ role: 'user', id: found.id }, keep, found);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const name = regName.trim();
    const email = regEmail.trim().toLowerCase();
    const phone = regPhone.trim();
    const pass = regPass;

    if (!name || !email || !phone || pass.length < 4) {
      onNotify('Sila lengkapkan semua maklumat (kata laluan minimum 4 aksara).');
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email || u.phone === phone)) {
      onNotify('Emel atau nombor telefon ini telah berdaftar.');
      return;
    }
    const newUser: User = {
      id: uid('U'),
      name,
      email,
      phone,
      pass,
      photo: '',
      points: 50,
      earned: 50,
      hist: [{ d: iso(), t: 'Bonus pendaftaran akaun', p: 50 }],
      red: [],
    };
    onRegister(newUser);
    setRegOpen(false);
    setRegName('');
    setRegEmail('');
    setRegPhone('');
    setRegPass('');
    onNotify('Akaun berjaya didaftarkan (+50 mata). Anda boleh log masuk sekarang.');
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onResetPass(fgEmail.trim().toLowerCase(), fgPass);
    if (!ok) {
      onNotify('Emel tidak ditemui dalam sistem.');
      return;
    }
    setForgotOpen(false);
    setFgEmail('');
    setFgPass('');
    onNotify('Kata laluan demo berjaya dikemas kini.');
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
            onClick={() => setRole('user')}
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
            onClick={() => setRole('admin')}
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
              {role === 'admin' ? 'Emel Admin' : 'Emel atau No. Telefon'}
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={role === 'admin' ? 'admin@demo.com' : 'user@demo.com atau 0123456789'}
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
            {role === 'user' ? (
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-[#96d2ff] hover:underline font-medium cursor-pointer"
              >
                Lupa kata laluan?
              </button>
            ) : null}
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-sm font-bold text-white shadow-lg shadow-[#2e7bff]/30 hover:brightness-110 transition cursor-pointer"
          >
            {role === 'admin' ? 'Log masuk sebagai Admin' : 'Log masuk'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-white/10 text-xs text-[#9cb6df] space-y-2">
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
                <span>Akaun demo: <span className="text-white font-mono">user@demo.com / 123456</span></span>
                <button
                  type="button"
                  onClick={() => setRegOpen(true)}
                  className="text-[#96d2ff] font-semibold hover:underline cursor-pointer shrink-0"
                >
                  Daftar baru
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
                Akaun demo admin: <span className="text-white font-mono">admin@demo.com / admin123</span>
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
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Kata laluan</label>
            <input
              type="password"
              value={regPass}
              onChange={(e) => setRegPass(e.target.value)}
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
              className="min-h-[44px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-sm font-semibold text-white cursor-pointer"
            >
              Daftar akaun
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={forgotOpen} title="Set semula kata laluan (Demo)" onClose={() => setForgotOpen(false)}>
        <form onSubmit={handleForgot} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Emel berdaftar</label>
            <input
              type="email"
              value={fgEmail}
              onChange={(e) => setFgEmail(e.target.value)}
              placeholder="user@demo.com"
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#c8dcff] mb-1">Kata laluan baharu</label>
            <input
              type="password"
              value={fgPass}
              onChange={(e) => setFgPass(e.target.value)}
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
              className="min-h-[44px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-sm font-semibold text-white cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
