import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Browser-aware Supabase client that also mirrors auth tokens to cookies,
// enabling middleware/SSR to read the session reliably.
export const supabase = createBrowserClient(supabaseUrl, supabaseKey);

