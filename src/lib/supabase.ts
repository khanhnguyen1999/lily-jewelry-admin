import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export const BUCKET = process.env.NEXT_PUBLIC_SUPABASE_BUCKET ?? "product-images";

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});
