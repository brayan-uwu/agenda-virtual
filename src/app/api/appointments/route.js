import { createClient } from '@supabase/supabase-js'
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
function isAdmin(request) {
  const token = request.headers.get('authorization')
  return token === `Bearer ${process.env.ADMIN_SECRET}`
}

export async function GET(request) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const { data, error } = await supabaseAdmin
    .from('appointments')
    .select(`*, clients (id, name, email, phone)`)
    .order('date', { ascending: true })
    .order('time', { ascending: true })

  if (error) {
    return Response.json({ error: 'Error al obtener citas' }, { status: 500 })
  }

  return Response.json({ appointments: data })
}

export async function POST(request) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const body = await request.json()
  const { client_id, date, time, address, notes, status } = body

  if (!client_id || !date || !time || !address) {
    return Response.json({ error: 'Faltan campos requeridos' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('appointments')
    .insert([{ client_id, date, time, address, notes, status: status || 'pending' }])
    .select()

  if (error) {
    return Response.json({ error: 'Error al crear cita' }, { status: 500 })
  }

  return Response.json({ appointment: data[0] }, { status: 201 })
}