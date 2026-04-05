import { createClient } from '@supabase/supabase-js'
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
function isAdmin(request) {
  const token = request.headers.get('authorization')
  return token === `Bearer ${process.env.ADMIN_SECRET}`
}

// PUT - Editar cita
export async function PUT(request, { params }) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const body = await request.json()
  const { date, time, address, notes, status } = body

  const { data, error } = await supabaseAdmin
    .from('appointments')
    .update({ date, time, address, notes, status })
    .eq('id', params.id)
    .select()

  if (error) {
    return Response.json({ error: 'Error al actualizar cita' }, { status: 500 })
  }

  return Response.json({ appointment: data[0] })
}

// DELETE - Eliminar cita
export async function DELETE(request, { params }) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const { error } = await supabaseAdmin
    .from('appointments')
    .delete()
    .eq('id', params.id)

  if (error) {
    return Response.json({ error: 'Error al eliminar cita' }, { status: 500 })
  }

  return Response.json({ message: 'Cita eliminada correctamente' })
}