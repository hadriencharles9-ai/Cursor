import { getSiteProfile } from '../../data/sites'
import { useGameStore } from '../../store/gameStore'
import { Inspector } from '../panels/Inspector'
import { SiteSummary } from '../panels/SiteSummary'
import { TopBar } from './TopBar'

export function GameHUD() {
  const game = useGameStore((s) => s.game)
  const setView = useGameStore((s) => s.setView)
  if (!game || game.view === 'title') return null

  const siteId = game.selectedSiteId
  const site = siteId ? game.sites[siteId] : null
  const profile = siteId ? getSiteProfile(siteId) : null

  return (
    <>
      <TopBar />
      <div className="game-layout">
        <div className="left-rail">
          <SiteSummary game={game} />
        </div>
        <div className="center-void">
          {game.view === 'globe' && (
            <div className="panel globe-hint anim-enter">
              <h2>Vue planétaire</h2>
              <p>Sélectionnez un marqueur pour inspecter un site ou en fonder un nouveau.</p>
            </div>
          )}
          {game.view === 'site' && site?.founded && profile && (
            <div className="panel site-chip anim-enter">
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem' }}>
                {profile.nameFr}
              </strong>
              <span className="tag">{site.modules.length} modules</span>
              <button className="btn btn-sm btn-ghost" type="button" onClick={() => setView('globe')}>
                Retour globe
              </button>
            </div>
          )}
        </div>
        <div className="right-rail">
          <Inspector game={game} />
        </div>
      </div>
    </>
  )
}
