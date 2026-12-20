# Son univers

Application personnelle en français, statique et privée, prête à être hébergée gratuitement sur **GitHub Pages**.

## Fonctionnalités
- **Ma cuisine** : carnet de recettes complet (ajout, modification, recherche, filtre par catégorie, photo compressée) et convertisseur de quantités (accepte `,` et `.`).
- **Fulgurances** : carnet d’idées avec thèmes, recherche, modification, copie rapide et suppression.
- **Mon atelier** : création de fresques photo et texte avec déplacement, redimensionnement par poignée (souris & tactile), gestion des plans (avant/arrière), modification de texte et couleur, annulation et export PNG propre.
- **Mes photos** : galerie personnelle avec compression automatique, visionneuse en grand (lightbox), renommage, téléchargement et envoi direct vers l’atelier.
- **Mon CV** : éditeur avec aperçu en direct et impression / export PDF soigné.
- **Assistant** : préparation de demandes prêtes à copier (aucun envoi automatique vers un service externe).
- **Sauvegarde & restauration** : export et import complet en fichier `.json` depuis l’accueil.

## Confidentialité et stockage
- Le dépôt GitHub ne contient **aucune donnée personnelle**, uniquement le code de l’application.
- Toutes les données ajoutées sont enregistrées **localement dans le navigateur** (IndexedDB) sur l’appareil de l’utilisatrice, avec migration automatique depuis un ancien `localStorage`.
- Aucune synchronisation cloud : pensez à exporter régulièrement une sauvegarde `.json`.

## Publier sur GitHub Pages (automatique)
1. Envoie ce projet sur un dépôt GitHub (branche `main`).
2. Ouvre **Settings → Pages**.
3. Sous **Build and deployment → Source**, choisis **GitHub Actions**.
4. À chaque push sur `main`, le workflow `.github/workflows/deploy.yml` construit et met automatiquement le site en ligne à l’adresse :
   `https://<ton-pseudo>.github.io/<nom-du-depot>/`

## Développement local
```bash
npm install
npm run dev
```

Pour générer la version de production :
```bash
npm run build
```
