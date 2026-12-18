# Arès — Colonies martiennes

Simulation coloniale multi-sites sur Mars (navigateur). Genre ingénierie / gestion dense : puissance, support de vie, eau, ISRU, logistique et équipage, avec une vue globe 3D et des panneaux de données.

## Lancer

```bash
npm install
npm run dev
```

Ouvrir l’URL affichée (souvent `http://localhost:5173`).

Build production :

```bash
npm run build
npm run preview
```

## Boucle de jeu (v1)

1. Choisir un **site de départ** (Korolev / Arabia / Olympus) — profils glace, solaire ou volcanique différents.
2. Construire des modules, équilibrer **électricité**, **O₂**, **eau**, **nourriture**.
3. Lire les **flux du sol** et les raisons (« pourquoi l’O₂ baisse »).
4. Rechercher des techs, fonder un **second site**, envoyer rovers / hops.

La partie est sauvegardée automatiquement dans `localStorage` (`ares-colonies-v1`).

## Architecture

| Dossier | Rôle |
|--------|------|
| `src/simulation/` | Moteur déterministe (tick par sol), indépendant de React |
| `src/data/` | Sites, modules, arbre tech |
| `src/scene/` | Globe Mars + vue site (Three.js / R3F) |
| `src/components/` | HUD FR, inspecteurs, écran titre |
| `src/store/` | Zustand + persistance |

## Stack

Vite · React 19 · TypeScript · Three.js · React Three Fiber · Zustand

## Licence

Projet de démonstration — à vous d’itérer.
