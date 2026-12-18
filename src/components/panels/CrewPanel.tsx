import type { GameState } from '../../simulation/types'

export function CrewPanel({ game, siteId }: { game: GameState; siteId: string }) {
  const crew = game.crew.filter((c) => c.siteId === siteId)

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="panel-header">
        <h2>Équipage</h2>
        <span className="meta">{crew.length} personnes</span>
      </div>
      <div className="scroll-body">
        {crew.map((c) => (
          <div key={c.id} className="crew-card">
            <h3>{c.name}</h3>
            <div className="role">{c.role}</div>
            <div className="resource-row">
              <span className="label">Moral</span>
              <div className={`meter ${c.morale < 0.4 ? 'crit' : 'ok'}`}>
                <span style={{ width: `${c.morale * 100}%` }} />
              </div>
              <span className="val">{(c.morale * 100).toFixed(0)}%</span>
            </div>
            <div className="resource-row">
              <span className="label">Santé</span>
              <div className={`meter ${c.health < 0.4 ? 'crit' : 'ice'}`}>
                <span style={{ width: `${c.health * 100}%` }} />
              </div>
              <span className="val">{(c.health * 100).toFixed(0)}%</span>
            </div>
            <div className="resource-row">
              <span className="label">Compétence</span>
              <div className="meter">
                <span style={{ width: `${c.skill * 100}%` }} />
              </div>
              <span className="val">{(c.skill * 100).toFixed(0)}%</span>
            </div>
          </div>
        ))}
        {crew.length === 0 && (
          <p style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Aucun membre sur ce site.</p>
        )}
      </div>
    </div>
  )
}
