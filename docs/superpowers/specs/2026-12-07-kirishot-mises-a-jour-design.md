# Kirishot — mises à jour de l'application

Conception validée le 2026-12-07. Elle applique la section « Mises à jour » de la spec d'origine
(`2026-11-01-kirishot-design.md`, § 3.9 À propos et § Distribution) et tranche ce qu'elle laissait ouvert.

## Pourquoi

Le propriétaire ne veut plus télécharger et installer chaque version à la main. Kirishot doit
signaler une nouvelle version et l'installer sur un simple accord.

## Objectifs, non-objectifs

- Objectif : sous Windows, Kirishot vérifie au démarrage puis toutes les 24 heures s'il existe une
  nouvelle version, le signale, et l'installe quand l'utilisateur le demande.
- Objectif : publier une version se résume à pousser un tag `vX.Y.Z` puis publier le brouillon de
  Release.
- Non-objectif : installer sans accord (anti-objectif, spec d'origine).
- Non-objectif : mises à jour sous Linux. L'updater de Tauri ne met pas à jour les paquets `.deb` ou
  `.rpm`, et la publication reste Windows seulement.
- Non-objectif : signature du code Windows (SmartScreen), traitée plus tard.

## Approches

- **A, retenue** : la vérification est activée par défaut et se désactive dans À propos. C'est la
  spec d'origine, et elle évite au propriétaire tout geste manuel.
- B : désactivée par défaut. Elle garde la promesse actuelle du README, mais chaque utilisateur
  devrait l'activer lui-même : écartée.
- Une simple notification avec un lien vers la page de téléchargement a été écartée : elle laisse le
  téléchargement et l'installation à la main, sans vérification de signature.

## Conception

- **Plugin** : `tauri-plugin-updater` 2, enregistré seulement sous Windows. Configuration dans
  `tauri.conf.json` : la clé publique, l'adresse
  `https://github.com/Joyboy-dy/kirishot/releases/latest/download/latest.json` et
  `windows.installMode: "passive"`.
- **Artefacts signés** : `bundle.createUpdaterArtifacts` reste désactivé dans `tauri.conf.json`,
  pour que la CI et les builds locaux n'aient pas besoin de la clé privée. Le workflow de
  publication l'active par `--config`.
- **Vérification** : un fil la lance au démarrage puis toutes les 24 heures, si
  `system.checkUpdates` est vrai, et jamais dans un build de développement. Une erreur réseau est
  seulement journalisée.
- **Signalement**, une fois par version et par session :
  - une notification Windows « Mise à jour disponible » ;
  - une entrée « Installer la version X » en tête du menu de l'icône ;
  - dans À propos, « Version X disponible » et un bouton Installer.
- **Installation** : Kirishot télécharge la mise à jour, vérifie sa signature, se ferme, et
  l'installateur NSIS en mode passif montre sa progression puis relance Kirishot.
- **À propos** : l'interrupteur « Vérifier automatiquement les mises à jour » (activé par défaut),
  le bouton « Rechercher une mise à jour » et l'état (à jour, version disponible, erreur). Sous
  Linux, cette partie est cachée.
- **Publication** : `.github/workflows/release.yml`, déclenché par un tag `v*`, construit
  l'installateur sur `windows-latest` avec `tauri-action`, le signe avec les secrets
  `TAURI_SIGNING_PRIVATE_KEY` et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, et crée une Release en
  brouillon avec l'installateur, sa signature et `latest.json`. Les utilisateurs ne voient la
  version qu'une fois le brouillon publié.
- **Vie privée** : le README dit que la seule connexion réseau est cette vérification, vers GitHub,
  et qu'elle se coupe dans À propos.

## Ce que seul le propriétaire fait

- Générer la paire de clés (`pnpm tauri signer generate`), ranger la clé privée et son mot de passe
  dans les secrets GitHub, et fournir la clé publique.
- Installer à la main la première version qui contient l'updater : la version installée avant ne
  sait pas se mettre à jour.

## Laissé au constructeur

- Le texte exact des messages, dans le ton des messages existants.
- La forme des commandes et de l'état côté Rust, dans le style de `commands.rs`.
