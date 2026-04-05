import { sendApprovalEmail } from '@/lib/emails'

export async function POST(request) {
  const { email, name } = await request.json()
  console.log('Intentando enviar correo a:', email, name)
  try {
    await sendApprovalEmail(email, name)
    console.log('Correo enviado exitosamente')
    return Response.json({ ok: true })
  } catch (error) {
    console.log('Error al enviar correo:', error.message)
    return Response.json({ error: error.message }, { status: 500 })
  }
}