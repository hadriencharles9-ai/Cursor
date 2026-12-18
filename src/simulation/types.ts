/** Core simulation types — pure data, no React. */

export type Season = 'printemps' | 'été' | 'automne' | 'hiver'

export type SiteArchetype = 'polar_ice' | 'equatorial_solar' | 'canyon_shield'

export type ModuleKind =
  | 'habitat'
  | 'solar'
  | 'battery'
  | 'rtg'
  | 'nuclear'
  | 'o2_scrubber'
  | 'greenhouse'
  | 'ice_miner'
  | 'water_recycler'
  | 'isru_atmo'
  | 'isru_propellant'
  | 'workshop'
  | 'landing_pad'
  | 'radiator'
  | 'warehouse'

export type ResourceId =
  | 'power'
  | 'storedEnergy'
  | 'o2'
  | 'co2'
  | 'water'
  | 'food'
  | 'propellant'
  | 'metals'
  | 'regolith'
  | 'spareParts'

export interface SiteProfile {
  id: string
  archetype: SiteArchetype
  nameFr: string
  nameEn: string
  blurbFr: string
  latitude: number
  longitude: number
  iceAccess: number
  solarBase: number
  dustRisk: number
  terrainRuggedness: number
  radiationShield: number
  color: string
}

export interface ModuleDef {
  kind: ModuleKind
  nameFr: string
  nameEn: string
  descFr: string
  buildSols: number
  buildCost: Partial<Record<ResourceId, number>>
  powerGenKw: number
  powerDrawKw: number
  storageKwh: number
  o2PerSol: number
  co2ScrubPerSol: number
  waterPerSol: number
  foodPerSol: number
  propellantPerSol: number
  metalsPerSol: number
  crewCapacity: number
  radiationShield: number
  requiresPower: boolean
  maxPerSite: number
  unlockTech?: string
}

export interface PlacedModule {
  id: string
  kind: ModuleKind
  online: boolean
  condition: number
}

export interface ConstructionJob {
  id: string
  kind: ModuleKind
  solsRemaining: number
  solsTotal: number
}

export interface CrewMember {
  id: string
  name: string
  role: 'ingénieur' | 'médecin' | 'géologue' | 'pilote' | 'botaniste'
  skill: number
  morale: number
  health: number
  siteId: string
}

export interface SiteState {
  profileId: string
  founded: boolean
  modules: PlacedModule[]
  queue: ConstructionJob[]
  stocks: Record<ResourceId, number>
  capacity: Record<ResourceId, number>
  pressureKpa: number
  temperatureC: number
  dustOpacity: number
  lastFlows: FlowSnapshot
  alerts: Alert[]
}

export interface FlowSnapshot {
  powerGen: number
  powerDraw: number
  powerDeficit: number
  o2Net: number
  co2Net: number
  waterNet: number
  foodNet: number
  batteryDelta: number
  reasons: string[]
}

export interface Alert {
  id: string
  severity: 'info' | 'warn' | 'crit'
  messageFr: string
  sol: number
}

export interface LogisticsMission {
  id: string
  fromSiteId: string
  toSiteId: string
  cargo: Partial<Record<ResourceId, number>>
  solsRemaining: number
  solsTotal: number
  kind: 'rover' | 'hop'
}

export interface TechNode {
  id: string
  nameFr: string
  descFr: string
  costResearch: number
  requires: string[]
  unlocks: ModuleKind[]
}

export interface GameState {
  version: 1
  seed: number
  sol: number
  season: Season
  ls: number
  researchPoints: number
  researched: string[]
  activeResearch: string | null
  sites: Record<string, SiteState>
  crew: CrewMember[]
  logistics: LogisticsMission[]
  globalAlerts: Alert[]
  view: 'title' | 'globe' | 'site'
  selectedSiteId: string | null
  foundedSecondSite: boolean
  tickSpeed: 0 | 1 | 2 | 4
  startedAt: number
}

export interface TickResult {
  state: GameState
  explanations: string[]
}
