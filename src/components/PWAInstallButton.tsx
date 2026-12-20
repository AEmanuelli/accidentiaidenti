import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Modal } from './Modal';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage-soft"
      >
        <Download className="h-3.5 w-3.5" />
        Installer
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage-soft"
        >
          <Download className="h-3.5 w-3.5" />
          Installer
        </button>

        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Installer sur iPhone ou iPad"
          maxWidth="md"
        >
          <ol className="space-y-2.5 text-sm leading-relaxed text-ink">
            <li>
              1. Appuie sur le bouton <strong>Partager</strong> dans la barre de Safari.
            </li>
            <li>
              2. Fais défiler puis choisis <strong>Sur l’écran d’accueil</strong>.
            </li>
            <li>
              3. Confirme avec <strong>Ajouter</strong> pour retrouver ton jardin en un geste.
            </li>
          </ol>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="mt-5 w-full cursor-pointer rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Fermer
          </button>
        </Modal>
      </>
    );
  }

  return null;
}
