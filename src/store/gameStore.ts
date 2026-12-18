import { create } from 'zustand'
import { createNewGame } from '../simulation/initialState'
import {
  dispatchCargo,
  enqueueBuild,
  foundSite,
  startResearch,
  tickSol,
} from '../simulation/tick'
import type { GameState, ModuleKind, ResourceId } from '../simulation/types'

const STORAGE_KEY = 'ares-colonies-v1'

function load(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as GameState
    if (parsed?.version !== 1) return null
    return parsed
  } catch {
    return null
  }
}

function save(state: GameState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* ignore quota */
  }
}

interface GameStore {
  game: GameState | null
  explanations: string[]
  panel: 'stocks' | 'build' | 'crew' | 'tech' | 'logistics' | 'alerts'
  hydrate: () => void
  startNew: (siteId: string) => void
  continueGame: () => void
  setView: (view: GameState['view']) => void
  selectSite: (siteId: string | null) => void
  setPanel: (panel: GameStore['panel']) => void
  setTickSpeed: (speed: GameState['tickSpeed']) => void
  advanceSol: () => void
  build: (kind: ModuleKind) => void
  found: (siteId: string) => void
  research: (techId: string) => void
  sendCargo: (
    from: string,
    to: string,
    cargo: Partial<Record<ResourceId, number>>,
    kind: 'rover' | 'hop',
  ) => void
  resetSave: () => void
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: null,
  explanations: [],
  panel: 'stocks',

  hydrate: () => {
    const existing = load()
    if (existing) set({ game: existing })
  },

  startNew: (siteId) => {
    const game = createNewGame(siteId)
    save(game)
    set({ game, explanations: [], panel: 'stocks' })
  },

  continueGame: () => {
    const existing = load()
    if (existing) set({ game: { ...existing, view: existing.view === 'title' ? 'globe' : existing.view } })
  },

  setView: (view) => {
    const game = get().game
    if (!game) return
    const next = { ...game, view }
    save(next)
    set({ game: next })
  },

  selectSite: (siteId) => {
    const game = get().game
    if (!game) return
    const next = {
      ...game,
      selectedSiteId: siteId,
      view: siteId ? ('site' as const) : ('globe' as const),
    }
    save(next)
    set({ game: next })
  },

  setPanel: (panel) => set({ panel }),

  setTickSpeed: (speed) => {
    const game = get().game
    if (!game) return
    const next = { ...game, tickSpeed: speed }
    save(next)
    set({ game: next })
  },

  advanceSol: () => {
    const game = get().game
    if (!game || game.view === 'title') return
    const { state, explanations } = tickSol(game)
    save(state)
    set({ game: state, explanations })
  },

  build: (kind) => {
    const game = get().game
    if (!game?.selectedSiteId) return
    const next = enqueueBuild(game, game.selectedSiteId, kind)
    save(next)
    set({ game: next })
  },

  found: (siteId) => {
    const game = get().game
    if (!game) return
    const next = foundSite(game, siteId)
    save(next)
    set({ game: next })
  },

  research: (techId) => {
    const game = get().game
    if (!game) return
    const next = startResearch(game, techId)
    save(next)
    set({ game: next })
  },

  sendCargo: (from, to, cargo, kind) => {
    const game = get().game
    if (!game) return
    const next = dispatchCargo(game, from, to, cargo, kind)
    save(next)
    set({ game: next })
  },

  resetSave: () => {
    localStorage.removeItem(STORAGE_KEY)
    set({ game: null, explanations: [] })
  },
}))

export function hasSave(): boolean {
  return load() !== null
}
