import type { GameState, SiteState } from '../../simulation/types'

export function AlertsPanel({ game, site }: { game: GameState; site?: SiteState }) {
  const alerts = [...(site?.alerts ?? []), ...game.globalAlerts]
    .sort((a, b) => b.sol - a.sol)
    .slice(0, 25)

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="panel-header">
        <h2>Alertes</h2>
        <span className="meta">{alerts.length}</span>
      </div>
      <div className="scroll-body">
        {alerts.map((a) => (
          <div key={a.id + a.sol + a.messageFr} className="alert-item">
            <span className={`sev tag ${a.severity}`}>{a.severity.toUpperCase()}</span>
            <span style={{ color: 'var(--ink-mute)', fontFamily: 'var(--font-mono)', fontSize: 10 }}>
              Sol {a.sol}
            </span>
            <div>{a.messageFr}</div>
          </div>
        ))}
        {alerts.length === 0 && (
          <p style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Aucune alerte.</p>
        )}
      </div>
    </div>
  )
}
