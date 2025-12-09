import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const ROUTE_CONFIG = {
  public: ['/', '/about', '/contact'],
  auth: ['/login', '/sign-up', '/forgot-password'],
  protected: ['/dashboard' ,'/dashboard/reminders', '/profile', '/settings'],
  defaultAuthRedirect: '/dashboard',
  defaultUnauthRedirect: '/login',
}

function isRouteMatch(pathname: string, routes: string[]): boolean {
  return routes.some(route => pathname === route || pathname.startsWith(route + '/'))
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // ✅ This validates the user BEFORE page loads
  const { data: { user } } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  const isPublic = isRouteMatch(pathname, ROUTE_CONFIG.public)
  const isAuth = isRouteMatch(pathname, ROUTE_CONFIG.auth)
  const isProtected = isRouteMatch(pathname, ROUTE_CONFIG.protected)



  // Redirect unauthenticated users from protected routes
  if (isProtected && !user) {
    const url = new URL(ROUTE_CONFIG.defaultUnauthRedirect, request.url)
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // Redirect authenticated users from auth pages
  if (isAuth && user) {
    const url = new URL(ROUTE_CONFIG.defaultAuthRedirect, request.url)
    return NextResponse.redirect(url)
  }

  if (isPublic && user) {
    const url = new URL(ROUTE_CONFIG.defaultAuthRedirect, request.url)
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}