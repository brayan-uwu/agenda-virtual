'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default function ClientesPage() {
  const router = useRouter()
  const supabase = createClient()
  const [clients, setClients] = useState([])
  const [requests, setRequests] = useState([])
  const [view, setView] = useState('clients')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [error, setError] = useState('')
  const [showAguinaldo, setShowAguinaldo] = useState(false)
  const [aguinaldoAccount, setAguinaldoAccount] = useState('')
  const [sendingAguinaldo, setSendingAguinaldo] = useState(false)
  const [aguinaldoSent, setAguinaldoSent] = useState(false)

  useEffect(() => { checkSession() }, [])

  async function checkSession() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { router.push('/login'); return }
    fetchAll()
  }

  async function fetchAll() {
    setLoading(true)
    const { data: clientsData } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'client')
      .eq('status', 'approved')
      .order('name')
    const { data: requestsData } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'client')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    setClients(clientsData || [])
    setRequests(requestsData || [])
    setLoading(false)
  }

  async function handleApprove(id, email, name) {
    await supabase.from('profiles').update({ status: 'approved' }).eq('id', id)
    await fetch('/api/emails/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name })
    })
    fetchAll()
  }

  async function handleReject(id, email, name) {
    await supabase.from('profiles').update({ status: 'rejected' }).eq('id', id)
    await fetch('/api/emails/reject', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name })
    })
    fetchAll()
  }

  async function handleDeleteClient(id) {
    if (!confirm('¿Eliminar este cliente? También se eliminarán sus citas.')) return
    await supabase.from('profiles').delete().eq('id', id)
    fetchAll()
  }

  async function handleSendAguinaldo(single = null) {
    setSendingAguinaldo(true)
    const targets = single ? [single] : clients.filter(c => c.email)
    for (const client of targets) {
      await fetch('/api/emails/aguinaldo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: client.email,
          name: client.name,
          accountNumber: aguinaldoAccount
        })
      })
    }
    setSendingAguinaldo(false)
    setAguinaldoSent(true)
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-gray-500 hover:text-gray-700">
            ← Volver
          </button>
          <h1 className="text-lg font-bold text-gray-800">Clientes</h1>
        </div>
        <div className="flex gap-2">
          {new Date().getMonth() === 11 && (
            <button
              onClick={() => setShowAguinaldo(true)}
              className="bg-yellow-400 hover:bg-yellow-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
            >
              🎄 Aguinaldo
            </button>
          )}
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
          >
            + Agregar
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4">

        {/* Formulario agregar cliente */}
        {showForm && (
          <div className="bg-white rounded-xl shadow-sm p-4 mb-4 space-y-3">
            <h3 className="font-semibold text-gray-700">Nuevo cliente</h3>
            <input
              type="text"
              placeholder="Nombre completo *"
              value={form.name}
              onChange={e => setForm({...form, name: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="email"
              placeholder="Correo electrónico"
              value={form.email}
              onChange={e => setForm({...form, email: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="tel"
              placeholder="Teléfono"
              value={form.phone}
              onChange={e => setForm({...form, phone: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              onClick={() => setShowForm(false)}
              className="w-full border border-gray-300 text-gray-600 text-sm font-semibold py-2 rounded-lg transition hover:bg-gray-50"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex bg-white rounded-xl shadow-sm p-1 gap-1 mb-4">
          <button
            onClick={() => setView('clients')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              view === 'clients' ? 'bg-purple-600 text-white' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            👥 Clientes ({clients.length})
          </button>
          <button
            onClick={() => setView('requests')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              view === 'requests' ? 'bg-purple-600 text-white' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            📬 Solicitudes {requests.length > 0 && (
              <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full ml-1">
                {requests.length}
              </span>
            )}
          </button>
        </div>

        {loading ? (
          <p className="text-center text-gray-400 py-8">Cargando...</p>
        ) : (
          <>
            {/* Lista de clientes aprobados */}
            {view === 'clients' && (
              <div className="space-y-3">
                {clients.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                    <p className="text-4xl mb-2">👥</p>
                    <p className="text-gray-500">No hay clientes aún</p>
                  </div>
                ) : clients.map(client => (
                  <div key={client.id} className="bg-white rounded-xl shadow-sm p-4 flex justify-between items-center">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-gray-800">{client.name}</p>
                        <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Activo</span>
                      </div>
                      {client.email && <p className="text-sm text-gray-500">📧 {client.email}</p>}
                      {client.phone && <p className="text-sm text-gray-500">📱 {client.phone}</p>}
                      {client.created_at && (
                        <p className="text-xs text-gray-400 mt-1">
                          📅 Registrado: {new Date(client.created_at).toLocaleDateString('es-MX')}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteClient(client.id)}
                      className="text-red-500 hover:text-red-700 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 transition"
                    >
                      Eliminar
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Solicitudes pendientes */}
            {view === 'requests' && (
              <div className="space-y-3">
                {requests.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                    <p className="text-4xl mb-2">📭</p>
                    <p className="text-gray-500">No hay solicitudes pendientes</p>
                  </div>
                ) : requests.map(req => (
                  <div key={req.id} className="bg-white rounded-xl shadow-sm p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-gray-800">{req.name}</p>
                        {req.email && <p className="text-sm text-gray-500">📧 {req.email}</p>}
                        {req.phone && <p className="text-sm text-gray-500">📞 {req.phone}</p>}
                        <p className="text-xs text-gray-400 mt-1">
                          Solicitó: {new Date(req.created_at).toLocaleDateString('es-MX')}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2 ml-4">
                        <button
                          onClick={() => handleApprove(req.id, req.email, req.name)}
                          className="bg-green-500 hover:bg-green-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                        >
                          ✅ Aprobar
                        </button>
                        <button
                          onClick={() => handleReject(req.id, req.email, req.name)}
                          className="bg-red-500 hover:bg-red-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                        >
                          ❌ Rechazar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* MODAL AGUINALDO */}
      {showAguinaldo && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-2">🎄 Correo de aguinaldo</h2>
            <p className="text-sm text-gray-500 mb-4">
              Se enviará un correo informativo con tu número de cuenta. Es completamente voluntario para tus clientes.
            </p>

            {aguinaldoSent ? (
              <div className="text-center py-4">
                <p className="text-4xl mb-2">🎉</p>
                <p className="text-gray-600 font-semibold">¡Correos enviados!</p>
                <button
                  onClick={() => { setShowAguinaldo(false); setAguinaldoSent(false) }}
                  className="mt-4 bg-purple-600 text-white text-sm font-semibold px-4 py-2 rounded-xl"
                >
                  Cerrar
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Número de cuenta
                  </label>
                  <input
                    type="text"
                    value={aguinaldoAccount}
                    onChange={e => setAguinaldoAccount(e.target.value)}
                    placeholder="ej: 4152 3156 7890 1234"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <p className="text-sm font-semibold text-gray-700 mb-2">
                  Clientes con correo ({clients.filter(c => c.email).length}):
                </p>
                <div className="space-y-2 max-h-40 overflow-y-auto mb-4">
                  {clients.filter(c => c.email).map(client => (
                    <div key={client.id} className="flex justify-between items-center bg-gray-50 rounded-xl px-3 py-2">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{client.name}</p>
                        <p className="text-xs text-gray-400">{client.email}</p>
                      </div>
                      <button
                        onClick={() => handleSendAguinaldo(client)}
                        disabled={sendingAguinaldo || !aguinaldoAccount}
                        className="text-xs bg-yellow-400 hover:bg-yellow-500 text-white font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50"
                      >
                        Enviar
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleSendAguinaldo()}
                    disabled={sendingAguinaldo || !aguinaldoAccount || clients.filter(c => c.email).length === 0}
                    className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-50 text-sm"
                  >
                    {sendingAguinaldo ? 'Enviando...' : '🎄 Enviar a todos'}
                  </button>
                  <button
                    onClick={() => setShowAguinaldo(false)}
                    className="px-4 border border-gray-200 text-gray-500 font-semibold py-2.5 rounded-xl transition hover:bg-gray-50 text-sm"
                  >
                    Cerrar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}