import React, { useState, useEffect } from 'react'
import './Home.css'

const API = '/.netlify/functions'

function Ball({ number, size = 'md', variant = 'default' }) {
  const sizes = { sm: 36, md: 52, lg: 64 }
  const px = sizes[size]
  const cls = `ball-item ball-${variant}`
  return (
    <div className={cls} style={{ width: px, height: px, fontSize: size === 'lg' ? 26 : size === 'md' ? 21 : 16 }}>
      {number}
    </div>
  )
}

function StatBar({ label, value, max, sub, color = 'gold' }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  const colors = { gold: 'var(--gold)', blue: '#5352ed', green: 'var(--green)', red: 'var(--red)' }
  return (
    <div className="stat-row">
      <div className="stat-left">
        <span className="stat-num">{label}</span>
        {sub && <span className="stat-sub">{sub}</span>}
      </div>
      <div className="stat-bar-wrap">
        <div className="stat-bar-fill" style={{ width: `${pct}%`, background: colors[color] }} />
      </div>
      <span className="stat-val">{value}</span>
    </div>
  )
}

function ConfiabilidadRing({ porcentaje, aciertos, probados }) {
  const color = porcentaje >= 35 ? 'var(--green)' : porcentaje >= 20 ? 'var(--gold)' : '#5352ed'
  const label = porcentaje >= 35 ? 'Buena precisión' : porcentaje >= 20 ? 'En calibración' : 'Necesita más datos'
  return (
    <div className="conf-ring-wrap">
      <div className="conf-ring" style={{ '--pct': porcentaje, '--color': color }}>
        <div className="conf-ring-inner">
          <span className="conf-pct" style={{ color }}>{porcentaje}%</span>
          <span className="conf-tag">precisión</span>
        </div>
      </div>
      <div className="conf-details">
        <div className="conf-stat">
          <span className="conf-stat-val" style={{ color }}>{aciertos}</span>
          <span className="conf-stat-label">números acertados</span>
        </div>
        <div className="conf-stat">
          <span className="conf-stat-val">{probados}</span>
          <span className="conf-stat-label">sorteos probados</span>
        </div>
        <div className="conf-badge" style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}>
          {label}
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('score')

  useEffect(() => {
    fetch(`${API}/predecir`)
      .then(r => r.json())
      .then(json => {
        if (json.sin_prediccion) setError('Ingresa al menos 3 sorteos para generar tu primera predicción.')
        else if (json.error) setError(json.error)
        else setData(json)
      })
      .catch(() => setError('Error conectando con el servidor.'))
      .finally(() => setLoading(false))
  }, [])

  const nextDraw = () => {
    const now = new Date()
    for (let i = 1; i <= 7; i++) {
      const d = (now.getDay() + i) % 7
      if (d === 3 || d === 6) {
        const next = new Date(now); next.setDate(now.getDate() + i)
        return { dias: i, fecha: next.toLocaleDateString('es-DO', { weekday:'long', day:'numeric', month:'long' }) }
      }
    }
  }
  const draw = nextDraw()

  const factorNums = data?.prediccion?.factores || {}
  const pred = data?.prediccion
  const est = data?.estadisticas
  const conf = data?.confiabilidad

  return (
    <div className="home animate-in">

      {/* Hero header */}
      <div className="home-hero">
        <div className="hero-left">
          <div className="hero-eyebrow">🎱 LOTO LEIDSA · PRÓXIMO SORTEO</div>
          <h1 className="hero-title">{draw?.fecha}</h1>
          <div className="hero-countdown">
            en <strong>{draw?.dias}</strong> {draw?.dias === 1 ? 'día' : 'días'}
            {data?.generadaEn && (
              <span className="hero-meta">
                · Predicción generada con {data.sorteosAlGenerar} sorteos
              </span>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-info" style={{marginBottom:24}}>
          💡 {error}
        </div>
      )}

      {loading && (
        <div className="loading-wrap">
          <div className="loading-balls-row">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="loading-ball" style={{animationDelay:`${i*0.12}s`}}>?</div>
            ))}
          </div>
          <p className="loading-text">Calculando predicción...</p>
        </div>
      )}

      {data && !loading && (
        <>
          {/* ── PREDICCIÓN PRINCIPAL ── */}
          <div className="pred-card">
            <div className="pred-card-header">
              <div>
                <div className="pred-card-title">🎯 COMBINACIÓN RECOMENDADA</div>
                <div className="pred-card-sub">Análisis de {data.sorteosAlGenerar} sorteos · Score: frecuencia + rezago + pares</div>
              </div>
              <div className="pred-suma-badge">
                <span className="pred-suma-num">{pred?.suma}</span>
                <span className="pred-suma-label">suma total</span>
              </div>
            </div>

            <div className="pred-balls-row">
              {pred?.numeros?.map((n, i) => <Ball key={i} number={n} size="lg" variant="gold" />)}
            </div>

            {pred?.factores && (
              <div className="pred-factores">
                {factorNums.altoScore?.length > 0 && (
                  <div className="factor-chip chip-gold">🏆 Alto score: {factorNums.altoScore.join(', ')}</div>
                )}
                {factorNums.rezago?.length > 0 && (
                  <div className="factor-chip chip-blue">🧊 Por rezago: {factorNums.rezago.join(', ')}</div>
                )}
                {factorNums.pares?.length > 0 && (
                  <div className="factor-chip chip-green">🔗 Por pares: {factorNums.pares.join(', ')}</div>
                )}
              </div>
            )}

            {pred?.razonamiento && (
              <div className="pred-razonamiento">
                <div className="pred-razon-icon">🧠</div>
                <p>{pred.razonamiento}</p>
              </div>
            )}
          </div>

          {/* ── CONFIABILIDAD ── */}
          {conf && conf.probados > 0 && (
            <div className="section-card">
              <div className="section-title">📈 ÍNDICE DE CONFIABILIDAD</div>
              <div className="conf-note">Backtesting real: cuántos de nuestros top-10 estadísticos coincidieron con sorteos pasados</div>
              <ConfiabilidadRing porcentaje={conf.porcentaje} aciertos={conf.aciertos} probados={conf.probados} />
              {conf.detalle?.length > 0 && (
                <div className="backtesting-list">
                  <div className="bt-title">Últimos sorteos verificados</div>
                  {conf.detalle.map((d, i) => (
                    <div key={i} className="bt-row">
                      <span className="bt-fecha">{d.fecha}</span>
                      <div className="bt-balls">
                        {d.real.map((n, j) => (
                          <div key={j} className={`ball-sm ${d.predichos.includes(n) ? 'ball-sm-hit' : ''}`}>{n}</div>
                        ))}
                      </div>
                      <span className={`bt-count ${d.aciertos > 0 ? 'bt-hit' : ''}`}>{d.aciertos}/6</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── ESTADÍSTICAS ── */}
          {est && (
            <div className="section-card">
              <div className="section-title">📊 ANÁLISIS ESTADÍSTICO</div>
              <div className="stat-tabs">
                {[['score','🏆 Score'], ['freq','🔥 Frecuencia'], ['rezago','🧊 Rezago'], ['pares','🔗 Pares']].map(([id, label]) => (
                  <button key={id} className={`stat-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
                    {label}
                  </button>
                ))}
              </div>

              <div className="stat-panel">
                {tab === 'score' && (
                  <>
                    <p className="stat-desc">Score compuesto: frecuencia histórica (25%) + frecuencia reciente (25%) + rezago (30%) + pares (20%)</p>
                    {est.top10PorScore?.map((n, i) => (
                      <StatBar key={i} label={`Nº ${n.numero}`} value={n.score} max={est.top10PorScore[0].score}
                        sub={`${n.porcentaje}% · ${n.rezago} sorteos ausente`} color="gold" />
                    ))}
                  </>
                )}
                {tab === 'freq' && (
                  <>
                    <p className="stat-desc">Números que han salido más veces en el historial completo</p>
                    {est.top8PorFrecuencia?.map((n, i) => (
                      <StatBar key={i} label={`Nº ${n.numero}`} value={n.apariciones}
                        max={est.top8PorFrecuencia[0].apariciones} sub={`${n.porcentaje}% de sorteos`} color="gold" />
                    ))}
                  </>
                )}
                {tab === 'rezago' && (
                  <>
                    <p className="stat-desc">Números con más sorteos consecutivos sin aparecer — estadísticamente "deben" salir</p>
                    {est.top8PorRezago?.map((n, i) => (
                      <StatBar key={i} label={`Nº ${n.numero}`} value={n.rezago}
                        max={est.top8PorRezago[0].rezago} sub={`${n.apariciones} apariciones totales`} color="blue" />
                    ))}
                  </>
                )}
                {tab === 'pares' && (
                  <>
                    <p className="stat-desc">Pares de números que históricamente salen juntos en el mismo sorteo</p>
                    <div className="pares-grid">
                      {est.mejoresPares?.map((p, i) => {
                        const [a, b] = p.par.split('-')
                        return (
                          <div key={i} className="par-card">
                            <div className="par-balls">
                              <Ball number={a} size="sm" />
                              <span className="par-plus">+</span>
                              <Ball number={b} size="sm" />
                            </div>
                            <div className="par-cnt">{p.cnt}x juntos</div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>

              {est.distribucion && (
                <div className="dist-section">
                  <div className="dist-title">DISTRIBUCIÓN TÍPICA DE SORTEOS GANADORES</div>
                  <div className="dist-grid">
                    <div className="dist-item">
                      <span className="dist-val">{est.distribucion.sumaMedia}</span>
                      <span className="dist-label">Suma media</span>
                      <span className="dist-range">{est.distribucion.sumaMin}–{est.distribucion.sumaMax}</span>
                    </div>
                    <div className="dist-item">
                      <span className="dist-val">{est.distribucion.paresMedia}</span>
                      <span className="dist-label">Pares promedio</span>
                      <span className="dist-range">de 6 números</span>
                    </div>
                    <div className="dist-item">
                      <span className="dist-val">{est.distribucion.bajosMedia}</span>
                      <span className="dist-label">Del 1-20 promedio</span>
                      <span className="dist-range">de 6 números</span>
                    </div>
                    <div className="dist-item">
                      <span className="dist-val">{pred?.suma}</span>
                      <span className="dist-label">Suma predicción</span>
                      <span className={`dist-range ${pred?.suma >= est.distribucion.sumaMin && pred?.suma <= est.distribucion.sumaMax ? 'range-ok' : 'range-warn'}`}>
                        {pred?.suma >= est.distribucion.sumaMin && pred?.suma <= est.distribucion.sumaMax ? '✅ dentro del rango' : '⚠️ fuera del rango'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="disclaimer">
            ⚠️ Las predicciones son análisis estadísticos — la lotería es aleatoria. Juega con responsabilidad.
          </div>
        </>
      )}
    </div>
  )
}
