# VANCE // Archives Confidentielles — Guide de Mise en Ligne 24h/24 (100 % Gratuit)

Ce site fonctionne de deux façons :
1. **Mode Aperçu Local (immédiat, sans compte)** : lancez le site sur votre PC pour tester l'interface, uploader des vidéos dans votre navigateur et personnaliser votre personnage RP.
2. **Mode Cloud 24h/24 (gratuit avec Supabase + Vercel ou Netlify)** : vos vidéos sont hébergées dans le cloud et accessibles à tout moment via une vraie URL que vous pouvez envoyer à votre contact RP (même PC éteint).

---

## 1. Tester immédiatement sur votre PC

Dans le dossier du projet, lancez :

```bash
npm run dev
```

Puis ouvrez l'adresse affichée (en général `http://localhost:5173`).

- **Visiteurs** : accèdent directement aux archives et au lecteur vidéo tactique.
- **Espace Admin (`/admin`)** : en mode aperçu local, le mot de passe de test est **`vance-admin`**.

---

## 2. Mettre le site en ligne 24h/24 gratuitement (5 minutes)

### Étape A — Créer la base & le stockage sur Supabase (Gratuit)

1. Créez un compte gratuit sur **https://supabase.com** puis cliquez sur **New project**.
2. Choisissez un nom (ex. `vance-archives`), un mot de passe de base de données et une région européenne (ex. *West EU — Paris* ou *Frankfurt*).
3. Une fois le projet prêt, ouvrez **SQL Editor** dans le menu de gauche → **New query**.
4. Ouvrez le fichier **`supabase/schema.sql`** de ce dossier, copiez tout son contenu, collez-le dans Supabase et cliquez sur **Run**.
   - Cela crée automatiquement les tables (`videos` et `site_profile`), les espaces de stockage (`videos` et `thumbnails`) ainsi que toutes les règles de sécurité (seul l'admin connecté peut uploader/supprimer ; les visiteurs peuvent uniquement regarder).

### Étape B — Créer votre compte Administrateur unique

1. Dans Supabase, allez dans **Authentication → Users → Add user → Create new user**.
2. Entrez votre **Email** et votre **Mot de passe** (cochez **Auto Confirm User**).
3. **Important (sécurité)** : allez ensuite dans **Authentication → Sign In / Providers** et **désactivez** l'option *Allow new users to sign up* pour que personne d'autre ne puisse créer de compte admin.

### Étape C — Récupérer vos 2 clés Supabase

Dans Supabase, allez dans **Project Settings → API** (ou **Data API / API Keys**) et notez :
- **Project URL** (`https://xxxxxxxx.supabase.co`)
- **anon / public key** (`eyJ...` ou `sb_publishable_...`)

*(Optionnel : pour tester le mode Cloud en local avant de déployer, dupliquez `.env.example` en `.env` et collez ces deux valeurs.)*

### Étape D — Héberger le site gratuitement sur Vercel ou Netlify

#### Option 1 : Vercel (recommandé)
1. Créez un compte gratuit sur **https://vercel.com**.
2. Poussez ce dossier sur un dépôt GitHub (public ou privé), ou importez-le avec la CLI Vercel (`npx vercel`).
3. Dans Vercel → **Settings → Environment Variables**, ajoutez :
   - `VITE_SUPABASE_URL` = votre Project URL
   - `VITE_SUPABASE_ANON_KEY` = votre clé publique `anon`
4. Cliquez sur **Deploy** : vous obtenez instantanément une URL publique en ligne 24h/24 (ex. `https://vance-archives.vercel.app`) !

#### Option 2 : Netlify
1. Créez un compte gratuit sur **https://netlify.com**.
2. Importez le dépôt GitHub (Build command : `npm run build`, Publish directory : `dist`).
3. Dans **Site configuration → Environment variables**, ajoutez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`, puis redéployez.

#### Option 3 : Render (Static Site — gratuit, sans mise en veille)
1. Sur **https://dashboard.render.com**, cliquez sur **New + → Static Site** (important : choisissez bien *Static Site* et non *Web Service*).
2. Sélectionnez votre dépôt GitHub `vance_confidentiel`.
3. Renseignez :
   - **Build Command** : `npm install && npm run build`
   - **Publish Directory** : `dist`
4. Dans **Environment Variables**, ajoutez :
   - `VITE_SUPABASE_URL` = votre Project URL Supabase
   - `VITE_SUPABASE_ANON_KEY` = votre clé `anon` publique Supabase
5. Une fois créé, ouvrez l'onglet **Redirects/Rewrites** → **Add Rule** :
   - **Source** : `/*`
   - **Destination** : `/index.html`
   - **Action** : `Rewrite`
   *(Si vous déployez via **New + → Blueprint**, le fichier `render.yaml` configure déjà tout automatiquement !)*

---

## 3. Gérer les vidéos volumineuses (> 50 Mo)

Le plan gratuit Supabase permet l'upload direct de fichiers vidéo jusqu'à **50 Mo par vidéo** (1 Go de stockage total). Si vous avez des scènes RP plus longues :

- **Solution la plus simple (taille illimitée)** : dans l'espace Admin → **Ajouter une vidéo → onglet « Lien externe »**, collez un lien **YouTube (en mode Non répertorié)**, **Streamable**, **Medal**, **Vimeo** ou **Google Drive**. La vidéo s'intègre directement dans votre portail confidentiel avec votre titre, code dossier, notes RP et classification !
- **Solution upload direct jusqu'à 100 Mo (Cloudinary gratuit)** :
  1. Créez un compte gratuit sur **https://cloudinary.com**.
  2. Dans *Settings → Upload → Upload presets*, créez un preset en mode **Unsigned**.
  3. Ajoutez ces 2 variables dans `.env` / Vercel / Netlify :
     - `VITE_CLOUDINARY_CLOUD_NAME` = votre Cloud Name
     - `VITE_CLOUDINARY_UPLOAD_PRESET` = le nom de votre Upload Preset

---

## 4. Partager les vidéos à votre contact RP

- **Partager toutes les archives** : cliquez sur le bouton **Partager** dans la barre du haut et envoyez le lien à la personne. Elle verra uniquement le portail public (aucune possibilité de supprimer ou modifier vos vidéos).
- **Partager une seule vidéo précise** : cliquez sur **Copier** sur une carte vidéo (ou **Partager le lien** sous le lecteur) pour obtenir son lien direct (ex. `https://votre-site.vercel.app/dossier/VNC-001`).
- **Personnaliser le personnage** : dans `/admin` → onglet **Profil RP**, modifiez à tout moment le nom du personnage, la photo, le numéro de dossier, la bio et la mention de pied de page.
