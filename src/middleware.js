// src/middleware.js
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function middleware(request) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  let user = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error) {
      user = data?.user;
    } else {
      console.warn("Middleware auth session warning (clearing stale cookies):", error.message);
      // Hapus semua cookie supabase yang rusak/stale agar tidak terus memicu error
      const cookiesToDelete = request.cookies.getAll().filter(c => c.name.startsWith('sb-'));
      cookiesToDelete.forEach(c => {
        supabaseResponse.cookies.delete(c.name);
      });
    }
  } catch (err) {
    console.error("Middleware auth error:", err);
  }

  if (!user && request.nextUrl.pathname !== '/auth/dashboard/export-calendar') {
    const redirectUrl = new URL('/auth/login', request.url);
    const pathWithQuery = request.nextUrl.pathname + request.nextUrl.search;
    redirectUrl.searchParams.set('returnTo', pathWithQuery);
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/auth/dashboard/:path*',
    '/auth/dosen-dashboard/:path*',
    '/profile',
    '/profile/:path*',
  ],
};

