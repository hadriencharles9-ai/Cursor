import { BUILD_ORDER, MODULE_DEFS } from '../../data/modules'
import { canAfford } from '../../simulation/tick'
import type { GameState, SiteState } from '../../simulation/types'
import { useGameStore } from '../../store/gameStore'

export function BuildPanel({ site, game }: { site: SiteState; game: GameState }) {
  const build = useGameStore((s) => s.build)

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="panel-header">
        <h2>Construction</h2>
        <span className="meta">{site.queue.length} en file</span>
      </div>
      <div className="scroll-body">
        {site.queue.length > 0 && (
          <div className="flow-box" style={{ marginBottom: 12 }}>
            <h4>File d’attente</h4>
            {site.queue.map((j) => (
              <div key={j.id} style={{ fontSize: 12, marginBottom: 6 }}>
                {MODULE_DEFS[j.kind].nameFr}
                <div className="meter" style={{ marginTop: 4 }}>
                  <span
                    style={{
                      width: `${((j.solsTotal - j.solsRemaining) / j.solsTotal) * 100}%`,
                    }}
                  />
                </div>
                <span className="meta" style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>
                  {Math.max(0, j.solsRemaining).toFixed(1)} sols restants
                </span>
              </div>
            ))}
          </div>
        )}

        {BUILD_ORDER.map((kind) => {
          const def = MODULE_DEFS[kind]
          const locked = def.unlockTech && !game.researched.includes(def.unlockTech)
          const count =
            site.modules.filter((m) => m.kind === kind).length +
            site.queue.filter((q) => q.kind === kind).length
          const maxed = count >= def.maxPerSite
          const afford = canAfford(site, kind)
          const cost = Object.entries(def.buildCost)
            .map(([k, v]) => `${v} ${k}`)
            .join(' · ')

          return (
            <div key={kind} className="build-item">
              <header>
                <h3>{def.nameFr}</h3>
                <span className="tag">
                  {count}/{def.maxPerSite}
                </span>
              </header>
              <p>{def.descFr}</p>
              <div className="build-cost">
                {def.buildSols} sols · {cost}
                {def.powerGenKw > 0 && ` · +${def.powerGenKw} kW`}
                {def.powerDrawKw > 0 && ` · −${def.powerDrawKw} kW`}
              </div>
              <button
                className="btn btn-sm"
                type="button"
                disabled={!!locked || maxed || !afford}
                onClick={() => build(kind)}
              >
                {locked ? 'Recherche requise' : maxed ? 'Limite atteinte' : afford ? 'Construire' : 'Ressources insuffisantes'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
