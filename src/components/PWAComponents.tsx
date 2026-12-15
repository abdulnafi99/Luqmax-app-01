import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Share, WifiOff } from 'lucide-react';
import { Modal } from './Shared';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2e7bff]/20 border border-[#67b4ff]/45 text-[#96d2ff] font-semibold hover:bg-[#2e7bff]/30 transition cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[38px] px-3 text-xs' : 'min-h-[42px] px-3.5 text-xs'
        }`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Pasang App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2e7bff]/20 border border-[#67b4ff]/45 text-[#96d2ff] font-semibold hover:bg-[#2e7bff]/30 transition cursor-pointer whitespace-nowrap shrink-0 ${
            compact ? 'min-h-[38px] px-3 text-xs' : 'min-h-[42px] px-3.5 text-xs'
          }`}
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Pasang iOS</span>
        </button>

        <Modal
          open={showIOSGuide}
          title="Pasang di iPhone / iPad"
          onClose={() => setShowIOSGuide(false)}
        >
          <div className="space-y-3 text-sm text-[#c8dcff]">
            <p className="flex items-start gap-2">
              <span className="font-bold text-[#96d2ff] tabular-nums">1.</span>
              <span>
                Tekan butang <strong className="text-white inline-flex items-center gap-1"><Share className="h-3.5 w-3.5" aria-hidden="true" /> Share</strong> pada bar bawah pelayar Safari.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <span className="font-bold text-[#96d2ff] tabular-nums">2.</span>
              <span>
                Tatal ke bawah dan pilih <strong className="text-white">Add to Home Screen</strong>.
              </span>
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-br from-[#2e7bff] to-[#1a55cc] text-xs font-semibold text-white cursor-pointer"
              >
                Faham
              </button>
            </div>
          </div>
        </Modal>
      </>
    );
  }

  return null;
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline ? (
        <motion.div
          key="offline-banner"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={{ top: 'calc(0.75rem + env(safe-area-inset-top))' }}
          className="fixed left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-950/90 px-3.5 py-2 text-xs font-semibold text-amber-200 shadow-xl backdrop-blur-md whitespace-nowrap"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Mod Luar Talian — Data cache digunakan</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
