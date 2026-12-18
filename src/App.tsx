import { useEffect } from 'react'
import { TitleScreen } from './components/screens/TitleScreen'
import { GameHUD } from './components/ui/GameHUD'
import { MarsGlobe } from './scene/MarsGlobe'
import { SiteView } from './scene/SiteView'
import { useGameStore } from './store/gameStore'

function TickLoop() {
  const game = useGameStore((s) => s.game)
  const advanceSol = useGameStore((s) => s.advanceSol)

  useEffect(() => {
    if (!game || game.view === 'title' || game.tickSpeed === 0) return
    const ms = 2200 / game.tickSpeed
    const id = window.setInterval(() => advanceSol(), ms)
    return () => window.clearInterval(id)
  }, [game?.tickSpeed, game?.view, advanceSol])

  return null
}

export default function App() {
  const game = useGameStore((s) => s.game)
  const hydrate = useGameStore((s) => s.hydrate)

  useEffect(() => {
    hydrate()
  }, [hydrate])

  const showTitle = !game || game.view === 'title'

  return (
    <div className="app-root">
      {!showTitle && (
        <>
          <div className="scene-layer">
            {game.view === 'site' && game.selectedSiteId && game.sites[game.selectedSiteId]?.founded ? (
              <SiteView />
            ) : (
              <MarsGlobe />
            )}
          </div>
          <div className="atmosphere-veil" />
          <div className="hud-layer">
            <GameHUD />
          </div>
          <TickLoop />
        </>
      )}
      {showTitle && <TitleScreen />}
    </div>
  )
}
