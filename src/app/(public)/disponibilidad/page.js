'use client'
import { useState } from 'react'

export default function PublicPage() {
  const [view, setView] = useState('calendar') // 'calendar' o 'register'
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  async function handleRegister() {
    if (!form.name) {
      setError('El nombre es requerido')
      return
    }
    setLoading(true)
    setError('')

    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })

    const data = await res.json()

    if (!res.ok) {
      setError(data.error)
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 text-center">
        <div className="text-3xl mb-1">📅</div>
        <h1 className="text-xl font-bold text-gray-800">Agenda Virtual</h1>
        <p className="text-sm text-gray-500">Consulta disponibilidad</p>
      </div>

      {/* Tabs */}
      <div className="max-w-lg mx-auto px-4 mt-4">
        <div className="flex bg-white rounded-xl shadow-sm p-1 gap-1">
          <button
            onClick={() => setView('calendar')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              view === 'calendar'
                ? 'bg-purple-600 text-white'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            📆 Disponibilidad
          </button>
          <button
            onClick={() => setView('register')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              view === 'register'
                ? 'bg-purple-600 text-white'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            👤 Registrarme
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4">

        {/* Vista calendario */}
        {view === 'calendar' && (
          <div className="bg-white rounded-xl shadow-sm p-6 text-center">
            <p className="text-4xl mb-3">🗓️</p>
            <h2 className="text-lg font-semibold text-gray-700 mb-2">
              Disponibilidad
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              Aquí podrás ver los días disponibles y ocupados
            </p>
            <div className="flex gap-4 justify-center text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-400"></div>
                <span className="text-gray-600">Disponible</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-400"></div>
                <span className="text-gray-600">Ocupada</span>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-4">
              Calendario completo próximamente
            </p>
          </div>
        )}

        {/* Vista registro */}
        {view === 'register' && (
          <div className="bg-white rounded-xl shadow-sm p-6">

            {success ? (
              <div className="text-center py-4">
                <p className="text-4xl mb-3">🎉</p>
                <h2 className="text-lg font-semibold text-gray-700 mb-2">
                  ¡Solicitud enviada!
                </h2>
                <p className="text-sm text-gray-500">
                  Tu solicitud fue recibida. Te avisaremos por correo cuando sea aprobada.
                </p>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-gray-700 mb-1">
                  Solicitar registro
                </h2>
                <p className="text-sm text-gray-500 mb-4">
                  Llena el formulario y espera la aprobación
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={e => setForm({...form, name: e.target.value})}
                      placeholder="Tu nombre"
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={e => setForm({...form, email: e.target.value})}
                      placeholder="tu@correo.com"
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={e => setForm({...form, phone: e.target.value})}
                      placeholder="+52 55 1234 5678"
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  {error && <p className="text-red-500 text-sm">{error}</p>}

                  <button
                    onClick={handleRegister}
                    disabled={loading}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50"
                  >
                    {loading ? 'Enviando...' : 'Enviar solicitud'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}