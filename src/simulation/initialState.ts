import { SITE_PROFILES } from '../data/sites'
import type {
  CrewMember,
  FlowSnapshot,
  GameState,
  ResourceId,
  SiteState,
} from './types'

const emptyFlows = (): FlowSnapshot => ({
  powerGen: 0,
  powerDraw: 0,
  powerDeficit: 0,
  o2Net: 0,
  co2Net: 0,
  waterNet: 0,
  foodNet: 0,
  batteryDelta: 0,
  reasons: [],
})

const baseCapacity = (): Record<ResourceId, number> => ({
  power: 0,
  storedEnergy: 60,
  o2: 80,
  co2: 40,
  water: 120,
  food: 100,
  propellant: 40,
  metals: 200,
  regolith: 300,
  spareParts: 80,
})

const emptyStocks = (): Record<ResourceId, number> => ({
  power: 0,
  storedEnergy: 40,
  o2: 50,
  co2: 8,
  water: 70,
  food: 90,
  propellant: 10,
  metals: 90,
  regolith: 100,
  spareParts: 35,
})

function createSiteState(profileId: string, founded: boolean): SiteState {
  return {
    profileId,
    founded,
    modules: founded
      ? [
          { id: `${profileId}-hab-0`, kind: 'habitat', online: true, condition: 1 },
          { id: `${profileId}-sol-0`, kind: 'solar', online: true, condition: 1 },
          { id: `${profileId}-sol-1`, kind: 'solar', online: true, condition: 1 },
          { id: `${profileId}-bat-0`, kind: 'battery', online: true, condition: 1 },
          { id: `${profileId}-o2-0`, kind: 'o2_scrubber', online: true, condition: 1 },
          { id: `${profileId}-rec-0`, kind: 'water_recycler', online: true, condition: 1 },
        ]
      : [],
    queue: [],
    stocks: founded ? emptyStocks() : emptyStocks(),
    capacity: baseCapacity(),
    pressureKpa: founded ? 70 : 0.6,
    temperatureC: founded ? 18 : -60,
    dustOpacity: 0.15,
    lastFlows: emptyFlows(),
    alerts: [],
  }
}

const CREW_NAMES = [
  'Léa Moreau',
  'Noah Benali',
  'Inès Vargas',
  'Hugo Chen',
  'Amira Diallo',
  'Sami Ortega',
]

export function createNewGame(startingSiteId: string, seed = Date.now()): GameState {
  const sites: Record<string, SiteState> = {}
  for (const p of SITE_PROFILES) {
    sites[p.id] = createSiteState(p.id, p.id === startingSiteId)
  }

  // Archetype kits — polar trades sun for ice + RTG baseload
  const start = sites[startingSiteId]
  if (startingSiteId === 'korolev') {
    start.stocks.water = 110
    start.stocks.metals = 100
    start.modules.push(
      {
        id: `${startingSiteId}-rtg-0`,
        kind: 'rtg',
        online: true,
        condition: 1,
      },
      {
        id: `${startingSiteId}-rtg-1`,
        kind: 'rtg',
        online: true,
        condition: 1,
      },
      {
        id: `${startingSiteId}-bat-1`,
        kind: 'battery',
        online: true,
        condition: 1,
      },
      {
        id: `${startingSiteId}-ice-0`,
        kind: 'ice_miner',
        online: true,
        condition: 1,
      },
    )
  } else if (startingSiteId === 'arabia') {
    start.stocks.metals = 120
    start.stocks.spareParts = 45
    start.modules.push(
      {
        id: `${startingSiteId}-sol-2`,
        kind: 'solar',
        online: true,
        condition: 1,
      },
      {
        id: `${startingSiteId}-sol-3`,
        kind: 'solar',
        online: true,
        condition: 1,
      },
      {
        id: `${startingSiteId}-bat-1`,
        kind: 'battery',
        online: true,
        condition: 1,
      },
    )
  } else if (startingSiteId === 'olympus') {
    start.stocks.regolith = 180
    start.stocks.metals = 110
    start.stocks.spareParts = 40
    start.modules.push(
      {
        id: `${startingSiteId}-ws-0`,
        kind: 'workshop',
        online: true,
        condition: 1,
      },
      {
        id: `${startingSiteId}-sol-2`,
        kind: 'solar',
        online: true,
        condition: 1,
      },
    )
  }

  const crew: CrewMember[] = CREW_NAMES.slice(0, 4).map((name, i) => ({
    id: `crew-${i}`,
    name,
    role: (['ingénieur', 'médecin', 'géologue', 'botaniste'] as const)[i],
    skill: 0.55 + i * 0.08,
    morale: 0.75,
    health: 0.9,
    siteId: startingSiteId,
  }))

  const researched =
    startingSiteId === 'korolev' ? ['rtg_tech'] : startingSiteId === 'arabia' ? [] : []

  return {
    version: 1,
    seed,
    sol: 1,
    season: 'printemps',
    ls: 0,
    researchPoints: 0,
    researched,
    activeResearch: null,
    sites,
    crew,
    logistics: [],
    globalAlerts: [
      {
        id: 'boot',
        severity: 'info',
        messageFr: `Colonie fondée sur ${SITE_PROFILES.find((s) => s.id === startingSiteId)?.nameFr}. Équilibrez puissance et support de vie.`,
        sol: 1,
      },
    ],
    view: 'globe',
    selectedSiteId: startingSiteId,
    foundedSecondSite: false,
    tickSpeed: 1,
    startedAt: Date.now(),
  }
}
