import { TECH_TREE } from '../../data/tech'
import type { GameState } from '../../simulation/types'
import { useGameStore } from '../../store/gameStore'

export function TechPanel({ game }: { game: GameState }) {
  const research = useGameStore((s) => s.research)
  const active = TECH_TREE.find((t) => t.id === game.activeResearch)

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="panel-header">
        <h2>Recherche</h2>
        <span className="meta">
          {active ? `${game.researchPoints.toFixed(0)}/${active.costResearch}` : 'Libre'}
        </span>
      </div>
      <div className="scroll-body">
        {active && (
          <div className="flow-box" style={{ marginBottom: 12 }}>
            <h4>En cours — {active.nameFr}</h4>
            <div className="meter ok" style={{ marginTop: 6 }}>
              <span style={{ width: `${(game.researchPoints / active.costResearch) * 100}%` }} />
            </div>
          </div>
        )}
        {TECH_TREE.map((t) => {
          const done = game.researched.includes(t.id)
          const prereq = t.requires.every((r) => game.researched.includes(r))
          const isActive = game.activeResearch === t.id
          return (
            <div key={t.id} className="build-item">
              <header>
                <h3>{t.nameFr}</h3>
                {done ? (
                  <span className="tag ok">OK</span>
                ) : isActive ? (
                  <span className="tag warn">Actif</span>
                ) : (
                  <span className="tag">{t.costResearch} RP</span>
                )}
              </header>
              <p>{t.descFr}</p>
              {!done && (
                <button
                  className="btn btn-sm"
                  type="button"
                  disabled={!prereq || isActive}
                  onClick={() => research(t.id)}
                >
                  {!prereq ? 'Prérequis manquants' : isActive ? 'En cours' : 'Lancer'}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
