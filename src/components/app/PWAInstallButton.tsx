import { useEffect, useState } from "react";
import { Check, Download } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type InstallListener = (prompt: InstallPromptEvent | null, installed: boolean) => void;

let deferredPrompt: InstallPromptEvent | null = null;
let isInstalled = false;
const installListeners = new Set<InstallListener>();

function notifyInstallState() {
  installListeners.forEach((listener) => listener(deferredPrompt, isInstalled));
}

// Register globally: the browser may dispatch beforeinstallprompt before the
// visitor navigates to /app, so a page-local listener can miss the event.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    notifyInstallState();
  });
  window.addEventListener("appinstalled", () => {
    isInstalled = true;
    deferredPrompt = null;
    notifyInstallState();
  });
}

type PWAInstallButtonProps = { installLabel: string; guideLabel: string; installedLabel: string };

export function PWAInstallButton({ installLabel, guideLabel, installedLabel }: PWAInstallButtonProps) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(deferredPrompt);
  const [installed, setInstalled] = useState(isInstalled);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    if (standalone) setInstalled(true);
    const listener: InstallListener = (prompt, alreadyInstalled) => {
      setPromptEvent(prompt);
      setInstalled(alreadyInstalled || standalone);
    };
    installListeners.add(listener);
    return () => { installListeners.delete(listener); };
  }, []);

  async function handleInstall() {
    if (!promptEvent) {
      document.getElementById("install-help")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
    } catch {
      document.getElementById("install-help")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      deferredPrompt = null;
      setPromptEvent(null);
    }
  }

  return <button className="button-primary app-install-button" type="button" onClick={() => void handleInstall()} disabled={installed}>
    {installed ? <Check size={17}/> : <Download size={17}/>}
    {installed ? installedLabel : promptEvent ? installLabel : guideLabel}
  </button>;
}
