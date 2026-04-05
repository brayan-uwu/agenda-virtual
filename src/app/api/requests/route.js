import { createClient } from '@supabase/supabase-js'
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
import { sendApprovalEmail, sendRejectionEmail } from '@/lib/emails'

function isAdmin(request) {
  const token = request.headers.get('authorization')
  return token === `Bearer ${process.env.ADMIN_SECRET}`
}

// GET - Ver todas las solicitudes pendientes (solo admin)
export async function GET(request) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const { data, error } = await supabaseAdmin
    .from('client_requests')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  if (error) {
    return Response.json({ error: 'Error al obtener solicitudes' }, { status: 500 })
  }

  return Response.json({ requests: data })
}

// POST - Nueva solicitud de cliente (público)
export async function POST(request) {
  const body = await request.json()
  const { name, email, phone } = body

  if (!name) {
    return Response.json({ error: 'El nombre es requerido' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('client_requests')
    .insert([{ name, email, phone }])
    .select()

  if (error) {
    return Response.json({ error: 'Error al enviar solicitud' }, { status: 500 })
  }

  return Response.json({ message: 'Solicitud enviada correctamente' }, { status: 201 })
}

// PUT - Aprobar o rechazar solicitud (solo admin)
export async function PUT(request) {
  if (!isAdmin(request)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const body = await request.json()
  const { id, action } = body // action: 'approve' o 'reject'

  if (!id || !action) {
    return Response.json({ error: 'Faltan datos' }, { status: 400 })
  }

  // Obtener la solicitud
  const { data: requestData } = await supabaseAdmin
    .from('client_requests')
    .select('*')
    .eq('id', id)
    .single()

  if (!requestData) {
    return Response.json({ error: 'Solicitud no encontrada' }, { status: 404 })
  }

  if (action === 'approve') {
    // Mover a tabla clients
    await supabaseAdmin
      .from('clients')
      .insert([{
        name: requestData.name,
        email: requestData.email,
        phone: requestData.phone
      }])

    // Actualizar estado
    await supabaseAdmin
      .from('client_requests')
      .update({ status: 'approved' })
      .eq('id', id)

    // Enviar correo de aprobación
    if (requestData.email) {
      await sendApprovalEmail(requestData.email, requestData.name)
    }

    return Response.json({ message: 'Cliente aprobado correctamente' })
  }

  if (action === 'reject') {
    // Actualizar estado
    await supabaseAdmin
      .from('client_requests')
      .update({ status: 'rejected' })
      .eq('id', id)

    // Enviar correo de rechazo
    if (requestData.email) {
      await sendRejectionEmail(requestData.email, requestData.name)
    }

    return Response.json({ message: 'Solicitud rechazada' })
  }

  return Response.json({ error: 'Acción no válida' }, { status: 400 })
}