import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function GET(request) {
  // Verificar que la petición viene de Vercel Cron
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  try {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - 14)

    const { data, error } = await supabaseAdmin
      .from('appointments')
      .delete()
      .lt('created_at', cutoffDate.toISOString())
      .select()

    if (error) throw error

    console.log(`Limpieza automática: ${data?.length || 0} citas eliminadas`)

    return Response.json({
      ok: true,
      deleted: data?.length || 0,
      cutoffDate: cutoffDate.toISOString()
    })
  } catch (error) {
    console.log('Error en limpieza:', error.message)
    return Response.json({ error: error.message }, { status: 500 })
  }
}