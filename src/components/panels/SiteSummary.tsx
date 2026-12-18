import { SITE_PROFILES, getSiteProfile } from '../../data/sites'
import type { GameState } from '../../simulation/types'
import { useGameStore } from '../../store/gameStore'

export function SiteSummary({ game }: { game: GameState }) {
  const selectSite = useGameStore((s) => s.selectSite)
  const setView = useGameStore((s) => s.setView)

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="panel-header">
        <h2>Réseau colonial</h2>
        <span className="meta">
          {Object.values(game.sites).filter((s) => s.founded).length}/{SITE_PROFILES.length} sites
        </span>
      </div>
      <div className="scroll-body">
        {SITE_PROFILES.map((p) => {
          const s = game.sites[p.id]
          const selected = game.selectedSiteId === p.id
          return (
            <button
              key={p.id}
              type="button"
              className="site-card"
              style={{
                width: '100%',
                marginBottom: 8,
                borderColor: selected ? 'var(--amber)' : undefined,
              }}
              onClick={() => {
                selectSite(p.id)
                if (s.founded) setView('site')
              }}
            >
              <h3 style={{ color: p.color }}>
                {p.nameFr} {!s.founded && <span className="tag">candidat</span>}
              </h3>
              {s.founded ? (
                <>
                  <p>
                    {s.modules.length} modules · O₂ {s.stocks.o2.toFixed(0)} · Eau{' '}
                    {s.stocks.water.toFixed(0)} · {s.lastFlows.powerGen.toFixed(0)} kW
                  </p>
                  <div className="stats">
                    {s.lastFlows.powerDeficit > 1 && <span className="tag crit">Déficit élec.</span>}
                    {s.stocks.o2 < 20 && <span className="tag crit">O₂ bas</span>}
                    {s.dustOpacity > 0.45 && <span className="tag warn">Poussière</span>}
                    {s.queue.length > 0 && <span className="tag ice">Construction</span>}
                  </div>
                </>
              ) : (
                <p>{getSiteProfile(p.id).blurbFr.slice(0, 90)}…</p>
              )}
            </button>
          )
        })}

        <div className="flow-box">
          <h4>Objectifs v1</h4>
          <ul className="reason-list">
            <li style={{ color: 'var(--ok)' }}>✓ Fonder un premier site</li>
            <li style={{ color: game.foundedSecondSite ? 'var(--ok)' : 'var(--ink-dim)' }}>
              {game.foundedSecondSite ? '✓' : '○'} Relier un second site
            </li>
            <li style={{ color: game.researched.length > 0 ? 'var(--ok)' : 'var(--ink-dim)' }}>
              {game.researched.length > 0 ? '✓' : '○'} Débloquer une tech
            </li>
            <li style={{ color: Object.values(game.sites).some((s) => s.modules.length >= 10) ? 'var(--ok)' : 'var(--ink-dim)' }}>
              {Object.values(game.sites).some((s) => s.modules.length >= 10) ? '✓' : '○'} 10 modules sur un site
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
