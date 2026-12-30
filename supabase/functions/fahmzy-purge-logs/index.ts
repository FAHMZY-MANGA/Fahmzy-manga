// Fallback retention job if pg_cron is not enabled. Call on a schedule with the service role.
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const url = Deno.env.get("SUPABASE_URL") || "";
  const auth = req.headers.get("Authorization") || "";
  if (!service || auth !== "Bearer " + service) {
    return new Response(JSON.stringify({ ok: false }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("fahmzy_purge_access_logs");
  if (error) return new Response(JSON.stringify({ ok: false }), { status: 500, headers: { "Content-Type": "application/json" } });
  return new Response(JSON.stringify({ ok: true, removed: data }), { headers: { "Content-Type": "application/json" } });
});
