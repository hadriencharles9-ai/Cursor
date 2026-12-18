import { getSiteProfile } from '../../data/sites'
import type { GameState } from '../../simulation/types'
import { useGameStore } from '../../store/gameStore'
import { AlertsPanel } from './AlertsPanel'
import { BuildPanel } from './BuildPanel'
import { CrewPanel } from './CrewPanel'
import { LogisticsPanel } from './LogisticsPanel'
import { StocksPanel } from './StocksPanel'
import { TechPanel } from './TechPanel'

const TABS = [
  { id: 'stocks', label: 'Stocks' },
  { id: 'build', label: 'Bâtir' },
  { id: 'crew', label: 'Équipage' },
  { id: 'tech', label: 'Tech' },
  { id: 'logistics', label: 'Logistique' },
  { id: 'alerts', label: 'Alertes' },
] as const

export function Inspector({ game }: { game: GameState }) {
  const panel = useGameStore((s) => s.panel)
  const setPanel = useGameStore((s) => s.setPanel)
  const siteId = game.selectedSiteId
  const site = siteId ? game.sites[siteId] : null

  if (!siteId || !site) {
    return (
      <div className="panel" style={{ padding: 16 }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontWeight: 400 }}>Sélectionnez un site</h2>
        <p style={{ fontSize: 13, color: 'var(--ink-dim)' }}>
          Cliquez un marqueur sur le globe pour inspecter ou fonder.
        </p>
      </div>
    )
  }

  const profile = getSiteProfile(siteId)

  if (!site.founded) {
    return (
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div className="panel-header">
          <h2>Site candidat</h2>
          <span className="meta">{profile.nameFr}</span>
        </div>
        <div className="scroll-body">
          <p style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--ink-dim)' }}>{profile.blurbFr}</p>
          <div className="stats" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '12px 0' }}>
            <span className="tag ice">Glace {(profile.iceAccess * 100).toFixed(0)}%</span>
            <span className="tag">Solaire ×{profile.solarBase.toFixed(2)}</span>
            <span className="tag warn">Poussière {(profile.dustRisk * 100).toFixed(0)}%</span>
            <span className="tag">Lat {profile.latitude}°</span>
          </div>
          <LogisticsPanel game={game} siteId={Object.keys(game.sites).find((id) => game.sites[id].founded)!} />
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, gap: 0 }}>
      <div className="panel" style={{ flexShrink: 0 }}>
        <div className="panel-header">
          <h2>{profile.nameFr}</h2>
          <span className="meta">{profile.archetype.replace('_', ' ')}</span>
        </div>
        <div className="tab-row">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={panel === t.id ? 'active' : ''}
              onClick={() => setPanel(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {panel === 'stocks' && <StocksPanel site={site} />}
      {panel === 'build' && <BuildPanel site={site} game={game} />}
      {panel === 'crew' && <CrewPanel game={game} siteId={siteId} />}
      {panel === 'tech' && <TechPanel game={game} />}
      {panel === 'logistics' && <LogisticsPanel game={game} siteId={siteId} />}
      {panel === 'alerts' && <AlertsPanel game={game} site={site} />}
    </div>
  )
}
