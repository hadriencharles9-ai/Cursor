import { getSiteProfile } from '../../data/sites'
import { useGameStore } from '../../store/gameStore'
import type { ResourceId, SiteState } from '../../simulation/types'

const LABELS: { id: ResourceId; fr: string; meter?: 'ice' | 'ok' | 'crit' }[] = [
  { id: 'storedEnergy', fr: 'Batterie', meter: 'ok' },
  { id: 'o2', fr: 'Oxygène', meter: 'ice' },
  { id: 'co2', fr: 'CO₂' },
  { id: 'water', fr: 'Eau', meter: 'ice' },
  { id: 'food', fr: 'Nourriture', meter: 'ok' },
  { id: 'propellant', fr: 'Propulseur' },
  { id: 'metals', fr: 'Métaux' },
  { id: 'spareParts', fr: 'Pièces' },
  { id: 'regolith', fr: 'Régolithe' },
]

function MeterRow({
  label,
  value,
  cap,
  meter,
}: {
  label: string
  value: number
  cap: number
  meter?: 'ice' | 'ok' | 'crit'
}) {
  const pct = cap > 0 ? Math.min(100, (value / cap) * 100) : 0
  const tone = pct < 20 ? 'crit' : meter
  return (
    <div className="resource-row">
      <span className="label">{label}</span>
      <div className={`meter ${tone ?? ''}`}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <span className="val">
        {value.toFixed(0)}/{cap.toFixed(0)}
      </span>
    </div>
  )
}

export function StocksPanel({ site }: { site: SiteState }) {
  const explanations = useGameStore((s) => s.explanations)
  const profile = getSiteProfile(site.profileId)
  const f = site.lastFlows

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="panel-header">
        <h2>Stocks & flux</h2>
        <span className="meta">{profile.nameFr}</span>
      </div>
      <div className="scroll-body">
        <div style={{ marginBottom: 12, fontSize: 11, color: 'var(--ink-dim)' }}>
          Pression <strong style={{ color: 'var(--ink)' }}>{site.pressureKpa.toFixed(0)} kPa</strong>
          {' · '}
          Temp. <strong style={{ color: 'var(--ink)' }}>{site.temperatureC.toFixed(0)} °C</strong>
          {' · '}
          Poussière <strong style={{ color: 'var(--dust)' }}>{(site.dustOpacity * 100).toFixed(0)}%</strong>
        </div>

        {LABELS.map((r) => (
          <MeterRow
            key={r.id}
            label={r.fr}
            value={site.stocks[r.id]}
            cap={site.capacity[r.id]}
            meter={r.meter}
          />
        ))}

        <div className="flow-box">
          <h4>Bilan du sol</h4>
          <div className="flow-grid">
            <div>
              Puissance +{f.powerGen} / −{f.powerDraw} kW
            </div>
            <div>
              Batterie{' '}
              <span className={f.batteryDelta >= 0 ? 'pos' : 'neg'}>
                {f.batteryDelta >= 0 ? '+' : ''}
                {f.batteryDelta}
              </span>
            </div>
            <div>
              O₂{' '}
              <span className={f.o2Net >= 0 ? 'pos' : 'neg'}>
                {f.o2Net >= 0 ? '+' : ''}
                {f.o2Net}
              </span>
            </div>
            <div>
              Eau{' '}
              <span className={f.waterNet >= 0 ? 'pos' : 'neg'}>
                {f.waterNet >= 0 ? '+' : ''}
                {f.waterNet}
              </span>
            </div>
            <div>
              Nourriture{' '}
              <span className={f.foodNet >= 0 ? 'pos' : 'neg'}>
                {f.foodNet >= 0 ? '+' : ''}
                {f.foodNet}
              </span>
            </div>
            <div>
              Déficit {f.powerDeficit > 0 ? <span className="neg">{f.powerDeficit} kW</span> : '—'}
            </div>
          </div>
          <ul className="reason-list">
            {(f.reasons.length ? f.reasons : explanations.filter((e) => e.includes(site.profileId)))
              .slice(0, 6)
              .map((r, i) => (
                <li key={i}>{r.replace(`[${site.profileId}] `, '')}</li>
              ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
