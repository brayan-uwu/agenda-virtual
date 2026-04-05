import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function middleware(request) {
  const response = NextResponse.next({
    request: { headers: request.headers }
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            response.cookies.set(name, value, options)
          })
        }
      }
    }
  )

  const { data: { session } } = await supabase.auth.getSession()
  const path = request.nextUrl.pathname

  // Rutas que requieren estar logueado
  const protectedRoutes = ['/dashboard', '/clientes', '/home']
  const isProtected = protectedRoutes.some(route => path.startsWith(route))

  // Si no hay sesión y trata de entrar a ruta protegida → login
  if (isProtected && !session) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Si ya está logueado y va al login → redirigir según rol
  if (session && (path === '/login' || path === '/registro')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', session.user.id)
      .single()

    if (profile?.role === 'admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    if (profile?.role === 'client' && profile?.status === 'approved') {
      return NextResponse.redirect(new URL('/home', request.url))
    }
  }

  // Proteger rutas de admin para que clientes no entren
  if (session && path.startsWith('/dashboard') || path.startsWith('/clientes')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.redirect(new URL('/home', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/clientes/:path*',
    '/home/:path*',
    '/login',
    '/registro'
  ]
}
