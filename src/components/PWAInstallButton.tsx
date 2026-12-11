import React, { useEffect, useState } from "react";
import { Check, Copy, Download, Smartphone, WifiOff, X } from "lucide-react";
import { downloadFile } from "../utils/soundAndNotify";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const GITHUB_APK_WORKFLOW = `name: Build Android APK (LIFEOS)

on:
  workflow_dispatch:
  push:
    branches: [main, master]

jobs:
  build-android-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Set up Java 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Install dependencies and build web bundle
        run: |
          npm install
          npm run build

      - name: Install Capacitor and add Android platform
        run: |
          npm install @capacitor/core @capacitor/cli @capacitor/android
          if [ ! -d "android" ]; then
            npx cap add android
          fi
          npx cap sync android

      - name: Build Debug APK
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Upload LIFEOS APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: LIFEOS-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
`;

const CAPACITOR_COMMANDS = `npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug`;

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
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

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Local IndexedDB active</span>
    </div>
  );
};

interface AndroidInstallModalProps {
  open: boolean;
  onClose: () => void;
}

export const AndroidInstallModal: React.FC<AndroidInstallModalProps> = ({ open, onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copiedKey, setCopiedKey] = useState<"" | "url" | "cmd">("");

  if (!open) return null;

  const currentUrl = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";

  const handleCopy = async (text: string, key: "url" | "cmd") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(""), 2000);
    } catch {
      // Clipboard fallback not needed; code block remains selectable
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-indigo-600 to-teal-600 text-white">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5" />
            <div>
              <h3 className="text-base font-bold leading-tight">Android App & APK Export</h3>
              <p className="text-xs text-white/85">Install on phone directly or build a standalone .apk</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto text-sm">
          {/* Option 1: Direct Phone Install (PWA) */}
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-emerald-900 dark:text-emerald-200 text-sm">
                1. Instant Android App Install (No PC Needed)
              </p>
              {isInstalled && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                  Installed
                </span>
              )}
            </div>

            {isInstallable ? (
              <div className="space-y-2">
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  Your browser is ready to install LIFEOS directly onto your home screen with offline support.
                </p>
                <button
                  onClick={() => void install()}
                  className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Install LIFEOS App Now
                </button>
              </div>
            ) : isIOS ? (
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                On iPhone/iPad Safari: tap the <strong>Share</strong> icon and choose{" "}
                <strong>Add to Home Screen</strong>.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  Open LIFEOS in <strong>Android Chrome</strong> (outside preview iframe), tap the{" "}
                  <strong>⋮ Menu</strong>, and select <strong>Install app</strong> /{" "}
                  <strong>Add to Home screen</strong>. It runs full-screen and offline like a native app.
                </p>
                <button
                  onClick={() => void handleCopy(currentUrl, "url")}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200 inline-flex items-center gap-1.5"
                >
                  {copiedKey === "url" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === "url" ? "App URL Copied" : "Copy App URL for Android Chrome"}
                </button>
              </div>
            )}
          </div>

          {/* Option 2: Real .APK Build via GitHub Actions or Capacitor */}
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/30 p-4 space-y-3">
            <p className="font-semibold text-indigo-950 dark:text-indigo-200 text-sm">
              2. Build Standalone .apk Installer File
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This web preview cannot compile native <code>.apk</code> binaries directly because Android SDK and Gradle are not present in a web server sandbox. Your exported codebase is already Capacitor-ready (<code>capacitor.config.json</code> + relative <code>dist/</code> assets):
            </p>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Method A — Free Cloud APK (GitHub Actions, No Android Studio needed)
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                The file <code>.github/workflows/build-android-apk.yml</code> is already included in this project. Push the exported project to GitHub and download <code>LIFEOS-debug-apk</code> from the <strong>Actions</strong> tab.
              </p>
              <button
                onClick={() =>
                  downloadFile("build-android-apk.yml", GITHUB_APK_WORKFLOW, "text/yaml;charset=utf-8")
                }
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download build-android-apk.yml
              </button>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-indigo-200/70 dark:border-indigo-900/50">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Method B — Local PC / Capacitor CLI Commands
                </p>
                <button
                  onClick={() => void handleCopy(CAPACITOR_COMMANDS, "cmd")}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-medium inline-flex items-center gap-1"
                >
                  {copiedKey === "cmd" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedKey === "cmd" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
                {CAPACITOR_COMMANDS}
              </pre>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end">
          <button
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setModalOpen(true);
          }
        }}
        title={isIOS ? "Install on iOS" : "Install Android App / Export APK"}
        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/80 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors"
      >
        <Smartphone className="w-4 h-4" />
        <span className="hidden sm:inline">{isInstallable ? "Install App" : "Android / APK"}</span>
      </button>

      <AndroidInstallModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};
