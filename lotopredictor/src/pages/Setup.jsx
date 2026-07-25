import React, { useState } from 'react'
import './Setup.css'

const API = '/.netlify/functions'

export default function Setup() {
  const [initLoading, setInitLoading] = useState(false)
  const [initResult, setInitResult] = useState(null)
  const [testLoading, setTestLoading] = useState(false)
  const [testResult, setTestResult] = useState(null)

  const initDB = async () => {
    setInitLoading(true); setInitResult(null)
    try {
      const res = await fetch(`${API}/init-db`, { method: 'POST' })
      const json = await res.json()
      setInitResult({ ok: res.ok, msg: json.message || json.error })
    } catch (e) {
      setInitResult({ ok: false, msg: 'Error: ' + e.message })
    }
    setInitLoading(false)
  }

  const testDB = async () => {
    setTestLoading(true); setTestResult(null)
    try {
      const res = await fetch(`${API}/sorteos`)
      const json = await res.json()
      if (Array.isArray(json)) setTestResult({ ok: true, msg: `✅ Conexión exitosa — ${json.length} sorteos en la base de datos` })
      else setTestResult({ ok: false, msg: json.error || 'Respuesta inesperada' })
    } catch (e) {
      setTestResult({ ok: false, msg: 'Error: ' + e.message })
    }
    setTestLoading(false)
  }

  return (
    <div className="setup animate-in">
      <h1 className="page-title">CONFIGURACIÓN</h1>
      <p className="page-sub">Inicializa la base de datos y verifica la conexión</p>

      <div className="setup-steps">
        <div className="step-card">
          <div className="step-num">1</div>
          <div className="step-body">
            <div className="step-title">VARIABLES DE ENTORNO EN NETLIFY</div>
            <p className="step-desc">Site configuration → Environment variables → Add variable</p>
            <div className="env-list">
              <div className="env-item">
                <span className="env-key">DATABASE_URL</span>
                <span className="env-val">Connection string de Neon (empieza con postgresql://)</span>
              </div>
              <div className="env-item">
                <span className="env-key">GROQ_API_KEY</span>
                <span className="env-val">API key de Groq (empieza con gsk_)</span>
              </div>
              <div className="env-item">
                <span className="env-key">URL</span>
                <span className="env-val">Tu URL de Netlify (ej: https://tu-sitio.netlify.app)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="step-card">
          <div className="step-num">2</div>
          <div className="step-body">
            <div className="step-title">INICIALIZAR BASE DE DATOS</div>
            <p className="step-desc">Crea las tablas en Neon. Solo una vez.</p>
            <button className="btn btn-primary" onClick={initDB} disabled={initLoading}>
              {initLoading ? <><span className="spinner" /> Inicializando...</> : '🗄️ Crear Tablas'}
            </button>
            {initResult && (
              <div className={`alert ${initResult.ok ? 'alert-success' : 'alert-error'}`} style={{marginTop:12,marginBottom:0}}>
                {initResult.msg}
              </div>
            )}
          </div>
        </div>

        <div className="step-card">
          <div className="step-num">3</div>
          <div className="step-body">
            <div className="step-title">VERIFICAR CONEXIÓN</div>
            <p className="step-desc">Confirma que todo funciona correctamente.</p>
            <button className="btn btn-secondary" onClick={testDB} disabled={testLoading}>
              {testLoading ? <><span className="spinner" /> Probando...</> : '🔌 Probar Conexión'}
            </button>
            {testResult && (
              <div className={`alert ${testResult.ok ? 'alert-success' : 'alert-error'}`} style={{marginTop:12,marginBottom:0}}>
                {testResult.msg}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
