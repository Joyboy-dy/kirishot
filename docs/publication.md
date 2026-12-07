# Publier une version

Kirishot (Windows) se met à jour depuis les GitHub Releases. Chaque version publiée contient
l'installateur, sa signature et `latest.json`, que l'application lit une fois par jour. Le workflow
`.github/workflows/release.yml` les produit à partir d'un tag `vX.Y.Z`.

## Une seule fois : la clé de signature

La clé privée signe chaque installateur, et Kirishot refuse une mise à jour qu'elle n'a pas
signée. Gardez-la hors du dépôt et faites-en une copie de sauvegarde : si elle est perdue, les
versions déjà installées ne pourront plus se mettre à jour.

1. Générer la clé (un mot de passe est demandé) :

   ```powershell
   pnpm tauri signer generate -w "$env:USERPROFILE\.tauri\kirishot.key"
   ```

2. Donner la clé privée et son mot de passe à GitHub (la seconde commande demande la valeur) :

   ```powershell
   Get-Content -Raw "$env:USERPROFILE\.tauri\kirishot.key" | gh secret set TAURI_SIGNING_PRIVATE_KEY -R Joyboy-dy/kirishot
   gh secret set TAURI_SIGNING_PRIVATE_KEY_PASSWORD -R Joyboy-dy/kirishot
   ```

3. Copier le contenu de `kirishot.key.pub` dans `src-tauri/tauri.conf.json`, à la place de
   `REPLACE_WITH_KIRISHOT_UPDATER_PUBLIC_KEY` (`plugins.updater.pubkey`), puis committer.

La version 0.1.0 ne sait pas se mettre à jour : la première version qui le sait s'installe à la
main, une fois.

## À chaque version

1. Mettre le nouveau numéro `X.Y.Z` dans `package.json`, `src-tauri/Cargo.toml` et
   `src-tauri/tauri.conf.json`, puis lancer `cargo check --manifest-path src-tauri/Cargo.toml`
   pour mettre `Cargo.lock` à jour.
2. Dans `CHANGELOG.md`, renommer « Non publié » en `X.Y.Z (date)`.
3. Committer, tagger et pousser :

   ```powershell
   git commit -am "release: X.Y.Z"
   git tag vX.Y.Z
   git push origin main vX.Y.Z
   ```

4. Le workflow « Release » crée un brouillon de Release. Vérifier qu'il contient l'installateur
   `.exe`, sa signature `.exe.sig` et `latest.json`, écrire les notes, puis publier. Tant que le
   brouillon n'est pas publié, personne ne reçoit la version. Une fois publiée, Kirishot la propose
   dans les 24 h, ou tout de suite avec « Rechercher une mise à jour » dans À propos.
