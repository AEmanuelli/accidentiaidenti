import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Coffee,
  Copy,
  Download,
  FileCheck2,
  Landmark,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Stamp,
  Ticket,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { playCheerfulMelody } from '../lib/assistantCommands';

interface ItalianSiteProps {
  onBackToMain: () => void;
  onToast: (msg: string) => void;
}

type ItalianTab = 'sportello' | 'scuse' | 'timbri' | 'pausa';

const QUEUE_NOTICES = [
  'Attesa stimata: 4 anni, 2 feste comandate e un cappuccino tiepido.',
  'Attenzione: l’impiegato dello sportello 3 sta valutando l’esistenza del lunedì.',
  'Avviso ufficiale: la stampante ha dichiarato sciopero per motivi filosofici.',
  'Consiglio del Ministero: approfitta della fila per sognare una vacanza al mare.',
  'Promemoria: nessuno ti sta osservando mentre guardi fuori dalla finestra.',
  'Priorità alta assegnata automaticamente a chi porta i cornetti caldi.',
];

const EXCUSE_RECIPIENTS = [
  'Il Capo',
  'La Zia',
  'Il Vicino',
  'Il Dentista',
  'L’Amministratore',
  'La Propria Coscienza',
  'Babu',
  'Nonna Mafalda',
  'Ploug',
  'Lucio Dalla',
  'Micka',
  'Bosco',
  'Milo',
  'Malina',
] as const;

const EXCUSE_STYLES = ['Solenne', 'Drammatico', 'Tecnico', 'Poetico'] as const;

type Recipient = (typeof EXCUSE_RECIPIENTS)[number];
type Style = (typeof EXCUSE_STYLES)[number];

const EXCUSE_BODIES: Record<Style, string[]> = {
  Solenne: [
    'per inderogabili ragioni di equilibrio cosmico e salvaguardia della dignità personale, la presenza del sottoscritto è temporaneamente sospesa fino a nuova circolare ministeriale.',
    'in virtù del Decreto Interno sul Recupero delle Energie Vitali, si certifica la piena e legittima necessità di rimandare qualsiasi incombenza a data da destinarsi.',
  ],
  Drammatico: [
    'una serie inaudita di micro-catastrofi domestiche — comprendenti una tazza rotta, una calza scomparsa e un vento decisamente sospetto — ha reso fisicamente impossibile ogni movimento produttivo.',
    'un piccione dallo sguardo profondamente giudicante ha bloccato l’uscita di casa per circa venti minuti, compromettendo irreversibilmente la tabella di marcia odierna.',
  ],
  Tecnico: [
    'a causa di una mancata sincronizzazione tra la volontà mattutina (ver. 1.0) e il server centrale del caffè espresso (errore 408: moka troppo lenta), il sistema richiede un riavvio completo.',
    'rilevato un sovraccarico anomalo di responsabilità non richieste sul nodo principale; la procedura di evasione pratica è stata messa in coda fino al raggiungimento della calma ottimale.',
  ],
  Poetico: [
    'oggi le nuvole scorrono troppo lente per correre dietro agli orologi: mi è dunque concesso restare un attimo a metà tra un sospiro e un buon pensiero.',
    'la moka ha cantato più forte della sveglia, e il buon senso impone di obbedire sempre alla melodia più gentile.',
  ],
};

interface MemoItem {
  id: number;
  code: string;
  title: string;
  dept: string;
  body: string;
}

const MEMOS: MemoItem[] = [
  {
    id: 1,
    code: 'PRAT. 042/CAFFE',
    title: 'Richiesta di secondo espresso prima delle 09:00',
    dept: 'Sezione Sogni & Risvegli',
    body: 'Il richiedente sostiene che la prima tazzina abbia agito solo come saluto di cortesia. Si richiede autorizzazione immediata per la seconda.',
  },
  {
    id: 2,
    code: 'PRAT. 118/SOFFITTO',
    title: 'Permesso straordinario per fissare il soffitto',
    dept: 'Direzione Generale della Pausa',
    body: 'Durata prevista: 12 minuti consecutivi, senza smartphone e senza sensi di colpa. Motivazione: riordino mentale generico.',
  },
  {
    id: 3,
    code: 'PRAT. 209/LUNEDI',
    title: 'Dichiarazione che il lunedì è troppo lungo',
    dept: 'Ufficio Calendari Ingiusti',
    body: 'Dopo attenta perizia cronometrica, il lunedì risulta percepito come composto da almeno 46 ore e 14 riunioni superflue.',
  },
  {
    id: 4,
    code: 'PRAT. 304/VICINO',
    title: 'Dimenticanza dignitosa del nome del vicino',
    dept: 'Sportello Relazioni di Pianerottolo',
    body: 'Si autorizza l’uso continuativo di formule universali quali «Ciao caro!», «Tutto bene?» e «Che bella giornata!» per i prossimi cinque anni.',
  },
  {
    id: 5,
    code: 'PRAT. 412/BISCOTTO',
    title: 'Consumo notturno di biscotto alle 23:42',
    dept: 'Commissariato Spuntini',
    body: 'Il soggetto dichiara di essere entrato in cucina «solo per bere un bicchiere d’acqua». Prove schiaccianti indicano presenza di briciole.',
  },
  {
    id: 6,
    code: 'PRAT. 999/DIETA',
    title: 'Rinvio della dieta al prossimo lunedì utile',
    dept: 'Istituto Studi Gastronomici',
    body: 'Verificata la presenza di pasta fresca e tiramisù nei dintorni, ogni restrizione viene tecnicamente sospesa fino a data simbolica.',
  },
];

interface DailyBulletin {
  day: number;
  label: string;
  short: string;
  code: string;
  traffico: string;
  piccioni: string;
  pasta: string;
  voglia: string;
}

const DAILY_BULLETINS: Record<number, DailyBulletin> = {
  0: {
    day: 0,
    label: 'Domenica',
    short: 'Dom',
    code: 'BOLL. DOM/07',
    traffico: 'Assenza totale di traffico mentale fino alle 16:00. Unica direttrice consentita: tavola-divano.',
    piccioni: 'Turnazione festiva sul campanile. Gli sguardi severi risultano ufficialmente sospesi fino a lunedì.',
    pasta: 'Ragù obbligatorio in ebollizione lenta dalla mattina. Ogni fretta costituisce violazione grave.',
    voglia: 'Non pervenuta. Si registra unicamente un alto indice di serenità post-prandiale.',
  },
  1: {
    day: 1,
    label: 'Lunedì',
    short: 'Lun',
    code: 'BOLL. LUN/01',
    traffico: 'Congestione severa tra le 08:30 e le 11:00. Consigliata deviazione immediata verso il secondo espresso.',
    piccioni: 'Pattugliamento straordinario sui balconi. Atteggiamento solenne confermato al 92%.',
    pasta: 'Soluzione di conforto rapida: aglio, olio e peperoncino con margine di sicurezza di 15 secondi.',
    voglia: 'Minimi storici settimanali. Il Ministero raccomanda di procedere unicamente per piccoli passi.',
  },
  2: {
    day: 2,
    label: 'Martedì',
    short: 'Mar',
    code: 'BOLL. MAR/02',
    traffico: 'Scorrevole fino al secondo pensiero della mattina, poi lieve ingorgo davanti alla scrivania.',
    piccioni: 'Attività diplomatica intensa in piazza. Tre esemplari segnalati in riunione sotto la finestra.',
    pasta: 'Al dente perfetto con margine di 14 secondi. Indice di approvazione familiare: elevato.',
    voglia: 'Stabile tra il «ci penso dopo» e il «facciamo una pausa prima».',
  },
  3: {
    day: 3,
    label: 'Mercoledì',
    short: 'Mer',
    code: 'BOLL. MER/03',
    traffico: 'Giornata di scollinamento. Circolazione regolare in corsia centrale, rallentamenti intorno alle 15:00.',
    piccioni: 'Ispezione aerea ordinaria a metà mattina. Nessun comunicato ufficiale diramato.',
    pasta: 'Ottima stella per il sugo semplice con basilico fresco e pane da scarpetta.',
    voglia: 'In lieve ripresa alle 10:30, seguita da assestamento prudente verso il fine settimana.',
  },
  4: {
    day: 4,
    label: 'Giovedì',
    short: 'Gio',
    code: 'BOLL. GIO/04',
    traffico: 'Rallentamenti dovuti a troppe ottime idee che non si decidono a lasciare la sala riunioni.',
    piccioni: 'Controllo rigoroso delle briciole nei pressi dei bar. Probabilità di sguardo inquisitore: 78%.',
    pasta: 'Tradizione confermata: gnocchi al forno altamente raccomandati su tutto il territorio.',
    voglia: 'Oscilla con dignità tra efficienza amministrativa e nostalgia del venerdì.',
  },
  5: {
    day: 5,
    label: 'Venerdì',
    short: 'Ven',
    code: 'BOLL. VEN/05',
    traffico: 'Deflusso accelerato a partire dalle 14:00. Tutte le urgenze non essenziali sono rinviate a lunedì.',
    piccioni: 'Volo leggero e sorveglianza ridotta. Si registrano i primi commenti distesi sul cornicione.',
    pasta: 'Via libera assoluto per spaghettata conviviale serale. Timer da rispettare con rigore.',
    voglia: 'Picco di entusiasmo alle 17:30, non rivolto alle pratiche in giacenza.',
  },
  6: {
    day: 6,
    label: 'Sabato',
    short: 'Sab',
    code: 'BOLL. SAB/06',
    traffico: 'Via libera verso il mercato rionale, la pasticceria e le commissioni facoltative.',
    piccioni: 'Presenza turistica ordinata intorno alle fontane. Livello di solennità contenuto.',
    pasta: 'Tempo abbondante a disposizione: autorizzata pasta fresca fatta a mano e pranzo senza orologio.',
    voglia: 'Eccellente per le passeggiate e le chiacchiere lunghe, ufficialmente non disponibile per i conti.',
  },
};

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildProtocol(): string {
  const num = 100 + Math.floor(Math.random() * 899);
  const year = new Date().getFullYear();
  return `PROT. N. ${year}/MPC-${num}`;
}

export function ItalianSite({ onBackToMain, onToast }: ItalianSiteProps) {
  const [tab, setTab] = useState<ItalianTab>('sportello');

  // Sportello state
  const [ticket, setTicket] = useState(47);
  const [notice, setNotice] = useState(QUEUE_NOTICES[0]);
  const [coffeeCount, setCoffeeCount] = useState(1284);
  const [stampedTotal, setStampedTotal] = useState(312);

  // Scuse state
  const [recipient, setRecipient] = useState<Recipient>('Il Capo');
  const [style, setStyle] = useState<Style>('Solenne');
  const [certificate, setCertificate] = useState(() => ({
    protocol: buildProtocol(),
    body: EXCUSE_BODIES.Solenne[0],
    date: new Date().toLocaleDateString('it-IT', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }),
    stamped: false,
  }));

  // Timbri desk state
  const [memoIdx, setMemoIdx] = useState(0);
  const [lastStamp, setLastStamp] = useState<'APPROVATO' | 'RINVIATO AL 2099' | 'RESPINTO' | null>(
    null
  );
  const [myStamped, setMyStamped] = useState(0);

  // Coffee timer state
  const [timerPreset, setTimerPreset] = useState(120);
  const [timeLeft, setTimeLeft] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);

  // Daily bulletin state (defaults automatically to today's weekday)
  const todayDay = new Date().getDay();
  const [selectedDay, setSelectedDay] = useState<number>(todayDay);
  const forecast = DAILY_BULLETINS[selectedDay] ?? DAILY_BULLETINS[todayDay] ?? DAILY_BULLETINS[1];

  useEffect(() => {
    if (!timerRunning) return;
    if (timeLeft <= 0) {
      setTimerRunning(false);
      playCheerfulMelody('bell');
      onToast('Pausa caffè completata! Il Ministero approva il ritorno graduale.');
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timeLeft, onToast]);

  const takeTicket = () => {
    setTicket((t) => t + 1);
    setNotice(randomFrom(QUEUE_NOTICES));
    setCoffeeCount((c) => c + 1);
  };

  const generateExcuse = () => {
    setCertificate({
      protocol: buildProtocol(),
      body: randomFrom(EXCUSE_BODIES[style]),
      date: new Date().toLocaleDateString('it-IT', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
      stamped: false,
    });
  };

  const stampCertificate = () => {
    setCertificate((prev) => ({ ...prev, stamped: true }));
    setStampedTotal((t) => t + 1);
    playCheerfulMelody('bell');
  };

  const copyCertificate = async () => {
    const full = `${certificate.protocol} — ${certificate.date}\nGentile destinatario: ${recipient}\n\nSi certifica che ${certificate.body}\n\n— Ministero delle Pause Caffè`;
    try {
      await navigator.clipboard.writeText(full);
      onToast('Certificato copiato negli appunti!');
    } catch {
      onToast('Impossibile copiare automaticamente.');
    }
  };

  const downloadCertificatePDF = () => {
    const pdfSafe = (value: string) =>
      value
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/\u2014/g, ' - ')
        .replace(/\u2013/g, '-');

    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const marginL = 26;
      const maxTextW = pageW - marginL * 2; // 158mm on A4 (210mm)

      // Parchment background
      doc.setFillColor(251, 248, 241);
      doc.rect(0, 0, pageW, pageH, 'F');

      // Double institutional navy border
      doc.setDrawColor(23, 40, 63);
      doc.setLineWidth(1.2);
      doc.rect(14, 14, pageW - 28, pageH - 28);
      doc.setLineWidth(0.4);
      doc.rect(17, 17, pageW - 34, pageH - 34);

      // Header eyebrow
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(161, 37, 37);
      doc.text('REPUBBLICA DELLA CALMA  ·  ENTE AUTONOMO', pageW / 2, 34, { align: 'center' });

      // Main ministry name
      doc.setFont('times', 'bold');
      doc.setFontSize(26);
      doc.setTextColor(23, 40, 63);
      doc.text(pdfSafe('Ministero delle Pause Caffè'), pageW / 2, 46, { align: 'center' });

      // Subtitle
      doc.setFont('times', 'italic');
      doc.setFontSize(16);
      doc.setTextColor(67, 81, 102);
      doc.text('Certificato di Legittimo Rinvio', pageW / 2, 56, { align: 'center' });

      // Divider rule
      doc.setDrawColor(23, 40, 63);
      doc.setLineWidth(0.6);
      doc.line(marginL, 63, pageW - marginL, 63);

      // Protocol & date row
      doc.setFont('courier', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(67, 81, 102);
      doc.text(pdfSafe(certificate.protocol), marginL, 73);
      doc.text(pdfSafe(certificate.date), pageW - marginL, 73, { align: 'right' });

      // Recipient & tone
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(23, 40, 63);
      doc.text('Spett.le:', marginL, 92);
      doc.setFont('helvetica', 'normal');
      const recipientLines = doc.splitTextToSize(pdfSafe(recipient), maxTextW - 24) as string[];
      doc.text(recipientLines, marginL + 22, 92);

      doc.setFont('helvetica', 'bold');
      doc.text('Oggetto:', marginL, 101);
      doc.setFont('helvetica', 'normal');
      const subjectLines = doc.splitTextToSize(
        pdfSafe(`Comunicazione ufficiale di tono ${style.toLowerCase()}`),
        maxTextW - 24
      ) as string[];
      doc.text(subjectLines, marginL + 22, 101);

      // Gold vertical bar + excuse text (font & size set BEFORE splitTextToSize)
      const quoteFontSize = 13.5;
      const quoteLineFactor = 1.45;
      const quoteMaxW = maxTextW - 14; // 144mm inside border
      doc.setFont('times', 'italic');
      doc.setFontSize(quoteFontSize);
      doc.setTextColor(23, 40, 63);
      const quoteLines = doc.splitTextToSize(
        pdfSafe(`"${'Si certifica che ' + certificate.body}"`),
        quoteMaxW
      ) as string[];
      const lineStepMm = quoteFontSize * 0.352778 * quoteLineFactor;
      const quoteStartY = 122;
      const quoteHeight = Math.max(lineStepMm, quoteLines.length * lineStepMm);

      doc.setDrawColor(168, 132, 53);
      doc.setLineWidth(1.4);
      doc.line(marginL + 2, quoteStartY - 5, marginL + 2, quoteStartY - 5 + quoteHeight + 2);
      doc.text(quoteLines, marginL + 8, quoteStartY, { lineHeightFactor: quoteLineFactor });

      // Validity note (set font & size BEFORE splitTextToSize!)
      const noteFontSize = 10.5;
      const noteY = Math.min(205, quoteStartY + quoteHeight + 16);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(noteFontSize);
      doc.setTextColor(67, 81, 102);
      const noteLines = doc.splitTextToSize(
        'Il presente documento ha validità morale immediata e non richiede alcuna ulteriore spiegazione davanti al caffè.',
        pageW - 52
      ) as string[];
      doc.text(noteLines, 26, noteY, { lineHeightFactor: 1.4 });

      // Signature block
      const sigY = 238;
      doc.setDrawColor(23, 40, 63);
      doc.setLineWidth(0.35);
      doc.line(26, sigY - 12, pageW - 26, sigY - 12);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(23, 40, 63);
      doc.text('La Direzione', 26, sigY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(67, 81, 102);
      doc.text('Ministero delle Pause Caffè', 26, sigY + 6);

      // Optional official red rubber stamp
      if (certificate.stamped) {
        doc.setDrawColor(161, 37, 37);
        doc.setTextColor(161, 37, 37);
        doc.setLineWidth(1.2);
        doc.rect(pageW - 86, sigY - 6, 56, 21);
        doc.setFont('courier', 'bold');
        doc.setFontSize(15);
        doc.text('APPROVATO', pageW - 58, sigY + 4, { align: 'center' });
        doc.setFontSize(7);
        doc.text('REGISTRATO', pageW - 58, sigY + 10.5, { align: 'center' });
      }

      // Footer
      doc.setFont('times', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(110, 110, 99);
      doc.text(pdfSafe('Documento ufficiale registrato presso l’Archivio Centrale del Ministero.'), pageW / 2, pageH - 22, {
        align: 'center',
      });

      const fileCode = certificate.protocol.replace(/[^A-Za-z0-9-]+/g, '-');
      doc.save(`Certificato-Scusa-${fileCode}.pdf`);
      onToast('PDF scaricato!');
    } catch (err) {
      console.error('PDF generation failed:', err);
      onToast('Errore durante la creazione del PDF.');
    }
  };

  const applyMemoStamp = (stamp: 'APPROVATO' | 'RINVIATO AL 2099' | 'RESPINTO') => {
    setLastStamp(stamp);
    setMyStamped((n) => n + 1);
    setStampedTotal((t) => t + 1);
  };

  const nextMemo = () => {
    setLastStamp(null);
    setMemoIdx((i) => (i + 1) % MEMOS.length);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const selectPreset = (seconds: number) => {
    setTimerRunning(false);
    setTimerPreset(seconds);
    setTimeLeft(seconds);
  };

  const resetBulletinToToday = () => {
    setSelectedDay(new Date().getDay());
  };

  const currentMemo = MEMOS[memoIdx];

  return (
    <div className="min-h-screen bg-[#f2ede2] text-[#17283f]">
      {/* Official institutional header */}
      <header className="border-b-4 border-double border-[#17283f] bg-[#fbf8f1]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border-2 border-[#17283f] bg-[#17283f] text-[#f2ede2]">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-[0.22em] text-[#a12525] uppercase">
                Ente Autonomo · Repubblica della Calma
              </p>
              <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight text-[#17283f] sm:text-3xl">
                Ministero delle Pause Caffè
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Cambio versione sito"
              className="inline-flex overflow-hidden rounded-sm border border-[#17283f] bg-[#f2ede2] text-xs font-bold"
            >
              <button
                type="button"
                onClick={onBackToMain}
                className="cursor-pointer px-3 py-1.5 text-[#17283f] transition-colors hover:bg-[#e5dfd2]"
              >
                NAP
              </button>
              <button
                type="button"
                aria-current="true"
                className="cursor-default bg-[#17283f] px-3 py-1.5 text-[#fbf8f1]"
              >
                IT
              </button>
            </div>
            <button
              type="button"
              onClick={onBackToMain}
              className="hidden cursor-pointer items-center gap-1.5 rounded-sm border border-[#17283f]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#17283f] transition-colors hover:border-[#17283f] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Accidenti ai denti
            </button>
          </div>
        </div>

        {/* Navigation strip */}
        <nav
          aria-label="Sezioni del Ministero"
          className="border-t border-[#17283f]/20 bg-[#17283f]"
        >
          <div className="mx-auto flex max-w-[1160px] gap-1 overflow-x-auto px-4 py-2 sm:px-8">
            {(
              [
                { id: 'sportello', label: 'Sportello Centrale', icon: Ticket },
                { id: 'scuse', label: 'Generatore di Scuse', icon: FileCheck2 },
                { id: 'timbri', label: 'Scrivania Timbri', icon: Stamp },
                { id: 'pausa', label: 'Pausa Caffè & Bollettino', icon: Coffee },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-sm px-3.5 py-2 text-xs font-semibold tracking-wide transition-colors ${
                    active
                      ? 'bg-[#fbf8f1] text-[#17283f]'
                      : 'text-[#e2ddd0] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 py-8 sm:px-8 md:py-10">
        {tab === 'sportello' && (
          <div className="space-y-8">
            <section className="grid gap-6 border-2 border-[#17283f] bg-[#fbf8f1] p-6 md:grid-cols-[1.25fr_0.75fr] md:p-8">
              <div className="flex flex-col justify-center">
                <p className="text-[11px] font-bold tracking-[0.2em] text-[#a12525] uppercase">
                  Avviso alla cittadinanza
                </p>
                <h2 className="font-display mt-2 text-4xl font-semibold leading-[1.08] text-[#17283f] sm:text-5xl">
                  Qui si approva ufficialmente il diritto di fare con calma.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#435166]">
                  Sportello unico per la tutela della pausa, il rilascio di certificazioni ufficiali, la gestione delle pratiche in giacenza e la misurazione rigorosa del tempo di riposo.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={takeTicket}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-[#a12525] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#821d1d]"
                  >
                    <Ticket className="h-4 w-4" />
                    Prendi il numeretto
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('scuse')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-sm border-2 border-[#17283f] bg-transparent px-4 py-2.5 text-sm font-bold text-[#17283f] transition-colors hover:bg-[#17283f] hover:text-white"
                  >
                    Crea una scusa ufficiale
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-sm border-2 border-dashed border-[#17283f]/40 bg-[#f2ede2] p-6 text-center">
                <p className="text-[10px] font-bold tracking-[0.22em] text-[#435166] uppercase">
                  Il tuo numero in coda
                </p>
                <div className="tabular-nums font-display mt-1 text-6xl font-bold text-[#a12525]">
                  #{ticket}
                </div>
                <p className="mt-3 text-xs leading-relaxed font-medium text-[#17283f]">
                  {notice}
                </p>
              </div>
            </section>

            <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                { label: 'Caffè approvati oggi', value: coffeeCount.toLocaleString('it-IT') },
                { label: 'Timbri ufficiali impressi', value: stampedTotal.toLocaleString('it-IT') },
                { label: 'Piccioni censiti in piazza', value: '42' },
                { label: 'Urgenze rimandate al 2099', value: '19' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="border border-[#17283f]/30 bg-[#fbf8f1] p-5"
                >
                  <div className="tabular-nums font-display text-3xl font-bold text-[#17283f] sm:text-4xl">
                    {stat.value}
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#435166]">{stat.label}</p>
                </div>
              ))}
            </section>

            <section className="grid gap-4 md:grid-cols-3">
              {[
                {
                  tabId: 'scuse' as ItalianTab,
                  title: 'Generatore di Scuse',
                  desc: 'Rilascia certificazioni ufficiali con numero di protocollo, timbro di convalida ed esportazione PDF.',
                  cta: 'Apri modulo',
                },
                {
                  tabId: 'timbri' as ItalianTab,
                  title: 'Scrivania Timbri',
                  desc: 'Esamina le pratiche assegnate al tuo sportello e apponi la decisione definitiva.',
                  cta: 'Apri scrivania',
                },
                {
                  tabId: 'pausa' as ItalianTab,
                  title: 'Pausa Caffè & Bollettino',
                  desc: 'Cronometro di precisione per la pausa regolamentare e bollettino aggiornato della giornata.',
                  cta: 'Vai al timer',
                },
              ].map((card) => (
                <button
                  key={card.tabId}
                  type="button"
                  onClick={() => setTab(card.tabId)}
                  className="group flex cursor-pointer flex-col items-start justify-between border border-[#17283f]/35 bg-[#fbf8f1] p-6 text-left transition-all hover:-translate-y-0.5 hover:border-[#17283f]"
                >
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#17283f]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#435166]">{card.desc}</p>
                  </div>
                  <span className="mt-5 text-xs font-bold tracking-wider text-[#a12525] uppercase group-hover:underline">
                    {card.cta} →
                  </span>
                </button>
              ))}
            </section>
          </div>
        )}

        {tab === 'scuse' && (
          <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
            <section className="space-y-5 border border-[#17283f]/35 bg-[#fbf8f1] p-6">
              <div>
                <h2 className="font-display text-3xl font-semibold text-[#17283f]">
                  Emissione Scusa Ufficiale
                </h2>
                <p className="mt-1 text-sm text-[#435166]">
                  Scegli destinatario e tono per ottenere un documento di totale autorevolezza.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-[11px] font-bold tracking-wider text-[#17283f] uppercase">
                  Destinatario
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {EXCUSE_RECIPIENTS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setRecipient(item)}
                      className={`cursor-pointer rounded-sm border px-3 py-2 text-xs font-semibold transition-colors ${
                        recipient === item
                          ? 'border-[#17283f] bg-[#17283f] text-white'
                          : 'border-[#17283f]/30 bg-white text-[#17283f] hover:border-[#17283f]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-[11px] font-bold tracking-wider text-[#17283f] uppercase">
                  Stile della giustificazione
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {EXCUSE_STYLES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setStyle(item)}
                      className={`cursor-pointer rounded-sm border px-3 py-2 text-xs font-semibold transition-colors ${
                        style === item
                          ? 'border-[#a12525] bg-[#a12525] text-white'
                          : 'border-[#17283f]/30 bg-white text-[#17283f] hover:border-[#a12525]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={generateExcuse}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-[#17283f] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0f1b2b]"
                >
                  <RefreshCw className="h-4 w-4" />
                  Genera nuova scusa
                </button>
                <button
                  type="button"
                  onClick={stampCertificate}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-[#a12525] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#821d1d]"
                >
                  <Stamp className="h-4 w-4" />
                  Timbra ora
                </button>
              </div>
            </section>

            <section className="relative overflow-hidden border-4 border-double border-[#17283f] bg-[#fffdf8] p-7 sm:p-10">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#17283f]/25 pb-4">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.22em] text-[#a12525] uppercase">
                    Repubblica della Calma
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#17283f]">
                    Certificato di Legittimo Rinvio
                  </h3>
                </div>
                <div className="text-right font-mono text-[11px] text-[#435166]">
                  <div>{certificate.protocol}</div>
                  <div>{certificate.date}</div>
                </div>
              </div>

              <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#17283f]">
                <p>
                  <strong>Spett.le:</strong> {recipient}
                </p>
                <p>
                  <strong>Oggetto:</strong> Comunicazione ufficiale di tono {style.toLowerCase()}
                </p>
                <p className="border-l-2 border-[#a88435] pl-4 font-display text-xl italic leading-snug text-[#17283f]">
                  «Si certifica che {certificate.body}»
                </p>
                <p className="text-xs text-[#435166]">
                  Il presente documento ha validità morale immediata e non richiede alcuna ulteriore spiegazione davanti al caffè.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-[#17283f]/20 pt-4">
                <div className="text-xs text-[#435166]">
                  <div className="font-semibold text-[#17283f]">La Direzione</div>
                  <div>Ministero delle Pause Caffè</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={downloadCertificatePDF}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-[#17283f] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0f1b2b]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Scarica PDF
                  </button>
                  <button
                    type="button"
                    onClick={copyCertificate}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[#17283f]/30 bg-[#f2ede2] px-3 py-1.5 text-xs font-semibold text-[#17283f] hover:border-[#17283f]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copia testo
                  </button>
                </div>
              </div>

              {certificate.stamped && (
                <div
                  aria-label="Timbro approvato"
                  className="animate-stamp-slam pointer-events-none absolute right-8 bottom-20 select-none rounded-sm border-4 border-[#a12525] px-4 py-1.5 text-center font-mono text-lg font-extrabold tracking-[0.18em] text-[#a12525]/90"
                >
                  APPROVATO
                  <div className="text-[9px] tracking-[0.22em]">REGISTRATO</div>
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'timbri' && (
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl font-semibold text-[#17283f]">
                  Scrivania Timbri
                </h2>
                <p className="mt-1 text-sm text-[#435166]">
                  Esamina la pratica sul tavolo e decidi con fermezza istituzionale.
                </p>
              </div>
              <div className="border border-[#17283f]/30 bg-[#fbf8f1] px-4 py-2 text-xs font-bold text-[#17283f]">
                Pratiche timbrate: <span className="tabular-nums text-[#a12525]">{myStamped}</span>
              </div>
            </div>

            <article className="relative min-h-[260px] overflow-hidden border-2 border-[#17283f] bg-[#fffdf8] p-7 sm:p-9">
              <div className="flex items-center justify-between border-b border-[#17283f]/20 pb-3 text-[11px] font-bold tracking-wider text-[#435166] uppercase">
                <span>{currentMemo.code}</span>
                <span>{currentMemo.dept}</span>
              </div>
              <h3 className="font-display mt-5 text-3xl font-semibold leading-tight text-[#17283f]">
                {currentMemo.title}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#435166]">{currentMemo.body}</p>

              {lastStamp && (
                <div className="animate-stamp-slam pointer-events-none absolute right-6 top-16 select-none rounded-sm border-4 border-[#a12525] bg-[#fffdf8]/80 px-4 py-2 text-center font-mono text-base font-extrabold tracking-[0.16em] text-[#a12525] sm:text-xl">
                  {lastStamp}
                </div>
              )}
            </article>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(['APPROVATO', 'RINVIATO AL 2099', 'RESPINTO'] as const).map((stamp) => (
                  <button
                    key={stamp}
                    type="button"
                    onClick={() => applyMemoStamp(stamp)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-4 py-2.5 text-xs font-bold tracking-wider text-white transition-opacity hover:opacity-90 ${
                      stamp === 'APPROVATO'
                        ? 'bg-[#2a5c43]'
                        : stamp === 'RINVIATO AL 2099'
                          ? 'bg-[#a88435]'
                          : 'bg-[#a12525]'
                    }`}
                  >
                    <Stamp className="h-3.5 w-3.5" />
                    {stamp}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={nextMemo}
                className="cursor-pointer rounded-sm border-2 border-[#17283f] bg-white px-4 py-2.5 text-xs font-bold text-[#17283f] hover:bg-[#17283f] hover:text-white"
              >
                Pratica successiva →
              </button>
            </div>
          </div>
        )}

        {tab === 'pausa' && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Real coffee break timer */}
            <section className="flex flex-col justify-between border-2 border-[#17283f] bg-[#fbf8f1] p-6 md:p-8">
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] text-[#a12525] uppercase">
                  Strumento certificato
                </p>
                <h2 className="font-display mt-1 text-3xl font-semibold text-[#17283f]">
                  Timer Pausa Caffè
                </h2>
                <p className="mt-1 text-sm text-[#435166]">
                  Misurazione ufficiale della pausa con segnale acustico al termine.
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {[
                    { label: 'Espresso (2 min)', sec: 120 },
                    { label: 'Pausa seria (5 min)', sec: 300 },
                    { label: 'Riflessione (10 min)', sec: 600 },
                  ].map((preset) => (
                    <button
                      key={preset.sec}
                      type="button"
                      onClick={() => selectPreset(preset.sec)}
                      className={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-semibold ${
                        timerPreset === preset.sec
                          ? 'border-[#17283f] bg-[#17283f] text-white'
                          : 'border-[#17283f]/30 bg-white text-[#17283f]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="tabular-nums my-8 text-center font-display text-7xl font-bold text-[#a12525]">
                  {formatTimer(timeLeft)}
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (timeLeft <= 0) setTimeLeft(timerPreset);
                    setTimerRunning((r) => !r);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-[#a12525] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#821d1d]"
                >
                  {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {timerRunning ? 'Metti in pausa' : 'Avvia pausa'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimeLeft(timerPreset);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-sm border-2 border-[#17283f] bg-white px-4 py-2.5 text-sm font-bold text-[#17283f] hover:bg-[#e5dfd2]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Azzera
                </button>
              </div>
            </section>

            {/* Daily bulletin bound to the day of the week */}
            <section className="flex flex-col justify-between border border-[#17283f]/35 bg-[#fbf8f1] p-6 md:p-8">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.22em] text-[#a12525] uppercase">
                      Bollettino ufficiale · {forecast.code}
                    </p>
                    <h2 className="font-display mt-1 text-3xl font-semibold text-[#17283f]">
                      Edizione di {forecast.label}
                    </h2>
                  </div>
                  {selectedDay !== todayDay && (
                    <button
                      type="button"
                      onClick={resetBulletinToToday}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-[#17283f] bg-white px-3 py-1.5 text-xs font-bold text-[#17283f] hover:bg-[#17283f] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Oggi
                    </button>
                  )}
                </div>

                <div
                  role="tablist"
                  aria-label="Giorno del bollettino"
                  className="mt-4 grid grid-cols-7 gap-1"
                >
                  {WEEKDAY_ORDER.map((dayNum) => {
                    const entry = DAILY_BULLETINS[dayNum];
                    const active = selectedDay === dayNum;
                    const isToday = dayNum === todayDay;
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedDay(dayNum)}
                        className={`cursor-pointer rounded-sm border px-1 py-1.5 text-center text-[11px] font-bold transition-colors ${
                          active
                            ? 'border-[#17283f] bg-[#17283f] text-white'
                            : isToday
                              ? 'border-[#a12525] bg-white text-[#a12525] hover:bg-[#f2ede2]'
                              : 'border-[#17283f]/25 bg-white text-[#435166] hover:border-[#17283f] hover:text-[#17283f]'
                        }`}
                      >
                        {entry.short}
                      </button>
                    );
                  })}
                </div>

                <dl className="mt-6 space-y-4">
                  {[
                    { title: 'Traffico mentale', text: forecast.traffico },
                    { title: 'Allerta piccioni', text: forecast.piccioni },
                    { title: 'Indice cottura pasta', text: forecast.pasta },
                    { title: 'Voglia di lavorare', text: forecast.voglia },
                  ].map((row) => (
                    <div key={row.title} className="border-b border-[#17283f]/15 pb-3 last:border-b-0">
                      <dt className="text-[11px] font-bold tracking-wider text-[#a12525] uppercase">
                        {row.title}
                      </dt>
                      <dd className="mt-1 text-sm leading-relaxed text-[#17283f]">{row.text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="mt-10 border-t border-[#17283f]/20 bg-[#fbf8f1] py-5">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#435166] sm:px-8">
          <span>Ministero delle Pause Caffè · Archivio Centrale della Calma</span>
          <button
            type="button"
            onClick={onBackToMain}
            className="cursor-pointer font-bold text-[#a12525] hover:underline"
          >
            Accidenti ai denti →
          </button>
        </div>
      </footer>
    </div>
  );
}
