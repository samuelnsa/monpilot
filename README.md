# MonPilot

MonPilot est une application autonome de gestion financière personnelle. Elle
fonctionne avec Next.js, React, Tailwind CSS et IndexedDB; aucune donnée
financière n’est envoyée à un backend.

## Fonctionnalités

- Comptes bancaires, portefeuilles mobiles et espèces en XOF.
- Revenus, dépenses et transferts confirmés ou prévus.
- Tableau de bord, graphiques, filtres avancés et recherche.
- Objectifs d’épargne, rappels et répartition mensuelle.
- Mode clair/sombre et masquage des montants.
- Sauvegarde JSON avec export/import local.
- Notifications locales pour les rappels lorsque l’application reste ouverte.

## Technologies

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- IndexedDB
- Vitest et Playwright

## Pages

| URL | Fonction |
| --- | --- |
| `/` | Accueil portefeuille |
| `/dashboard` | Vue d’ensemble financière |
| `/accounts` | Comptes |
| `/transactions` | Opérations |
| `/objectifs` | Objectifs et rappels |

## Développement

Versions prévues dans `.mise.toml` :

- Node.js 24.22.3
- pnpm 10.34.3

```powershell
corepack pnpm install
corepack pnpm dev
```

Le serveur local écoute sur le port `PORT` (3000 par défaut).

## Déploiement Netlify

Le dépôt contient `netlify.toml` avec :

- commande : `corepack pnpm run build`
- répertoire publié : `.next`
- runtime Next.js de Netlify

Dans Netlify :

1. Importer ce dépôt.
2. Renseigner Node.js `24.22.3` dans les paramètres de build ou avec
   `NODE_VERSION=24.22.3`.
3. Conserver la configuration détectée dans `netlify.toml`.
4. Déployer.

Aucune variable d’environnement Figma, Payload, base de données ou secret
Payload n’est nécessaire pour cette version autonome.

## Données

Les données sont enregistrées dans IndexedDB sur l’appareil. Elles ne sont pas
synchroisées entre appareils. Exportez régulièrement une sauvegarde depuis la
page Comptes. Effacer les données du navigateur supprime aussi les données
locales.

## Tests

```powershell
corepack pnpm test
corepack pnpm test:e2e
corepack pnpm build
```
