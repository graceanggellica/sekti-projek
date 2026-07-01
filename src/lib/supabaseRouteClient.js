// src/lib/supabaseRouteClient.js
// Helper terpusat untuk createServerClient di Route Handlers (API routes).
// Menggunakan metode getAll/setAll yang direkomendasikan Supabase SSR terbaru.

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Buat Supabase client untuk digunakan di dalam API Route Handler.
 * Secara otomatis membaca dan menulis cookies via next/headers.
 *
 * @returns {Promise<import("@supabase/supabase-js").SupabaseClient>}
 */
export async function createRouteClient() {
    const cookieStore = await cookies();
    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) => {
                            cookieStore.set(name, value, options);
                        });
                    } catch {
                        // setAll dipanggil dari Server Component — bisa diabaikan jika
                        // middleware sudah menangani refresh session.
                    }
                },
            },
        }
    );
}

