import "server-only";

import { createClient } from "@supabase/supabase-js";

export const DOCUMENT_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "wedding-documents";

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secretKey) {
    throw new Error("Supabase אינו מוגדר. יש להוסיף NEXT_PUBLIC_SUPABASE_URL ו-SUPABASE_SECRET_KEY.");
  }
  return createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
