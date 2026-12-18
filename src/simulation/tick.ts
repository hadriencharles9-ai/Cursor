import { MODULE_DEFS } from '../data/modules'
import { getSiteProfile } from '../data/sites'
import { TECH_TREE } from '../data/tech'
import { insolationFactor, seasonFromLs, solToLs } from './marsTime'
import { createRng } from './rng'
import type {
  Alert,
  FlowSnapshot,
  GameState,
  ModuleKind,
  ResourceId,
  SiteState,
  TickResult,
} from './types'

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n))
}

function uid(prefix: string, sol: number, i: number) {
  return `${prefix}-${sol}-${i}`
}

function countModules(site: SiteState, kind: ModuleKind) {
  return site.modules.filter((m) => m.kind === kind && m.online).length
}

function applyCapacity(site: SiteState) {
  const warehouses = countModules(site, 'warehouse')
  const batteries = site.modules.filter((m) => m.kind === 'battery' && m.online)
  let storageKwh = 60
  for (const b of batteries) {
    storageKwh += MODULE_DEFS.battery.storageKwh * b.condition
  }
  site.capacity = {
    power: 0,
    storedEnergy: storageKwh,
    o2: 80 + warehouses * 40,
    co2: 40 + warehouses * 20,
    water: 120 + warehouses * 60,
    food: 100 + warehouses * 50,
    propellant: 40 + warehouses * 30,
    metals: 200 + warehouses * 80,
    regolith: 300 + warehouses * 100,
    spareParts: 80 + warehouses * 30,
  }
}

function poweredOnline(site: SiteState, powerOk: boolean): Set<string> {
  const online = new Set<string>()
  for (const m of site.modules) {
    if (!m.online || m.condition <= 0.05) continue
    const def = MODULE_DEFS[m.kind]
    if (def.requiresPower && !powerOk && def.powerGenKw <= 0) continue
    online.add(m.id)
  }
  return online
}

function simulateSite(
  state: GameState,
  siteId: string,
  rng: () => number,
): { site: SiteState; explanations: string[]; alerts: Alert[] } {
  const site = structuredClone(state.sites[siteId])
  const profile = getSiteProfile(site.profileId)
  const explanations: string[] = []
  const alerts: Alert[] = []
  if (!site.founded) return { site, explanations, alerts }

  applyCapacity(site)

  const dustMitigation = state.researched.includes('dust_mitigation') ? 0.7 : 1
  const closedLoop = state.researched.includes('closed_loop') ? 1.15 : 1

  // Dust weather
  const dustSpike = rng() < profile.dustRisk * 0.08
  if (dustSpike) {
    site.dustOpacity = clamp(site.dustOpacity + 0.25 + rng() * 0.3, 0.1, 0.95)
    alerts.push({
      id: uid('dust', state.sol, rng() * 1000),
      severity: 'warn',
      messageFr: `${profile.nameFr}: tempête de poussière — insolation réduite.`,
      sol: state.sol,
    })
  } else {
    site.dustOpacity = clamp(site.dustOpacity - 0.04, 0.08, 0.95)
  }

  const insolation =
    insolationFactor(profile.latitude, state.ls) *
    profile.solarBase *
    (1 - site.dustOpacity * 0.85 * dustMitigation)

  explanations.push(
    `Insolation ${(insolation * 100).toFixed(0)} % (lat ${profile.latitude}°, Ls ${state.ls.toFixed(0)}°, poussière ${(site.dustOpacity * 100).toFixed(0)} %).`,
  )

  // First pass: potential generation & draw
  let powerGen = 0
  let powerDraw = 0
  let storageCap = site.capacity.storedEnergy

  for (const m of site.modules) {
    if (!m.online || m.condition < 0.05) continue
    const def = MODULE_DEFS[m.kind]
    if (def.powerGenKw > 0) {
      const solarFactor = m.kind === 'solar' ? insolation : 1
      powerGen += def.powerGenKw * solarFactor * m.condition
    }
    powerDraw += def.powerDrawKw * m.condition
  }

  // Crew small draw
  const crewHere = state.crew.filter((c) => c.siteId === siteId)
  powerDraw += crewHere.length * 0.4

  let stored = site.stocks.storedEnergy
  let available = powerGen + stored
  let deficit = Math.max(0, powerDraw - available)
  let powerOk = deficit < powerDraw * 0.35

  // If severe deficit, shed non-critical loads conceptually by marking powerOk false for consumers
  if (available < powerDraw) {
    const usedFromBattery = Math.min(stored, Math.max(0, powerDraw - powerGen))
    stored -= usedFromBattery
    if (powerGen + usedFromBattery < powerDraw * 0.65) {
      powerOk = false
      explanations.push(
        `Déficit électrique ${(powerDraw - powerGen - usedFromBattery).toFixed(1)} kW — modules gourmands réduits.`,
      )
      alerts.push({
        id: uid('pwr', state.sol, 1),
        severity: 'crit',
        messageFr: `${profile.nameFr}: black-out partiel — support de vie dégradé.`,
        sol: state.sol,
      })
    } else {
      explanations.push(`Batteries: −${usedFromBattery.toFixed(1)} kWh pour couvrir la demande.`)
    }
  } else {
    const surplus = powerGen - powerDraw
    const charged = Math.min(surplus, storageCap - stored)
    stored += charged
    if (charged > 0) explanations.push(`Batteries: +${charged.toFixed(1)} kWh (surplus solaire/nucléaire).`)
  }

  site.stocks.storedEnergy = clamp(stored, 0, storageCap)

  // Effective module set under power constraint
  const active = poweredOnline(site, powerOk)

  let o2Net = 0
  let co2Net = 0
  let waterNet = 0
  let foodNet = 0
  let propNet = 0
  let metalsNet = 0
  let spareNet = 0
  let regolithNet = 2 + profile.terrainRuggedness * 1.5 // passive scavenging

  for (const m of site.modules) {
    if (!active.has(m.id)) continue
    const def = MODULE_DEFS[m.kind]
    const eff = m.condition * (powerOk || def.powerGenKw > 0 ? 1 : 0.25)

    if (m.kind === 'solar' || m.kind === 'rtg' || m.kind === 'nuclear' || m.kind === 'battery') {
      // already handled power
    }

    if (m.kind === 'ice_miner') {
      const ice = def.waterPerSol * profile.iceAccess * eff
      waterNet += ice
      explanations.push(
        `Extracteur glace: +${ice.toFixed(1)} eau (accès glace ${(profile.iceAccess * 100).toFixed(0)} %).`,
      )
    } else if (m.kind === 'water_recycler') {
      waterNet += def.waterPerSol * eff * closedLoop
    } else if (m.kind === 'o2_scrubber') {
      const o2 = def.o2PerSol * eff * closedLoop
      const w = def.waterPerSol * eff
      o2Net += o2
      co2Net -= def.co2ScrubPerSol * eff
      waterNet += w
      if (o2 > 0) explanations.push(`Électrolyse: +${o2.toFixed(1)} O₂, ${w.toFixed(1)} eau.`)
    } else if (m.kind === 'greenhouse') {
      o2Net += def.o2PerSol * eff
      co2Net -= def.co2ScrubPerSol * eff
      waterNet += def.waterPerSol * eff
      foodNet += def.foodPerSol * eff
    } else if (m.kind === 'habitat') {
      o2Net += def.o2PerSol * crewHere.length * 0.35 * eff
      waterNet += def.waterPerSol * crewHere.length * 0.35 * eff
      foodNet += def.foodPerSol * crewHere.length * 0.35 * eff
      co2Net += 1.2 * crewHere.length
    } else if (m.kind === 'isru_atmo') {
      o2Net += def.o2PerSol * eff
      co2Net -= def.co2ScrubPerSol * eff // negative scrub = adding co2 stock from atmosphere
      // co2ScrubPerSol is -8 meaning we ADD co2 from atmosphere into process — treat as propellant feed
      propNet += def.propellantPerSol * eff
    } else if (m.kind === 'isru_propellant') {
      o2Net += def.o2PerSol * eff
      co2Net -= def.co2ScrubPerSol * eff
      waterNet += def.waterPerSol * eff
      propNet += def.propellantPerSol * eff
    } else if (m.kind === 'workshop') {
      metalsNet += def.metalsPerSol * eff
      spareNet += 1.5 * eff
      waterNet += def.waterPerSol * eff
      regolithNet -= 8 * eff
    }
  }

  // Leak & radiation/thermal without enough power
  if (!powerOk) {
    site.pressureKpa = clamp(site.pressureKpa - 1.5 - rng() * 1.2, 20, 80)
    o2Net -= 2
    explanations.push('Fuites / compression insuffisante: pression et O₂ chutent.')
  } else {
    site.pressureKpa = clamp(site.pressureKpa + 0.4, 55, 82)
  }

  const radiators = countModules(site, 'radiator')
  const nukes = countModules(site, 'nuclear')
  const heat = nukes * 12 - radiators * 8
  site.temperatureC = clamp(18 + heat * 0.4 - (1 - insolation) * 4, -20, 45)
  if (site.temperatureC > 32) {
    explanations.push(`Surchauffe ${site.temperatureC.toFixed(0)} °C — ajoutez des radiateurs.`)
    alerts.push({
      id: uid('heat', state.sol, 2),
      severity: 'warn',
      messageFr: `${profile.nameFr}: stress thermique (${site.temperatureC.toFixed(0)} °C).`,
      sol: state.sol,
    })
  }

  // Apply stocks
  const apply = (key: ResourceId, delta: number) => {
    site.stocks[key] = clamp(site.stocks[key] + delta, 0, site.capacity[key])
  }

  apply('o2', o2Net)
  // CO₂: positive = cabin accumulation, negative = scrubbed / consumed by ISRU
  site.stocks.co2 = clamp(site.stocks.co2 + co2Net, 0, site.capacity.co2)
  apply('water', waterNet)
  apply('food', foodNet)
  apply('propellant', propNet)
  apply('metals', metalsNet)
  apply('spareParts', spareNet)
  apply('regolith', regolithNet)

  if (o2Net < -0.5) {
    explanations.push(`O₂ en baisse (${o2Net.toFixed(1)}/sol) — manquez d’épurateurs ou d’eau pour électrolyse.`)
  }
  if (site.stocks.o2 < 15) {
    alerts.push({
      id: uid('o2', state.sol, 3),
      severity: 'crit',
      messageFr: `${profile.nameFr}: O₂ critique (${site.stocks.o2.toFixed(0)}).`,
      sol: state.sol,
    })
  }
  if (site.stocks.water < 20) {
    alerts.push({
      id: uid('h2o', state.sol, 4),
      severity: 'crit',
      messageFr: `${profile.nameFr}: eau critique — priorisez mine/recyclage.`,
      sol: state.sol,
    })
  }
  if (site.stocks.food < 15) {
    alerts.push({
      id: uid('food', state.sol, 5),
      severity: 'warn',
      messageFr: `${profile.nameFr}: réserves alimentaires faibles.`,
      sol: state.sol,
    })
  }

  // Construction
  if (site.queue.length > 0 && powerOk) {
    const job = site.queue[0]
    const engBoost = crewHere.filter((c) => c.role === 'ingénieur').reduce((s, c) => s + c.skill * 0.15, 0)
    job.solsRemaining -= 1 + engBoost
    if (job.solsRemaining <= 0) {
      site.modules.push({
        id: uid(job.kind, state.sol, site.modules.length),
        kind: job.kind,
        online: true,
        condition: 1,
      })
      site.queue.shift()
      alerts.push({
        id: uid('built', state.sol, 6),
        severity: 'info',
        messageFr: `${profile.nameFr}: ${MODULE_DEFS[job.kind].nameFr} en ligne.`,
        sol: state.sol,
      })
    }
  } else if (site.queue.length > 0 && !powerOk) {
    explanations.push('File de construction en pause (manque de puissance).')
  }

  // Slow module wear in dust
  for (const m of site.modules) {
    if (m.kind === 'solar') {
      m.condition = clamp(m.condition - site.dustOpacity * 0.002, 0.3, 1)
    }
  }

  const flows: FlowSnapshot = {
    powerGen: Math.round(powerGen * 10) / 10,
    powerDraw: Math.round(powerDraw * 10) / 10,
    powerDeficit: Math.round(deficit * 10) / 10,
    o2Net: Math.round(o2Net * 10) / 10,
    co2Net: Math.round(co2Net * 10) / 10,
    waterNet: Math.round(waterNet * 10) / 10,
    foodNet: Math.round(foodNet * 10) / 10,
    batteryDelta: Math.round((site.stocks.storedEnergy - state.sites[siteId].stocks.storedEnergy) * 10) / 10,
    reasons: explanations,
  }
  site.lastFlows = flows
  site.alerts = [...alerts, ...site.alerts].slice(0, 40)

  return { site, explanations, alerts }
}

function tickCrew(state: GameState): GameState {
  const next = { ...state, crew: state.crew.map((c) => ({ ...c })) }
  for (const c of next.crew) {
    const site = next.sites[c.siteId]
    if (!site?.founded) continue
    const o2ok = site.stocks.o2 > 20
    const foodOk = site.stocks.food > 10
    const pressureOk = site.pressureKpa > 50
    const powerOk = site.lastFlows.powerDeficit < site.lastFlows.powerDraw * 0.3

    c.health = clamp(
      c.health + (o2ok && pressureOk ? 0.01 : -0.04) + (site.temperatureC > 35 ? -0.02 : 0),
      0.05,
      1,
    )
    c.morale = clamp(
      c.morale + (foodOk && powerOk ? 0.015 : -0.03) + (site.alerts.some((a) => a.severity === 'crit' && a.sol === state.sol) ? -0.05 : 0),
      0.05,
      1,
    )

    // Consume food/o2 lightly tracked via habitat; extra morale food draw
    if (foodOk) site.stocks.food = Math.max(0, site.stocks.food - 0.15)
  }
  return next
}

function tickLogistics(state: GameState): GameState {
  const logistics = state.logistics.map((m) => ({ ...m, cargo: { ...m.cargo } }))
  const sites = { ...state.sites }
  const done: typeof logistics = []
  const remaining: typeof logistics = []

  for (const m of logistics) {
    m.solsRemaining -= 1
    if (m.solsRemaining <= 0) {
      done.push(m)
    } else {
      remaining.push(m)
    }
  }

  for (const m of done) {
    const dest = structuredClone(sites[m.toSiteId])
    if (!dest) continue
    for (const [k, v] of Object.entries(m.cargo)) {
      const key = k as ResourceId
      if (v && dest.stocks[key] !== undefined) {
        dest.stocks[key] = clamp(dest.stocks[key] + v, 0, dest.capacity[key] || 9999)
      }
    }
    dest.alerts = [
      {
        id: uid('log', state.sol, Math.random() * 100),
        severity: 'info',
        messageFr: `Convoi arrivé (${m.kind}) depuis ${getSiteProfile(m.fromSiteId).nameFr}.`,
        sol: state.sol,
      },
      ...dest.alerts,
    ]
    sites[m.toSiteId] = dest
  }

  return { ...state, sites, logistics: remaining }
}

function tickResearch(state: GameState): GameState {
  if (!state.activeResearch) return state
  const node = TECH_TREE.find((t) => t.id === state.activeResearch)
  if (!node) return { ...state, activeResearch: null }

  const scientists = state.crew.reduce((s, c) => s + c.skill * 0.8, 0)
  const pts = state.researchPoints + 2 + scientists
  if (pts >= node.costResearch) {
    return {
      ...state,
      researchPoints: 0,
      activeResearch: null,
      researched: [...state.researched, node.id],
      globalAlerts: [
        {
          id: uid('tech', state.sol, 9),
          severity: 'info' as const,
          messageFr: `Recherche terminée: ${node.nameFr}.`,
          sol: state.sol,
        },
        ...state.globalAlerts,
      ].slice(0, 50),
    }
  }
  return { ...state, researchPoints: pts }
}

export function tickSol(state: GameState): TickResult {
  const rng = createRng(state.seed + state.sol * 9973)
  const sol = state.sol + 1
  const ls = solToLs(sol)
  const season = seasonFromLs(ls)

  let next: GameState = {
    ...state,
    sol,
    ls,
    season,
    sites: { ...state.sites },
    globalAlerts: [...state.globalAlerts],
  }

  const allExplanations: string[] = []

  for (const siteId of Object.keys(next.sites)) {
    const { site, explanations, alerts } = simulateSite(next, siteId, rng)
    next.sites[siteId] = site
    allExplanations.push(...explanations.map((e) => `[${siteId}] ${e}`))
    for (const a of alerts) {
      next.globalAlerts.unshift(a)
    }
  }

  next = tickCrew(next)
  next = tickLogistics(next)
  next = tickResearch(next)
  next.globalAlerts = next.globalAlerts.slice(0, 60)

  return { state: next, explanations: allExplanations }
}

export function canAfford(site: SiteState, kind: ModuleKind): boolean {
  const def = MODULE_DEFS[kind]
  for (const [k, v] of Object.entries(def.buildCost)) {
    const key = k as ResourceId
    if ((site.stocks[key] ?? 0) < (v ?? 0)) return false
  }
  return true
}

export function enqueueBuild(state: GameState, siteId: string, kind: ModuleKind): GameState {
  const site = structuredClone(state.sites[siteId])
  if (!site?.founded) return state
  const def = MODULE_DEFS[kind]
  if (def.unlockTech && !state.researched.includes(def.unlockTech)) return state
  const count = site.modules.filter((m) => m.kind === kind).length + site.queue.filter((q) => q.kind === kind).length
  if (count >= def.maxPerSite) return state
  if (!canAfford(site, kind)) return state

  for (const [k, v] of Object.entries(def.buildCost)) {
    const key = k as ResourceId
    site.stocks[key] -= v ?? 0
  }

  site.queue.push({
    id: `job-${state.sol}-${kind}-${site.queue.length}`,
    kind,
    solsRemaining: def.buildSols,
    solsTotal: def.buildSols,
  })

  return { ...state, sites: { ...state.sites, [siteId]: site } }
}

export function foundSite(state: GameState, siteId: string): GameState {
  if (state.sites[siteId]?.founded) return state
  const hq = Object.values(state.sites).find((s) => s.founded)
  if (!hq) return state
  if (hq.stocks.metals < 50 || hq.stocks.spareParts < 15 || hq.stocks.food < 20) return state

  const fromId = Object.keys(state.sites).find((id) => state.sites[id] === hq)!
  const nextHq = structuredClone(hq)
  nextHq.stocks.metals -= 50
  nextHq.stocks.spareParts -= 15
  nextHq.stocks.food -= 20
  nextHq.stocks.water -= 15
  nextHq.stocks.o2 -= 10

  const newSite = structuredClone(state.sites[siteId])
  newSite.founded = true
  newSite.pressureKpa = 65
  newSite.temperatureC = 16
  newSite.modules = [
    { id: `${siteId}-hab-0`, kind: 'habitat', online: true, condition: 1 },
    { id: `${siteId}-sol-0`, kind: 'solar', online: true, condition: 1 },
    { id: `${siteId}-bat-0`, kind: 'battery', online: true, condition: 1 },
    { id: `${siteId}-o2-0`, kind: 'o2_scrubber', online: true, condition: 1 },
  ]
  newSite.stocks = {
    ...newSite.stocks,
    storedEnergy: 30,
    o2: 35,
    water: 40,
    food: 30,
    metals: 25,
    spareParts: 12,
    propellant: 5,
    co2: 5,
    regolith: 40,
    power: 0,
  }

  const hasPad =
    nextHq.modules.some((m) => m.kind === 'landing_pad' && m.online) &&
    newSite.modules.some((m) => m.kind === 'landing_pad')

  // Initial supply hop/rover is baked into founding; delay represented as already arrived stocks

  return {
    ...state,
    foundedSecondSite: true,
    sites: { ...state.sites, [fromId]: nextHq, [siteId]: newSite },
    selectedSiteId: siteId,
    view: 'site',
    globalAlerts: [
      {
        id: uid('found', state.sol, 0),
        severity: 'info',
        messageFr: `Nouveau site fondé: ${getSiteProfile(siteId).nameFr}${hasPad ? ' (pad actif)' : ''}.`,
        sol: state.sol,
      },
      ...state.globalAlerts,
    ],
  }
}

export function dispatchCargo(
  state: GameState,
  fromSiteId: string,
  toSiteId: string,
  cargo: Partial<Record<ResourceId, number>>,
  kind: 'rover' | 'hop',
): GameState {
  const from = structuredClone(state.sites[fromSiteId])
  const to = state.sites[toSiteId]
  if (!from?.founded || !to?.founded) return state

  for (const [k, v] of Object.entries(cargo)) {
    const key = k as ResourceId
    if (!v || from.stocks[key] < v) return state
  }

  if (kind === 'hop') {
    const pads =
      from.modules.some((m) => m.kind === 'landing_pad') && to.modules.some((m) => m.kind === 'landing_pad')
    if (!pads || from.stocks.propellant < 8) return state
    from.stocks.propellant -= 8
  }

  for (const [k, v] of Object.entries(cargo)) {
    const key = k as ResourceId
    from.stocks[key] -= v ?? 0
  }

  const dist = Math.abs(getSiteProfile(fromSiteId).latitude - getSiteProfile(toSiteId).latitude) +
    Math.abs(getSiteProfile(fromSiteId).longitude - getSiteProfile(toSiteId).longitude) / 3
  const sols = kind === 'hop' ? Math.max(2, Math.round(dist / 40)) : Math.max(5, Math.round(dist / 12))

  return {
    ...state,
    sites: { ...state.sites, [fromSiteId]: from },
    logistics: [
      ...state.logistics,
      {
        id: uid('mission', state.sol, state.logistics.length),
        fromSiteId,
        toSiteId,
        cargo,
        solsRemaining: sols,
        solsTotal: sols,
        kind,
      },
    ],
  }
}

export function startResearch(state: GameState, techId: string): GameState {
  const node = TECH_TREE.find((t) => t.id === techId)
  if (!node) return state
  if (state.researched.includes(techId)) return state
  if (node.requires.some((r) => !state.researched.includes(r))) return state
  return { ...state, activeResearch: techId, researchPoints: 0 }
}
