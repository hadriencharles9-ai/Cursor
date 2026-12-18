import type { Season } from './types'

/** Mars year ≈ 668.6 sols; Ls is solar longitude 0–360. */
export const SOLS_PER_YEAR = 668.6

export function solToLs(sol: number): number {
  return ((sol / SOLS_PER_YEAR) * 360) % 360
}

export function seasonFromLs(ls: number): Season {
  if (ls < 90) return 'printemps'
  if (ls < 180) return 'été'
  if (ls < 270) return 'automne'
  return 'hiver'
}

/**
 * Relative insolation factor from latitude (°N) and Ls.
 * Simplified: axial tilt ~25°, perihelion near southern summer.
 */
export function insolationFactor(latitudeDeg: number, ls: number): number {
  const tilt = 25.19 * (Math.PI / 180)
  const lat = latitudeDeg * (Math.PI / 180)
  const decl = Math.asin(Math.sin(tilt) * Math.sin(ls * (Math.PI / 180)))
  // Daytime average proxy
  const cosZ = Math.max(0.05, Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * 0.65)
  // Mars orbit eccentricity boost near perihelion (Ls≈250)
  const peri = 1 + 0.12 * Math.cos(((ls - 250) * Math.PI) / 180)
  return cosZ * peri
}

export function formatSol(sol: number): string {
  return `Sol ${Math.floor(sol)}`
}
