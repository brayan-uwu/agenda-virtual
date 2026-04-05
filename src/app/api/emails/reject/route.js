import { sendRejectionEmail } from '@/lib/emails'

export async function POST(request) {
  const { email, name } = await request.json()
  if (email) await sendRejectionEmail(email, name)
  return Response.json({ ok: true })
}