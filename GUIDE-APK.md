# Focusly — mode hors-ligne et APK Android

Focusly est **local-first** : toutes tes données (tâches, budget, habitudes, objectifs,
projets, profil) sont enregistrées **sur ton appareil**. L'application fonctionne
donc entièrement sans connexion. PostgreSQL ne sert que de sauvegarde optionnelle
sur la version web, jamais dans l'APK.

---

## 1. Changer le nom d'utilisateur

Trois accès possibles :

| Endroit | Action |
|---|---|
| Barre latérale (bas) | Clique sur ta fiche profil |
| Barre du haut | Bouton silhouette 👤 |
| Palette de commandes | « Mon profil » |

Au tout premier lancement, Focusly demande automatiquement ton nom.
Tu peux aussi y régler ton **budget mensuel**. Le nom s'affiche ensuite dans le
message d'accueil, les initiales de l'avatar et les rapports.

---

## 2. Utiliser l'application hors-ligne

### Version web / PWA (immédiat, sans compilation)

1. Ouvre l'application dans Chrome sur ton téléphone.
2. Menu ⋮ → **« Installer l'application »** / « Ajouter à l'écran d'accueil ».
3. Coupe le réseau : l'app démarre toujours (service worker + stockage local).

Le badge en haut à droite indique l'état : `Sauvegardé`, `Sur l'appareil` ou `Hors-ligne`.

### Version APK Android

L'APK embarque un export statique complet : **zéro requête réseau au démarrage**.

---

## 3. Générer l'APK

### Option A — Sans rien installer (recommandée)

Le dépôt contient un workflow GitHub Actions prêt à l'emploi.

1. Pousse le projet sur GitHub.
2. Onglet **Actions** → **Build Android APK** → **Run workflow**.
3. Télécharge l'artefact **`focusly-apk`** → `app-debug.apk`.
4. Transfère-le sur ton téléphone et installe-le
   (autorise « Installer des applications inconnues »).

### Option B — Sur ta machine

Prérequis : **Node 20+**, **JDK 17**, **Android SDK** (via Android Studio).

```bash
npm install
node scripts/build-mobile.mjs --apk
```

APK produit : `android/app/build/outputs/apk/debug/app-debug.apk`

Sans le drapeau `--apk`, le script prépare seulement le projet Android :

```bash
node scripts/build-mobile.mjs   # export hors-ligne + sync Capacitor
npx cap open android            # puis Run ▶ dans Android Studio
```

---

## 4. Comment ça marche

| Élément | Rôle |
|---|---|
| `src/lib/dashboard.ts` | Toute la logique (calculs, stats, rapports) — sans serveur |
| `localStorage` | Base de données locale de l'appareil |
| `public/sw.js` | Service worker : cache de l'interface pour le mode avion |
| `scripts/build-mobile.mjs` | Retire les routes API puis exporte le site en statique |
| `capacitor.config.ts` | Empaquetage Android (`appId` : `com.focusly.app`) |
| `src/app/api/state` | Sauvegarde cloud **optionnelle** (web uniquement) |

---

## 5. Publier sur le Play Store (facultatif)

```bash
cd android
./gradlew bundleRelease     # produit un .aab à signer
```

Pense à définir une clé de signature dans `android/app/build.gradle`.
