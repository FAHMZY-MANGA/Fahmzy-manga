// Admin-only reader for access logs. Users cannot query fahmzy_access_logs directly.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-fahmzy-admin-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !anon || !service) return json({ ok: false, error: "server" }, 500);

  const admin = createClient(supabaseUrl, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let allowed = false;
  const header = req.headers.get("Authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (token && token.split(".").length === 3) {
    const userClient = createClient(supabaseUrl, anon, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await userClient.auth.getUser(token);
    const email = String(data?.user?.email || "").trim().toLowerCase();
    if (email) {
      const { data: row } = await admin.from("fahmzy_admin_emails").select("email").eq("email", email).maybeSingle();
      if (row?.email) allowed = true;
    }
  }

  const adminToken = (req.headers.get("x-fahmzy-admin-token") || "").trim();
  if (!allowed && adminToken) {
    const { data: ok } = await admin.rpc("fahmzy_admin_ok", { p_token: adminToken });
    if (ok === true) allowed = true;
  }
  if (!allowed) return json({ ok: false, error: "forbidden" }, 403);

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const filter = String(body.filter || "").trim().slice(0, 80);

  let query = admin
    .from("fahmzy_access_logs")
    .select("id,user_id,event,manga_id,chapter_id,ip,user_agent,device_brand,device_model,os,os_version,browser,approx_country_code,approx_country,approx_region,approx_city,suspicious,created_at")
    .order("created_at", { ascending: false })
    .limit(80);
  if (filter) {
    const safe = filter.replace(/[%_,]/g, "");
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safe);
    query = uuid
      ? query.eq("user_id", safe)
      : query.or("ip.eq." + safe + ",manga_id.ilike.%" + safe + "%");
  }
  const { data, error } = await query;
  if (error) return json({ ok: false, error: "query" }, 500);
  return json({ ok: true, logs: data || [] });
});
