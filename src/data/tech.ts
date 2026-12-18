import type { TechNode } from '../simulation/types'

export const TECH_TREE: TechNode[] = [
  {
    id: 'isru_basic',
    nameFr: 'ISRU atmosphère',
    descFr: 'Capture et traitement du CO₂ martien.',
    costResearch: 40,
    requires: [],
    unlocks: ['isru_atmo'],
  },
  {
    id: 'isru_prop',
    nameFr: 'Propulseur in situ',
    descFr: 'Synthèse de carburant pour hops orbitaux bas.',
    costResearch: 70,
    requires: ['isru_basic'],
    unlocks: ['isru_propellant'],
  },
  {
    id: 'rtg_tech',
    nameFr: 'RTG colonie',
    descFr: 'Déploiement de générateurs radio-isotopes.',
    costResearch: 50,
    requires: [],
    unlocks: ['rtg'],
  },
  {
    id: 'fission_tech',
    nameFr: 'Fission compacte',
    descFr: 'Réacteur de surface et radiateurs associés.',
    costResearch: 120,
    requires: ['rtg_tech'],
    unlocks: ['nuclear'],
  },
  {
    id: 'dust_mitigation',
    nameFr: 'Anti-poussière',
    descFr: 'Réduit l’impact des tempêtes sur le solaire (−30 %).',
    costResearch: 55,
    requires: [],
    unlocks: [],
  },
  {
    id: 'closed_loop',
    nameFr: 'Boucle fermée',
    descFr: 'Améliore le recyclage eau / O₂ de 15 %.',
    costResearch: 80,
    requires: ['isru_basic'],
    unlocks: [],
  },
]
