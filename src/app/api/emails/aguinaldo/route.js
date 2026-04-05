import { sendAguinaldoEmail } from '@/lib/emails'

export async function POST(request) {
  const { email, name, accountNumber } = await request.json()
  console.log('Enviando aguinaldo a:', email, name, accountNumber)
  try {
    const result = await sendAguinaldoEmail(email, name, accountNumber)
    console.log('Resultado:', result)
    return Response.json({ ok: true })
  } catch (error) {
    console.log('Error aguinaldo:', error.message)
    return Response.json({ error: error.message }, { status: 500 })
  }
}