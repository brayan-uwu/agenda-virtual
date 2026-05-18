import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const month = searchParams.get('month')

  if (!month) {
    return Response.json({ error: 'Mes requerido' }, { status: 400 })
  }

  try {
    const [year, m] = month.split('-')
    const lastDay = new Date(year, m, 0).getDate()

    const { data, error } = await supabaseAdmin
      .from('appointments')
      .select('date, time')
      .gte('date', `${month}-01`)
      .lte('date', `${month}-${lastDay}`)
      .in('status', ['confirmed', 'pending'])

    if (error) throw error

    return Response.json({ ocupados: data || [] })
  } catch (error) {
    console.log('Error availability:', error.message)
    return Response.json({ ocupados: [] })
  }
}