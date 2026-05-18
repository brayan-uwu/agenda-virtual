'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default function DashboardPage() {
  const router = useRouter()
  const supabase = createClient()
  const [appointments, setAppointments] = useState([])
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [adminName, setAdminName] = useState('')
  const [selectedApt, setSelectedApt] = useState(null)
  const [adminNotes, setAdminNotes] = useState('')
  const [sending, setSending] = useState(false)
  const [view, setView] = useState('lista')
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => { checkSession() }, [])

  async function checkSession() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { router.push('/login'); return }
    const { data: profile } = await supabase
      .from('profiles')
      .select('name, role')
      .eq('id', session.user.id)
      .single()
    if (!profile || profile.role !== 'admin') { router.push('/login'); return }
    setAdminName(profile.name)
    fetchAppointments()
  }

  async function fetchAppointments() {
    const { data } = await supabase
      .from('appointments')
      .select('*, profiles(name, email)')
      .order('date', { ascending: true })
    const all = data || []
    setAppointments(all.filter(a => a.status !== 'pending'))
    setPending(all.filter(a => a.status === 'pending'))
    setLoading(false)
  }

  function exportToCSV() {
    const headers = ['ID', 'Cliente', 'Email', 'Fecha', 'Hora', 'Dirección', 'Notas', 'Estado', 'Notas Admin']
    const allApts = [...pending, ...appointments]
    
    const rows = allApts.map(apt => [
      apt.id,
      `"${apt.profiles?.name || ''}"`,
      `"${apt.profiles?.email || ''}"`,
      apt.date,
      apt.time?.slice(0, 5),
      `"${apt.address || ''}"`,
      `"${apt.notes || ''}"`,
      apt.status,
      `"${apt.admin_notes || ''}"`
    ])

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `citas_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  async function handleConfirm() {
    setSending(true)
    await supabase
      .from('appointments')
      .update({ status: 'confirmed', admin_notes: adminNotes })
      .eq('id', selectedApt.id)
    if (selectedApt.profiles?.email) {
      await fetch('/api/emails/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: selectedApt.profiles.email,
          name: selectedApt.profiles.name,
          date: selectedApt.date,
          time: selectedApt.time?.slice(0, 5),
          adminNotes
        })
      })
    }
    setSelectedApt(null)
    setAdminNotes('')
    setSending(false)
    fetchAppointments()
  }

  async function handleCancel() {
    setSending(true)
    await supabase
      .from('appointments')
      .update({ status: 'cancelled', admin_notes: adminNotes })
      .eq('id', selectedApt.id)
    setSelectedApt(null)
    setAdminNotes('')
    setSending(false)
    fetchAppointments()
  }

  async function deleteAppointment(id) {
    if (!confirm('¿Eliminar esta cita?')) return
    await supabase.from('appointments').delete().eq('id', id)
    fetchAppointments()
  }

  async function logout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  function getDaysInMonth() {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days = []
    for (let i = 0; i < firstDay; i++) days.push(null)
    for (let i = 1; i <= daysInMonth; i++) days.push(i)
    return days
  }

  function getAppointmentsForDay(day) {
    if (!day) return []
    const year = currentMonth.getFullYear()
    const month = String(currentMonth.getMonth() + 1).padStart(2, '0')
    const dayStr = String(day).padStart(2, '0')
    const dateStr = `${year}-${month}-${dayStr}`
    return appointments.filter(a => a.date === dateStr && a.status !== 'cancelled')
  }

  function isToday(day) {
    const today = new Date()
    return day === today.getDate() &&
      currentMonth.getMonth() === today.getMonth() &&
      currentMonth.getFullYear() === today.getFullYear()
  }

  const today = new Date().toISOString().split('T')[0]
  const todayApts = appointments.filter(a => a.date === today)
  const upcoming = appointments.filter(a => a.date >= today)
  const monthName = currentMonth.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })

  const statusColor = {
    confirmed: 'bg-green-100 text-green-700',
    pending: 'bg-yellow-100 text-yellow-700',
    cancelled: 'bg-red-100 text-red-700'
  }
  const statusLabel = {
    confirmed: 'Confirmada',
    pending: 'Pendiente',
    cancelled: 'Cancelada'
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📅</span>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Agenda Virtual</h1>
            <p className="text-xs text-gray-400">Bienvenida, {adminName} 👋</p>
          </div>
        </div>
        <button onClick={logout} className="text-sm text-red-400 hover:text-red-600 font-medium">
          Cerrar sesión
        </button>
      </div>

      <div className="max-w-5xl mx-auto p-4">

        {/* Tarjetas resumen */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 mt-4">
          <div className="bg-white rounded-2xl shadow-sm p-4 text-center border border-gray-100">
            <p className="text-3xl font-bold text-purple-500">{todayApts.length}</p>
            <p className="text-xs text-gray-400 mt-1 font-medium uppercase tracking-wide">Hoy</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm p-4 text-center border border-gray-100">
            <p className="text-3xl font-bold text-blue-500">{upcoming.length}</p>
            <p className="text-xs text-gray-400 mt-1 font-medium uppercase tracking-wide">Próximas</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm p-4 text-center border border-gray-100">
            <p className="text-3xl font-bold text-green-500">{appointments.length}</p>
            <p className="text-xs text-gray-400 mt-1 font-medium uppercase tracking-wide">Total</p>
          </div>
          <div
            onClick={() => router.push('/clientes')}
            className="bg-white rounded-2xl shadow-sm p-4 text-center border border-yellow-100 cursor-pointer hover:bg-yellow-50 transition"
          >
            <p className="text-3xl font-bold text-yellow-500">{pending.length}</p>
            <p className="text-xs text-gray-400 mt-1 font-medium uppercase tracking-wide">Pendientes</p>
          </div>
        </div>

        {/* Solicitudes pendientes */}
        {pending.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              📬 Solicitudes por revisar
            </h2>
            <div className="space-y-2">
              {pending.map(apt => (
                <div key={apt.id} className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-800 text-base">{apt.profiles?.name}</p>
                    <p className="text-sm text-gray-500 mt-0.5">📆 {apt.date} — 🕐 {apt.time?.slice(0, 5)}</p>
                    {apt.notes && <p className="text-xs text-gray-400 mt-1">📝 {apt.notes}</p>}
                  </div>
                  <button
                    onClick={() => { setSelectedApt(apt); setAdminNotes('') }}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition ml-4 whitespace-nowrap"
                  >
                    Revisar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabs y controles */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <div className="flex bg-white rounded-xl shadow-sm p-1 gap-1 border border-gray-100">
            <button
              onClick={() => setView('lista')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                view === 'lista' ? 'bg-purple-600 text-white' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              📋 Lista
            </button>
            <button
              onClick={() => setView('calendario')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                view === 'calendario' ? 'bg-purple-600 text-white' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              📅 Calendario
            </button>
          </div>
          
          <div className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
            {view === 'lista' && (
              <input
                type="text"
                placeholder="Buscar cliente..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="flex-1 sm:w-48 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            )}
            <button
              onClick={exportToCSV}
              className="border border-green-200 text-green-600 text-sm font-semibold px-3 py-2 rounded-xl transition hover:bg-green-50"
              title="Descargar datos"
            >
              ⬇️ CSV
            </button>
            <button
              onClick={() => router.push('/clientes')}
              className="border border-purple-200 text-purple-600 text-sm font-semibold px-3 py-2 rounded-xl transition hover:bg-purple-50"
            >
              👥 Clientes
            </button>
            <button
              onClick={() => router.push('/dashboard/nueva-cita')}
              className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-3 py-2 rounded-xl transition"
            >
              + Nueva cita
            </button>
          </div>
        </div>

        {/* VISTA LISTA */}
        {view === 'lista' && (
          <>
            {loading ? (
              <p className="text-center text-gray-400 py-8">Cargando...</p>
            ) : appointments.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-sm p-8 text-center border border-gray-100">
                <p className="text-4xl mb-2">📭</p>
                <p className="text-gray-400 text-sm">No hay citas confirmadas aún</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcoming
                  .filter(apt => 
                    apt.profiles?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    apt.notes?.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map(apt => (
                  <div key={apt.id} className="bg-white rounded-2xl shadow-sm p-4 border border-gray-100">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <p className="font-bold text-gray-900 text-base">{apt.profiles?.name}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${statusColor[apt.status]}`}>
                            {statusLabel[apt.status]}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">📆 {apt.date} — 🕐 {apt.time?.slice(0, 5)}</p>
                        {apt.address && <p className="text-sm text-gray-500">📍 {apt.address}</p>}
                        {apt.notes && <p className="text-xs text-gray-400 mt-1">📝 {apt.notes}</p>}
                        {apt.admin_notes && <p className="text-xs text-purple-400 mt-1">💬 {apt.admin_notes}</p>}
                      </div>
                      <div className="flex gap-2 ml-3">
                        <button
                          onClick={() => router.push(`/dashboard/editar-cita/${apt.id}`)}
                          className="text-blue-500 hover:text-blue-700 text-xs font-semibold border border-blue-200 px-3 py-1.5 rounded-lg"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => deleteAppointment(apt.id)}
                          className="text-red-400 hover:text-red-600 text-xs font-semibold border border-red-200 px-3 py-1.5 rounded-lg"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* VISTA CALENDARIO */}
        {view === 'calendario' && (
          <div className="bg-white rounded-2xl shadow-sm p-4 border border-gray-100">

            {/* Navegación mes */}
            <div className="flex justify-between items-center mb-4">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                className="text-gray-400 hover:text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition text-lg"
              >
                ←
              </button>
              <h2 className="text-base font-bold text-gray-800 capitalize">{monthName}</h2>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                className="text-gray-400 hover:text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition text-lg"
              >
                →
              </button>
            </div>

            {/* Días de la semana */}
            <div className="grid grid-cols-7 mb-2">
              {['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].map(d => (
                <div key={d} className="text-center text-xs text-gray-400 font-semibold py-1">{d}</div>
              ))}
            </div>

            {/* Días del mes */}
            <div className="grid grid-cols-7 gap-1">
              {getDaysInMonth().map((day, i) => {
                const dayApts = getAppointmentsForDay(day)
                return (
                  <div
                    key={i}
                    className={`
                      min-h-16 p-1 rounded-xl border transition
                      ${!day ? 'border-transparent' : 'border-gray-100 hover:border-purple-200'}
                      ${isToday(day) ? 'border-purple-400 bg-purple-50' : 'bg-gray-50'}
                      ${dayApts.length > 0 ? 'bg-white' : ''}
                    `}
                  >
                    {day && (
                      <>
                        <p className={`text-xs font-bold mb-1 ${isToday(day) ? 'text-purple-600' : 'text-gray-500'}`}>
                          {day}
                        </p>
                        <div className="space-y-0.5">
                          {dayApts.map(apt => (
                            <div
                              key={apt.id}
                              onClick={() => setSelectedApt(apt)}
                              className="bg-purple-100 text-purple-700 text-xs rounded-lg px-1 py-0.5 cursor-pointer hover:bg-purple-200 transition truncate"
                            >
                              <span className="font-semibold">{apt.time?.slice(0, 5)}</span> {apt.profiles?.name?.split(' ')[0]}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Leyenda */}
            <div className="flex gap-4 justify-center mt-4 text-xs text-gray-400">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-purple-100"></div>
                <span>Cita confirmada</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded border-2 border-purple-400"></div>
                <span>Hoy</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL */}
      {selectedApt && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              {selectedApt.status === 'pending' ? '📬 Solicitud de cita' : '📋 Detalle de cita'}
            </h2>

            <div className="bg-gray-50 rounded-xl p-4 mb-4 space-y-2">
              <p className="text-sm"><span className="font-semibold text-gray-700">👤 Cliente:</span> <span className="text-gray-600">{selectedApt.profiles?.name}</span></p>
              <p className="text-sm"><span className="font-semibold text-gray-700">📆 Fecha:</span> <span className="text-gray-600">{selectedApt.date}</span></p>
              <p className="text-sm"><span className="font-semibold text-gray-700">🕐 Hora:</span> <span className="text-gray-600">{selectedApt.time?.slice(0, 5)}</span></p>
              {selectedApt.address && <p className="text-sm"><span className="font-semibold text-gray-700">📍 Dirección:</span> <span className="text-gray-600">{selectedApt.address}</span></p>}
              {selectedApt.notes && <p className="text-sm"><span className="font-semibold text-gray-700">📝 Notas:</span> <span className="text-gray-600">{selectedApt.notes}</span></p>}
            </div>

            {selectedApt.status === 'pending' && (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  💬 Mensaje para el cliente <span className="text-gray-400 font-normal">(opcional)</span>
                </label>
                <textarea
                  value={adminNotes}
                  onChange={e => setAdminNotes(e.target.value)}
                  placeholder="ej: Te espero puntual, trae tus cosas..."
                  rows={3}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-50"
                />
              </div>
            )}

            <div className="flex gap-2">
              {selectedApt.status === 'pending' && (
                <>
                  <button
                    onClick={handleConfirm}
                    disabled={sending}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-50 text-sm"
                  >
                    {sending ? 'Enviando...' : '✅ Confirmar'}
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={sending}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-50 text-sm"
                  >
                    ❌ Cancelar
                  </button>
                </>
              )}
              {selectedApt.status !== 'pending' && (
                <>
                  <button
                    onClick={() => { setSelectedApt(null); router.push(`/dashboard/editar-cita/${selectedApt.id}`) }}
                    className="flex-1 border border-blue-200 text-blue-500 font-semibold py-2.5 rounded-xl transition hover:bg-blue-50 text-sm"
                  >
                    ✏️ Editar
                  </button>
                  <button
                    onClick={() => { deleteAppointment(selectedApt.id); setSelectedApt(null) }}
                    className="flex-1 border border-red-200 text-red-400 font-semibold py-2.5 rounded-xl transition hover:bg-red-50 text-sm"
                  >
                    🗑️ Eliminar
                  </button>
                </>
              )}
              <button
                onClick={() => { setSelectedApt(null); setAdminNotes('') }}
                className="px-4 border border-gray-200 text-gray-500 font-semibold py-2.5 rounded-xl transition hover:bg-gray-50 text-sm"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}