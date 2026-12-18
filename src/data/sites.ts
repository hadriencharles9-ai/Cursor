import type { SiteProfile } from '../simulation/types'

export const SITE_PROFILES: SiteProfile[] = [
  {
    id: 'korolev',
    archetype: 'polar_ice',
    nameFr: 'Cratère Korolev',
    nameEn: 'Korolev Crater',
    blurbFr:
      'Glace d’eau massive sous une croûte de poussière. Insolation faible, hivers brutaux, mais un réservoir hydrique inégalé.',
    latitude: 73,
    longitude: 164,
    iceAccess: 0.95,
    solarBase: 0.42,
    dustRisk: 0.35,
    terrainRuggedness: 0.4,
    radiationShield: 0.15,
    color: '#7ec8e3',
  },
  {
    id: 'arabia',
    archetype: 'equatorial_solar',
    nameFr: 'Terra Arabia',
    nameEn: 'Arabia Terra',
    blurbFr:
      'Plateau équatorial — soleil généreux presque toute l’année. Peu de glace locale ; l’eau devra venir d’ailleurs ou du recyclage.',
    latitude: 5,
    longitude: 30,
    iceAccess: 0.12,
    solarBase: 1.05,
    dustRisk: 0.55,
    terrainRuggedness: 0.25,
    radiationShield: 0.05,
    color: '#e8a838',
  },
  {
    id: 'olympus',
    archetype: 'canyon_shield',
    nameFr: 'Flancs d’Olympus',
    nameEn: 'Olympus Mons Flank',
    blurbFr:
      'Escarpements d’un bouclier volcanique. Terrain accidenté, abris naturels contre les vents, minerais accessibles — logistique exigeante.',
    latitude: 18,
    longitude: -133,
    iceAccess: 0.28,
    solarBase: 0.88,
    dustRisk: 0.4,
    terrainRuggedness: 0.85,
    radiationShield: 0.35,
    color: '#c45c2a',
  },
]

export function getSiteProfile(id: string): SiteProfile {
  const p = SITE_PROFILES.find((s) => s.id === id)
  if (!p) throw new Error(`Site inconnu: ${id}`)
  return p
}
