import { createClient } from '@supabase/supabase-js'
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
import bcrypt from 'bcryptjs'

export async function POST(request) {
  const body = await request.json()
  const { email, password } = body

  console.log('Email recibido:', email)
  console.log('Password recibido:', password)

  const { data, error } = await supabaseAdmin
    .from('admin_profile')
    .select('*')
    .eq('email', email)
    .single()

  console.log('Data de Supabase:', data)
  console.log('Error de Supabase:', error)

  if (error || !data) {
    return Response.json({ error: 'Credenciales incorrectas - no encontrado' }, { status: 401 })
  }

  const passwordMatch = await bcrypt.compare(password, data.password_hash)
  console.log('Password match:', passwordMatch)
  console.log('Hash en BD:', data.password_hash)

  if (!passwordMatch) {
    return Response.json({ error: 'Credenciales incorrectas - password' }, { status: 401 })
  }

  return Response.json({
    token: process.env.ADMIN_SECRET,
    name: data.name
  })
}