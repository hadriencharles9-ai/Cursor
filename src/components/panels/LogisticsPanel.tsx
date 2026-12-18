import { SITE_PROFILES, getSiteProfile } from '../../data/sites'
import type { GameState } from '../../simulation/types'
import { useGameStore } from '../../store/gameStore'

export function LogisticsPanel({ game, siteId }: { game: GameState; siteId: string }) {
  const sendCargo = useGameStore((s) => s.sendCargo)
  const found = useGameStore((s) => s.found)
  const site = game.sites[siteId]
  const others = SITE_PROFILES.filter((p) => p.id !== siteId)

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="panel-header">
        <h2>Logistique</h2>
        <span className="meta">{game.logistics.length} missions</span>
      </div>
      <div className="scroll-body">
        {game.logistics.map((m) => (
          <div key={m.id} className="build-item">
            <header>
              <h3>
                {m.kind === 'hop' ? 'Hop' : 'Rover'} → {getSiteProfile(m.toSiteId).nameFr}
              </h3>
              <span className="tag">
                {m.solsRemaining}/{m.solsTotal} sols
              </span>
            </header>
            <p className="build-cost">
              {Object.entries(m.cargo)
                .map(([k, v]) => `${v} ${k}`)
                .join(' · ')}
            </p>
            <div className="meter">
              <span style={{ width: `${((m.solsTotal - m.solsRemaining) / m.solsTotal) * 100}%` }} />
            </div>
          </div>
        ))}

        <div className="flow-box" style={{ marginBottom: 12 }}>
          <h4>Expédier depuis ce site</h4>
          {others.map((p) => {
            const dest = game.sites[p.id]
            if (!dest.founded) {
              const canFound =
                site.founded &&
                site.stocks.metals >= 50 &&
                site.stocks.spareParts >= 15 &&
                site.stocks.food >= 20
              return (
                <div key={p.id} style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 12, marginBottom: 4 }}>{p.nameFr} — non fondé</div>
                  <button
                    className="btn btn-sm"
                    type="button"
                    disabled={!canFound}
                    onClick={() => found(p.id)}
                  >
                    {canFound
                      ? 'Fonder (50 métaux, 15 pièces, 20 nourriture)'
                      : 'Ressources insuffisantes pour fonder'}
                  </button>
                </div>
              )
            }
            return (
              <div key={p.id} style={{ marginBottom: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <span style={{ fontSize: 12, width: '100%' }}>{p.nameFr}</span>
                <button
                  className="btn btn-sm btn-ghost"
                  type="button"
                  onClick={() =>
                    sendCargo(siteId, p.id, { water: 15, food: 10, metals: 10 }, 'rover')
                  }
                >
                  Rover (eau/nourriture/métaux)
                </button>
                <button
                  className="btn btn-sm"
                  type="button"
                  onClick={() =>
                    sendCargo(siteId, p.id, { water: 20, spareParts: 8, o2: 10 }, 'hop')
                  }
                >
                  Hop (−8 propulseur)
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
