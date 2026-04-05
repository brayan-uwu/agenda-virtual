import { sendConfirmationEmail } from '@/lib/emails'

export async function POST(request) {
  const { email, name, date, time, adminNotes } = await request.json()
  try {
    await sendConfirmationEmail(email, name, date, time, adminNotes)
    return Response.json({ ok: true })
  } catch (error) {
    console.log('Error:', error.message)
    return Response.json({ error: error.message }, { status: 500 })
  }
}