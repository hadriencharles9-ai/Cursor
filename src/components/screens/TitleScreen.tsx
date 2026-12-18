import { useState } from 'react'
import { SITE_PROFILES } from '../../data/sites'
import { hasSave, useGameStore } from '../../store/gameStore'

export function TitleScreen() {
  const game = useGameStore((s) => s.game)
  const startNew = useGameStore((s) => s.startNew)
  const setView = useGameStore((s) => s.setView)
  const resetSave = useGameStore((s) => s.resetSave)
  const [picked, setPicked] = useState(SITE_PROFILES[0].id)
  const canContinue = !!game || hasSave()

  return (
    <div className="title-screen">
      <div className="title-left">
        <div className="title-tag">Simulation coloniale · Mars</div>
        <h1 className="title-brand">
          Arès<em>.</em>
        </h1>
        <p className="title-lede">
          Gérez plusieurs sites sous les contraintes réelles de la planète rouge —
          puissance, atmosphère, glace, logistique. Chaque sol compte.
        </p>
        <div className="title-actions">
          <button
            className="btn"
            type="button"
            onClick={() => {
              if (game && !confirm('Écraser la partie en cours ?')) return
              resetSave()
              startNew(picked)
            }}
          >
            Nouvelle colonie
          </button>
          {canContinue && (
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                if (game) setView('globe')
                else useGameStore.getState().continueGame()
              }}
            >
              Continuer
            </button>
          )}
        </div>
      </div>

      <div className="title-right">
        <div className="site-picker">
          <div className="panel-header" style={{ border: 'none', padding: '0 0 8px' }}>
            <h2>Site de départ</h2>
            <span className="meta">Choix stratégique</span>
          </div>
          {SITE_PROFILES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`site-card ${picked === p.id ? 'active' : ''}`}
              onClick={() => setPicked(p.id)}
            >
              <h3 style={{ color: p.color }}>{p.nameFr}</h3>
              <p>{p.blurbFr}</p>
              <div className="stats">
                <span className="tag ice">Glace {(p.iceAccess * 100).toFixed(0)}%</span>
                <span className="tag">Solaire ×{p.solarBase.toFixed(2)}</span>
                <span className="tag warn">Poussière {(p.dustRisk * 100).toFixed(0)}%</span>
                <span className="tag">{p.latitude}°N</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="title-foot">v0.1 · Physique simplifiée · Données locales</div>
    </div>
  )
}
