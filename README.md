# Accidenti ai denti

N’applicazzione personale in dialetto napulitano, leggera, privata e pronta pe’ essere misa gratis ncoppa a **GitHub Pages**.

## Che ce stà ccà dinto
- **’A cucina mia**: ’o libbro d’ ’e bontà cu ricette complete (miette, cagna, cerca, filtra pe’ categoria, fote leggere) e ’o cunvertitore pe’ fà ’e cunte pe’ tutti (accetta `,` e `.`).
- **Penziere & Lampi**: nu taccuino pe’ st’idee ca te passano p’ ’a capa, cu temi, ricerca, cagnata, copia veloce e levata.
- **’O laboratorio mio**: crea ’e quadre cu fote e parole, sposta, allarga o strigne cu ’a maniglia (mouse e touch), miette annante o arreto, cagna parole e culore, torna arreto e esporta PNG pulito.
- **’E fote mie**: ’a raccolta mia personale ca strigne ’e fote da sola, zoom, cagna nomme, scarica e manna dritto dinto ’o laboratorio.
- **’O CV mio**: ’a storia mia cu anteprima ’n diretta e stampa / esportazzione PDF fatta cu cura.
- **L’aiutante**: prepara ’e richieste pronte da copià (nun manna niente a servizie ’e fora).
- **Salvataggio e ripristino**: esporta e importa tutto quanto dinto a nu file `.json` d’ ’a Casa.

## Privacy e stipamiento
- ’O repository GitHub nun tene **manco nu dato personale**, sulo ’o codice d’ ’a casa.
- Tutto chello ca miette se salva **sulamente dinto ’o browser tuo** (IndexedDB) ncoppa ’o telefono o ’o computer tuo, e piglia pure ’e viecchie date d’ ’o `localStorage`.
- Nisciuna sincronizzazzione cloud: arruòrdate ’e te fà ogni tanto nu salvataggio `.json`.

## Miette tutto ncoppa a GitHub Pages (automatico)
1. Careca stu progetto ncoppa a nu repository GitHub (branch `main`).
2. Arape **Settings → Pages**.
3. Sotto **Build and deployment → Source**, sceglie **GitHub Actions**.
4. Ogni vota ca faje nu push ncoppa a `main`, ’o workflow `.github/workflows/deploy.yml` prepara e pubblica ’o sito da sulo ccà:
   `https://<tuo-utente>.github.io/<nome-repository>/`

## Prova ncoppa ’o computer tuo
```bash
npm install
npm run dev
```

Pe’ fà ’a versione pronta pe’ pubblicà:
```bash
npm run build
```
