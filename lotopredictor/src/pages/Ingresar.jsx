import React, { useState } from 'react'
import './Ingresar.css'

const API = '/.netlify/functions'

export default function Ingresar() {
  const [fecha, setFecha] = useState(() => new Date().toISOString().split('T')[0])
  const [numeros, setNumeros] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [error, setError] = useState(null)

  const handleNumero = (idx, val) => {
    const clean = val.replace(/\D/g, '').slice(0, 2)
    const nums = [...numeros]
    nums[idx] = clean
    setNumeros(nums)
  }

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      document.getElementById(`num-${idx + 1}`)?.focus()
    }
  }

  const validate = () => {
    const parsed = numeros.map(n => parseInt(n))
    if (parsed.some(n => isNaN(n))) return 'Ingresa los 6 números'
    if (parsed.some(n => n < 1 || n > 40)) return 'Todos los números deben estar entre 1 y 40'
    if (new Set(parsed).size !== 6) return 'Los números no pueden repetirse'
    return null
  }

  const guardar = async () => {
    const err = validate()
    if (err) { setError(err); return }
    setLoading(true)
    setError(null)
    setResultado(null)
    try {
      const res = await fetch(`${API}/sorteos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha, numeros: numeros.map(n => parseInt(n)) })
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || 'Error al guardar')
      } else {
        setResultado({ ...json, numerosGuardados: [...numeros].map(n => parseInt(n)).sort((a,b)=>a-b) })
        setNumeros(['', '', '', '', '', ''])
      }
    } catch (e) {
      setError('Error de conexión.')
    }
    setLoading(false)
  }

  const numsFilled = numeros.filter(n => n !== '').length
  const comp = resultado?.comparacion
  const nueva = resultado?.nuevaPrediccion

  return (
    <div className="ingresar animate-in">

      <div className="ing-header">
        <h1 className="page-title">INGRESAR SORTEO</h1>
        <p className="page-sub">Registra los números ganadores · La predicción se actualiza automáticamente</p>
      </div>

      {error && <div className="alert alert-error">⚠️ {error}</div>}

      {/* ── RESULTADO DE COMPARACIÓN ── */}
      {resultado && (
        <div className={`result-card ${comp?.cantidadAciertos > 0 ? 'result-hit' : 'result-miss'}`}>
          <div className="result-header">
            <div className="result-icon">
              {comp?.cantidadAciertos >= 3 ? '🏆' : comp?.cantidadAciertos > 0 ? '🎯' : '📊'}
            </div>
            <div>
              <div className="result-title">
                {comp?.cantidadAciertos > 0
                  ? `¡Acertamos ${comp.cantidadAciertos} número${comp.cantidadAciertos > 1 ? 's' : ''}!`
                  : 'Sorteo registrado'}
              </div>
              <div className="result-sub">
                {comp?.cantidadAciertos > 0
                  ? `Los números ${comp.aciertos.join(', ')} estaban en nuestra predicción`
                  : 'Esta vez no coincidimos — el modelo aprende con cada sorteo'}
              </div>
            </div>
          </div>

          {comp && (
            <div className="result-compare">
              <div className="compare-col">
                <div className="compare-label">NÚMEROS PREDICHOS</div>
                <div className="compare-balls">
                  {[...comp.numerosPredichos].sort((a,b)=>a-b).map((n, i) => (
                    <div key={i} className={`cball ${comp.aciertos.includes(n) ? 'cball-hit' : 'cball-miss'}`}>
                      {n}
                      {comp.aciertos.includes(n) && <span className="cball-check">✓</span>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="compare-vs">VS</div>
              <div className="compare-col">
                <div className="compare-label">NÚMEROS REALES</div>
                <div className="compare-balls">
                  {resultado.numerosGuardados.map((n, i) => (
                    <div key={i} className={`cball ${comp.aciertos.includes(n) ? 'cball-hit' : 'cball-real'}`}>
                      {n}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Nueva predicción auto-generada */}
          {nueva?.prediccion && (
            <div className="nueva-pred">
              <div className="nueva-pred-title">🔮 NUEVA PREDICCIÓN GENERADA AUTOMÁTICAMENTE</div>
              <div className="nueva-pred-balls">
                {nueva.prediccion.numeros.map((n, i) => (
                  <div key={i} className="npball">{n}</div>
                ))}
              </div>
              <p className="nueva-pred-sub">
                Ve a <strong>Predicciones</strong> para ver el análisis completo
              </p>
            </div>
          )}

          {!nueva?.prediccion && (
            <div className="nueva-pred-generating">
              <span className="spinner" style={{width:14,height:14}} />
              Generando nueva predicción...
            </div>
          )}
        </div>
      )}

      {/* ── FORMULARIO ── */}
      <div className="ing-form-card">
        <div className="ing-form-inner">

          <div className="ing-section">
            <label className="ing-label">📅 FECHA DEL SORTEO</label>
            <div className="date-wrap">
              <input
                type="date"
                value={fecha}
                onChange={e => setFecha(e.target.value)}
                className="date-input"
              />
              <div className="date-hint">Sorteos: miércoles y sábados</div>
            </div>
          </div>

          <div className="ing-section">
            <label className="ing-label">
              🎱 NÚMEROS GANADORES
              <span className="ing-count">{numsFilled}/6</span>
            </label>
            <div className="num-grid">
              {numeros.map((n, idx) => (
                <div key={idx} className={`num-cell ${n ? 'num-filled' : ''}`}>
                  <div className="num-pos">{idx + 1}</div>
                  <input
                    id={`num-${idx}`}
                    type="text"
                    inputMode="numeric"
                    value={n}
                    onChange={e => handleNumero(idx, e.target.value)}
                    onKeyDown={e => handleKeyDown(idx, e)}
                    placeholder="—"
                    className="num-input"
                    maxLength={2}
                  />
                </div>
              ))}
            </div>
            <div className="ing-hint">Números del 1 al 40 · Sin repetir · Enter para avanzar</div>
          </div>

          {numsFilled === 6 && (
            <div className="preview-wrap">
              <div className="preview-label">VISTA PREVIA — ORDENADO</div>
              <div className="preview-balls">
                {[...numeros].map(n=>parseInt(n)).sort((a,b)=>a-b).map((n, i) => (
                  <div key={i} className="pball">{n}</div>
                ))}
              </div>
              <div className="preview-suma">
                Suma: <strong>{[...numeros].map(n=>parseInt(n)).reduce((a,b)=>a+b,0)}</strong>
              </div>
            </div>
          )}

          <button
            className="btn-guardar"
            onClick={guardar}
            disabled={loading || numsFilled !== 6}
          >
            {loading
              ? <><span className="spinner" style={{width:18,height:18}} /> Guardando y generando predicción...</>
              : <><span>💾</span> Guardar Sorteo</>
            }
          </button>
        </div>

        {/* Sidebar info */}
        <div className="ing-sidebar">
          <div className="sidebar-section">
            <div className="sidebar-title">📌 REGLAS LOTO LEIDSA</div>
            <ul className="sidebar-list">
              <li>Elige 6 números del <strong>1 al 40</strong></li>
              <li>Sorteos: <strong>miércoles y sábados</strong></li>
              <li>Acierta 3+ para ganar premio</li>
              <li>Precio por jugada: <strong>RD$50</strong></li>
            </ul>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-title">💡 CONSEJOS</div>
            <ul className="sidebar-list">
              <li>Ingresa resultados después de cada sorteo</li>
              <li>La predicción se genera automáticamente al guardar</li>
              <li>Con +15 sorteos la precisión mejora notablemente</li>
              <li>Los números en verde = acertamos en la predicción anterior</li>
            </ul>
          </div>
          <div className="sidebar-section legend-section">
            <div className="sidebar-title">🎨 LEYENDA</div>
            <div className="legend-item">
              <div className="cball cball-hit" style={{width:28,height:28,fontSize:12}}>7</div>
              <span>Número acertado</span>
            </div>
            <div className="legend-item">
              <div className="cball cball-miss" style={{width:28,height:28,fontSize:12}}>3</div>
              <span>Predicho, no salió</span>
            </div>
            <div className="legend-item">
              <div className="cball cball-real" style={{width:28,height:28,fontSize:12}}>9</div>
              <span>Salió, no predicho</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
