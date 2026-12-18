import { formatSol } from '../../simulation/marsTime'
import { useGameStore } from '../../store/gameStore'

export function TopBar() {
  const game = useGameStore((s) => s.game)
  const setTickSpeed = useGameStore((s) => s.setTickSpeed)
  const setView = useGameStore((s) => s.setView)
  const selectSite = useGameStore((s) => s.selectSite)
  const advanceSol = useGameStore((s) => s.advanceSol)
  if (!game) return null

  return (
    <div className="top-bar">
      <div className="panel top-brand">
        <div>
          <div className="logo">Arès</div>
          <div className="sub">Colonies</div>
        </div>
      </div>

      <div className="panel top-clock">
        <span className="sol">{formatSol(game.sol)}</span>
        <span className="season">
          {game.season} · Ls {game.ls.toFixed(0)}°
        </span>
        <div className="speed-controls">
          {([0, 1, 2, 4] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={game.tickSpeed === s ? 'active' : ''}
              onClick={() => setTickSpeed(s)}
              title={s === 0 ? 'Pause' : `×${s}`}
            >
              {s === 0 ? 'Ⅱ' : `${s}×`}
            </button>
          ))}
          <button type="button" onClick={() => advanceSol()} title="Avancer 1 sol">
            +1
          </button>
        </div>
      </div>

      <div className="panel top-nav">
        <button
          className="btn btn-sm btn-ghost"
          type="button"
          onClick={() => {
            selectSite(null)
            setView('globe')
          }}
        >
          Globe
        </button>
        {game.selectedSiteId && game.sites[game.selectedSiteId]?.founded && (
          <button className="btn btn-sm btn-ghost" type="button" onClick={() => setView('site')}>
            Site
          </button>
        )}
        <button className="btn btn-sm btn-ghost" type="button" onClick={() => setView('title')}>
          Titre
        </button>
      </div>
    </div>
  )
}
