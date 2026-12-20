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
        Mett’ app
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
          Mett’ app
        </button>

        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Mett’ ncoppa a iPhone o iPad"
          maxWidth="md"
        >
          <ol className="space-y-2.5 text-sm leading-relaxed text-ink">
            <li>
              1. Tuocca ’o bottone <strong>Condividi</strong> dinto a Safari.
            </li>
            <li>
              2. Scinne abbascio e piglia <strong>Aggiungi alla schermata Home</strong>.
            </li>
            <li>
              3. Conferma cu <strong>Aggiungi</strong> e tiene ’o giardino tuo sempe a portata ’e mano.
            </li>
          </ol>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="mt-5 w-full cursor-pointer rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Chiude
          </button>
        </Modal>
      </>
    );
  }

  return null;
}
