'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
async function handleLogin() {
    setLoading(true)
    setError('')

    console.log('Intentando login con:', email, password)

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    console.log('Respuesta:', data, error)

if (error) {
      console.log('Auth error:', error)
      setError('Error: ' + error.message)
      setLoading(false)
      return
    }

    // Verificar rol del usuario
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', data.user.id)
      .single()

    if (!profile) {
      setError('No se encontró tu perfil')
      setLoading(false)
      return
    }

    if (profile.status === 'pending') {
      setError('Tu cuenta está pendiente de aprobación')
      setLoading(false)
      return
    }

    if (profile.status === 'rejected') {
      setError('Tu solicitud fue rechazada')
      setLoading(false)
      return
    }

    // Redirigir según rol
    if (profile.role === 'admin') {
      router.push('/dashboard')
    } else {
      router.push('/home')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">📅</div>
          <h1 className="text-2xl font-bold text-gray-800">Agenda Virtual</h1>
          <p className="text-gray-500 text-sm mt-1">Inicia sesión para continuar</p>
        </div>

        {/* Formulario */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Correo electrónico
            </label>
<input
  type="email"
  value={email}
  onChange={e => setEmail(e.target.value)}
  placeholder="tu@correo.com"
  autoComplete="off"
  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
/>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contraseña
            </label>
<input
  type="password"
  value={password}
  onChange={e => setPassword(e.target.value)}
  placeholder="••••••••"
  autoComplete="off"
  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
/>
          </div>

          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 text-sm"
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
          </button>

          <div className="text-center mt-2">
            <button
              onClick={() => router.push('/recuperar')}
              className="text-sm text-purple-600 hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <button
            onClick={() => router.push('/registro')}
            className="w-full border border-purple-600 text-purple-600 font-semibold py-3 rounded-lg transition hover:bg-purple-50 text-sm"
          >
            Crear cuenta nueva
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Agenda Virtual
        </p>
      </div>
    </div>
  )
}