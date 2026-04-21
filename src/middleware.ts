import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/jwt';

const ROLE_PROTECTED_ROUTES = [
  { path: '/wholesaler-dashboard', roles: ['wholesaler', 'admin'] },
  { path: '/retailer-dashboard', roles: ['retailer', 'admin'] },
  { path: '/delivery-dashboard', roles: ['delivery', 'admin'] },
  { path: '/admin-dashboard', roles: ['admin'] },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next();

  // 1. Production-Grade Security Headers
  response.headers.set('X-DNS-Prefetch-Control', 'on');
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Basic CSP (Self and common external assets)
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.pusher.com https://unpkg.com; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://unpkg.com; img-src 'self' data: https://res.cloudinary.com https://*.tile.openstreetmap.org; connect-src 'self' https://*.pusher.com; font-src 'self' https://cdnjs.cloudflare.com;"
  );

  // 2. Role-Based Access Control (RBAC)
  const token = request.cookies.get('token')?.value;
  const matchingRule = ROLE_PROTECTED_ROUTES.find(route => pathname.startsWith(route.path));

  if (matchingRule) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    const user = await verifyToken(token);
    if (!user || !matchingRule.roles.includes(user.role)) {
      // If user is authenticated but wrong role, send to their actual home or '/'
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // 3. Prevent authenticated users from accessing login/signup
  if (pathname === '/login' || pathname === '/signup') {
    if (token) {
      const user = await verifyToken(token);
      if (user) {
        if (user.role === 'wholesaler') return NextResponse.redirect(new URL('/wholesaler-dashboard', request.url));
        if (user.role === 'retailer') return NextResponse.redirect(new URL('/retailer-dashboard', request.url));
        if (user.role === 'delivery') return NextResponse.redirect(new URL('/delivery-dashboard', request.url));
        return NextResponse.redirect(new URL('/', request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (handled by individual route rate limiters/logic)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
