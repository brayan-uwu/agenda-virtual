import { createClient } from '@supabase/supabase-js'
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

function isAdmin(request) {
  const token = request.headers.get('authorization')
  return token === `Bearer ${process.env.ADMIN_SECRET}`
}

// GET - Ver todos los clientes
export async function GET(request) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const { data, error } = await supabaseAdmin
    .from('clients')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    return Response.json({ error: 'Error al obtener clientes' }, { status: 500 })
  }

  return Response.json({ clients: data })
}

// POST - Agregar nuevo cliente
export async function POST(request) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const body = await request.json()
  const { name, email, phone } = body

  if (!name) {
    return Response.json({ error: 'El nombre es requerido' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('clients')
    .insert([{ name, email, phone }])
    .select()

  if (error) {
    return Response.json({ error: 'Error al crear cliente' }, { status: 500 })
  }

  return Response.json({ client: data[0] }, { status: 201 })
}

// DELETE - Eliminar cliente
export async function DELETE(request) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) {
    return Response.json({ error: 'ID requerido' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('clients')
    .delete()
    .eq('id', id)

  if (error) {
    return Response.json({ error: 'Error al eliminar cliente' }, { status: 500 })
  }

  return Response.json({ message: 'Cliente eliminado correctamente' })
}