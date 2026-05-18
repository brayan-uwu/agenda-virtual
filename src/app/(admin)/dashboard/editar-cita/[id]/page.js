'use client'
import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default function EditarCitaPage({ params }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [clients, setClients] = useState([])
  const [form, setForm] = useState({
    client_id: '',
    date: '',
    time: '',
    address: '',
    notes: '',
    admin_notes: '',
    status: 'pending'
  })

  useEffect(() => {
    checkSession()
  }, [])

  async function checkSession() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { router.push('/login'); return }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (!profile || profile.role !== 'admin') { router.push('/login'); return }

    await fetchClients()
    await fetchAppointment()
  }

  async function fetchClients() {
    const { data } = await supabase
      .from('profiles')
      .select('id, name')
      .eq('role', 'client')
      .eq('status', 'approved')
      .order('name')
    setClients(data || [])
  }

  async function fetchAppointment() {
    const { data } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', resolvedParams.id)
      .single()

    if (data) {
      setForm({
        client_id: data.client_id || '',
        date: data.date || '',
        time: data.time?.slice(0, 5) || '',
        address: data.address || '',
        notes: data.notes || '',
        admin_notes: data.admin_notes || '',
        status: data.status || 'pending'
      })
    }
    setLoading(false)
  }

async function handleSave() {
    setSaving(true)

    // Obtener cita actual para comparar estado
    const { data: currentApt } = await supabase
      .from('appointments')
      .select('status, profiles(name, email)')
      .eq('id', resolvedParams.id)
      .single()

    const { error } = await supabase
      .from('appointments')
      .update({
        client_id: form.client_id,
        date: form.date,
        time: form.time,
        address: form.address,
        notes: form.notes,
        admin_notes: form.admin_notes,
        status: form.status
      })
      .eq('id', resolvedParams.id)

    if (!error) {
      // Si cambió a confirmada y tiene email, mandar correo
      if (form.status === 'confirmed' && 
          currentApt?.status !== 'confirmed' && 
          currentApt?.profiles?.email) {
        await fetch('/api/emails/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: currentApt.profiles.email,
            name: currentApt.profiles.name,
            date: form.date,
            time: form.time,
            adminNotes: form.admin_notes
          })
        })
      }
      router.push('/dashboard')
    } else {
      console.log('Error:', error.message)
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex items-center gap-3">
        <button
          onClick={() => router.push('/dashboard')}
          className="text-gray-500 hover:text-gray-700"
        >
          ← Volver
        </button>
        <h1 className="text-lg font-bold text-gray-800">Editar Cita</h1>
      </div>

      <div className="max-w-lg mx-auto p-4 mt-4">
        <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">

          {/* Cliente */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cliente</label>
            <select
              value={form.client_id}
              onChange={e => setForm({...form, client_id: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Selecciona un cliente</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Fecha */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
            <input
              type="date"
              value={form.date}
              onChange={e => setForm({...form, date: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Hora */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hora</label>
            <input
              type="time"
              value={form.time}
              onChange={e => setForm({...form, time: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Dirección */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
            <input
              type="text"
              value={form.address}
              onChange={e => setForm({...form, address: e.target.value})}
              placeholder="Calle, número, colonia..."
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Estado */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
            <select
              value={form.status}
              onChange={e => setForm({...form, status: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="pending">Pendiente</option>
              <option value="confirmed">Confirmada</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </div>

          {/* Notas del cliente */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notas del cliente
            </label>
            <textarea
              value={form.notes}
              onChange={e => setForm({...form, notes: e.target.value})}
              placeholder="Notas del cliente..."
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Mensaje admin */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              💬 Mensaje para el cliente
            </label>
            <textarea
              value={form.admin_notes}
              onChange={e => setForm({...form, admin_notes: e.target.value})}
              placeholder="ej: Te espero puntual, trae tus cosas..."
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 text-sm"
            >
              {saving ? 'Guardando...' : '💾 Guardar cambios'}
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="flex-1 border border-gray-300 text-gray-600 font-semibold py-3 rounded-lg transition hover:bg-gray-50 text-sm"
            >
              Cancelar
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}