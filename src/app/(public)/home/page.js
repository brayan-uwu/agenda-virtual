'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default function HomePage() {
  const router = useRouter()
  const supabase = createClient()
  const [profile, setProfile] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [availability, setAvailability] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('calendar')
  const [selectedDate, setSelectedDate] = useState(null)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [requestForm, setRequestForm] = useState({ date: '', time: '', notes: '' })
  const [requestSent, setRequestSent] = useState(false)

  useEffect(() => {
    checkSession()
  }, [])

useEffect(() => {
    if (profile) fetchAvailability()
  }, [currentMonth, profile, appointments])

  async function checkSession() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { router.push('/login'); return }

    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single()

    if (!prof || prof.status !== 'approved') {
      router.push('/login')
      return
    }

    setProfile(prof)

    const { data: apts } = await supabase
      .from('appointments')
      .select('*')
      .eq('client_id', session.user.id)
      .order('date', { ascending: true })

    setAppointments(apts || [])
    setLoading(false)
  }

async function fetchAvailability() {
    const month = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`
    const res = await fetch(`/api/availability?month=${month}&t=${Date.now()}`)
    const data = await res.json()
    setAvailability(data.ocupados || [])
  }

async function handleRequest() {
    if (!requestForm.date || !requestForm.time) {
      alert('Por favor selecciona fecha y hora')
      return
    }

    const today = new Date().toISOString().split('T')[0]
    if (requestForm.date < today) {
      alert('No puedes agendar citas en fechas pasadas.')
      return
    }

    // Verificar disponibilidad antes de enviar (máximo 1 cita por día)
    const ocupado = availability.some(a => a.date === requestForm.date)

    if (ocupado) {
      alert('Lo sentimos, ya hay una cita agendada para este día. Por favor elige otra fecha.')
      return
    }

    const { data: { session } } = await supabase.auth.getSession()

    // Verificar también en el servidor
    const checkRes = await fetch(`/api/availability?month=${requestForm.date.slice(0, 7)}&t=${Date.now()}`)
    const checkData = await checkRes.json()
    const ocupadoServidor = checkData.ocupados?.some(a => a.date === requestForm.date)

    if (ocupadoServidor) {
      alert('Lo sentimos, ese horario acaba de ser reservado. Por favor elige otro.')
      await fetchAvailability()
      return
    }

    const { error } = await supabase
      .from('appointments')
      .insert([{
        client_id: session.user.id,
        date: requestForm.date,
        time: requestForm.time,
        notes: requestForm.notes,
        status: 'pending'
      }])

    if (!error) {
      setRequestSent(true)
      setRequestForm({ date: '', time: '', notes: '' })
      await fetchAvailability()
      checkSession()
    } else {
      alert('Error al enviar solicitud: ' + error.message)
    }
  }
  async function logout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  // Generar días del mes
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

function isDayOccupied(day) {
    if (!day) return false
    const year = currentMonth.getFullYear()
    const month = String(currentMonth.getMonth() + 1).padStart(2, '0')
    const dayStr = String(day).padStart(2, '0')
    const dateStr = `${year}-${month}-${dayStr}`
    const result = availability.some(a => a.date === dateStr)
    if (result) console.log('Día ocupado:', dateStr)
    return result
  }

  function isToday(day) {
    const today = new Date()
    return day === today.getDate() &&
      currentMonth.getMonth() === today.getMonth() &&
      currentMonth.getFullYear() === today.getFullYear()
  }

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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">

      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="text-2xl">📅</span>
          <div>
            <h1 className="text-base font-bold text-gray-800">Agenda Virtual</h1>
            <p className="text-xs text-gray-500">Hola, {profile?.name} 👋</p>
          </div>
        </div>
        <button onClick={logout} className="text-sm text-red-500 hover:text-red-700">
          Salir
        </button>
      </div>

      <div className="max-w-lg mx-auto p-4">

        {/* Tabs */}
        <div className="flex bg-white rounded-xl shadow-sm p-1 gap-1 mb-4">
          <button
            onClick={() => setView('calendar')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              view === 'calendar' ? 'bg-purple-600 text-white' : 'text-gray-500'
            }`}
          >
            📆 Disponibilidad
          </button>
          <button
            onClick={() => setView('appointments')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              view === 'appointments' ? 'bg-purple-600 text-white' : 'text-gray-500'
            }`}
          >
            📋 Mis citas ({appointments.length})
          </button>
          <button
            onClick={() => setView('request')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              view === 'request' ? 'bg-purple-600 text-white' : 'text-gray-500'
            }`}
          >
            ➕ Solicitar
          </button>
        </div>

        {/* CALENDARIO */}
        {view === 'calendar' && (
          <div className="bg-white rounded-xl shadow-sm p-4">
            <div className="flex justify-between items-center mb-4">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                className="text-gray-500 hover:text-gray-700 px-2 py-1 rounded"
              >
                ←
              </button>
              <h2 className="text-base font-semibold text-gray-700 capitalize">{monthName}</h2>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                className="text-gray-500 hover:text-gray-700 px-2 py-1 rounded"
              >
                →
              </button>
            </div>

            {/* Días de la semana */}
            <div className="grid grid-cols-7 mb-2">
              {['Do','Lu','Ma','Mi','Ju','Vi','Sa'].map(d => (
                <div key={d} className="text-center text-xs text-gray-400 font-medium py-1">{d}</div>
              ))}
            </div>

            {/* Días del mes */}
            <div className="grid grid-cols-7 gap-1">
              {getDaysInMonth().map((day, i) => (
                <div
                  key={i}
                  onClick={() => day && setSelectedDate(day)}
                  className={`
                    aspect-square flex items-center justify-center rounded-lg text-sm font-medium cursor-pointer transition
                    ${!day ? '' : isDayOccupied(day)
                      ? 'bg-red-100 text-red-600'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }
                    ${isToday(day) ? 'ring-2 ring-purple-500' : ''}
                    ${selectedDate === day ? 'ring-2 ring-purple-600' : ''}
                  `}
                >
                  {day || ''}
                </div>
              ))}
            </div>

            {/* Leyenda */}
            <div className="flex gap-4 justify-center mt-4 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-green-100"></div>
                <span>Disponible</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-red-100"></div>
                <span>Ocupada</span>
              </div>
            </div>
          </div>
        )}

        {/* MIS CITAS */}
        {view === 'appointments' && (
          <div className="space-y-3">
            {appointments.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                <p className="text-4xl mb-2">📭</p>
                <p className="text-gray-500">No tienes citas aún</p>
                <button
                  onClick={() => setView('request')}
                  className="mt-4 bg-purple-600 text-white text-sm font-semibold px-4 py-2 rounded-lg"
                >
                  Solicitar una cita
                </button>
              </div>
            ) : appointments.map(apt => (
              <div key={apt.id} className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor[apt.status]}`}>
                        {statusLabel[apt.status]}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">📆 {apt.date} — 🕐 {apt.time?.slice(0, 5)}</p>
                    {apt.notes && <p className="text-xs text-gray-400 mt-1">📝 {apt.notes}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SOLICITAR CITA */}
        {view === 'request' && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            {requestSent ? (
              <div className="text-center py-4">
                <p className="text-4xl mb-3">🎉</p>
                <h2 className="text-lg font-semibold text-gray-700 mb-2">¡Solicitud enviada!</h2>
                <p className="text-sm text-gray-500 mb-4">
                  Tu solicitud fue recibida. Te avisaremos cuando sea confirmada.
                </p>
                <button
                  onClick={() => { setRequestSent(false); setView('appointments') }}
                  className="bg-purple-600 text-white text-sm font-semibold px-4 py-2 rounded-lg"
                >
                  Ver mis citas
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-gray-700 mb-4">Solicitar cita</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={requestForm.date}
                      onChange={e => setRequestForm({...requestForm, date: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hora deseada</label>
                    <input
                      type="time"
                      value={requestForm.time}
                      onChange={e => setRequestForm({...requestForm, time: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notas (opcional)</label>
                    <textarea
                      value={requestForm.notes}
                      onChange={e => setRequestForm({...requestForm, notes: e.target.value})}
                      placeholder="Indicaciones especiales..."
                      rows={3}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <button
                    onClick={handleRequest}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-lg transition text-sm"
                  >
                    Enviar solicitud
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Navegación inferior móvil */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 flex justify-around">
        <button onClick={() => setView('calendar')} className={`flex flex-col items-center text-xs gap-1 ${view === 'calendar' ? 'text-purple-600' : 'text-gray-400'}`}>
          <span className="text-lg">📆</span>
          Calendario
        </button>
        <button onClick={() => setView('appointments')} className={`flex flex-col items-center text-xs gap-1 ${view === 'appointments' ? 'text-purple-600' : 'text-gray-400'}`}>
          <span className="text-lg">📋</span>
          Mis citas
        </button>
        <button onClick={() => setView('request')} className={`flex flex-col items-center text-xs gap-1 ${view === 'request' ? 'text-purple-600' : 'text-gray-400'}`}>
          <span className="text-lg">➕</span>
          Solicitar
        </button>
      </div>

    </div>
  )
}