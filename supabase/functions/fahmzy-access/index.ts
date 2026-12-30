// Logs login and chapter opens. IP, user agent, device, and city-level geo come from the request, never from the client body.
// Chapter reading stays public. A valid user JWT is optional and only fills user_id.
import { createClient } from "npm:@supabase/supabase-js@2";

const RATE_LIMIT = 60;
const RATE_WINDOW_MS = 10 * 60_000;
const THROTTLE_MS = 10 * 60_000;
const HINTS = "Sec-CH-UA, Sec-CH-UA-Mobile, Sec-CH-UA-Platform, Sec-CH-UA-Platform-Version, Sec-CH-UA-Model, Sec-CH-UA-Full-Version-List";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, sec-ch-ua, sec-ch-ua-mobile, sec-ch-ua-platform, sec-ch-ua-platform-version, sec-ch-ua-model, sec-ch-ua-full-version-list",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Accept-CH": HINTS,
  "Critical-CH": "Sec-CH-UA-Model, Sec-CH-UA-Platform-Version",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function clientIp(req: Request): string | null {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf && cf.trim()) return cf.trim().slice(0, 64);
  const real = req.headers.get("x-real-ip");
  if (real && real.trim()) return real.trim().slice(0, 64);
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return null;
}

function clip(value: unknown, max: number): string | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  return text.slice(0, max);
}

function unquote(value: string | null): string {
  return String(value || "").trim().replace(/^"+|"+$/g, "").trim();
}

function brandFromModel(model: string, ua: string): string | null {
  const text = (model + " " + ua).toLowerCase();
  if (/iphone|ipad|ipod/.test(text)) return "Apple";
  if (/\bsm-|samsung/.test(text)) return "Samsung";
  if (/pixel/.test(text)) return "Google";
  if (/redmi|poco|xiaomi|\bmi\b/.test(text)) return "Xiaomi";
  if (/oppo|cph\d/.test(text)) return "OPPO";
  if (/vivo/.test(text)) return "vivo";
  if (/realme|rmx\d/.test(text)) return "realme";
  if (/infinix/.test(text)) return "Infinix";
  if (/tecno/.test(text)) return "TECNO";
  if (/huawei|honor/.test(text)) return "Huawei";
  if (/oneplus|kb20|le21/.test(text)) return "OnePlus";
  if (/nokia/.test(text)) return "Nokia";
  if (/motorola|moto\s/.test(text)) return "Motorola";
  return null;
}

function browserFromHints(req: Request, ua: string): string | null {
  const list = req.headers.get("sec-ch-ua-full-version-list") || req.headers.get("sec-ch-ua") || "";
  const brands = [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]).filter((name) => !/not.?a.?brand/i.test(name));
  const preferred = brands.find((name) => /brave|edge|opera|samsung|chrome|chromium|firefox/i.test(name));
  if (preferred) {
    if (/brave/i.test(preferred)) return "Brave";
    if (/edge/i.test(preferred)) return "Edge";
    if (/samsung/i.test(preferred)) return "Samsung Internet";
    if (/chrome/i.test(preferred)) return "Chrome";
    return preferred.slice(0, 40);
  }
  if (/EdgA?\//.test(ua)) return "Edge";
  if (/SamsungBrowser\//.test(ua)) return "Samsung Internet";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return null;
}

function parseDevice(req: Request) {
  const ua = clip(req.headers.get("user-agent"), 400) || "";
  let os: string | null = null;
  let osVersion: string | null = null;
  let model: string | null = null;

  const android = ua.match(/Android\s+([\d.]+)/i);
  if (android) {
    os = "Android";
    osVersion = android[1];
    const found = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build\/|[;)])/i);
    if (found) model = found[1].replace(/\bwv\b/i, "").trim();
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    os = "iOS";
    const ios = ua.match(/OS\s+([\d_]+)/i);
    if (ios) osVersion = ios[1].replace(/_/g, ".");
    model = /iPad/i.test(ua) ? "iPad" : "iPhone";
  } else if (/Windows NT\s+([\d.]+)/i.test(ua)) {
    os = "Windows";
    osVersion = ua.match(/Windows NT\s+([\d.]+)/i)?.[1] || null;
  } else if (/Mac OS X\s+([\d_]+)/i.test(ua)) {
    os = "macOS";
    osVersion = (ua.match(/Mac OS X\s+([\d_]+)/i)?.[1] || "").replace(/_/g, ".") || null;
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
  }

  const hintModel = unquote(req.headers.get("sec-ch-ua-model"));
  const hintPlatform = unquote(req.headers.get("sec-ch-ua-platform"));
  const hintPlatformVersion = unquote(req.headers.get("sec-ch-ua-platform-version"));
  if (hintModel) model = hintModel;
  if (hintPlatform) os = hintPlatform;
  if (hintPlatformVersion) osVersion = hintPlatformVersion;

  return {
    user_agent: ua || null,
    device_brand: clip(brandFromModel(model || "", ua), 40),
    device_model: clip(model, 80),
    os: clip(os, 40),
    os_version: clip(osVersion, 40),
    browser: clip(browserFromHints(req, ua), 40),
  };
}

async function lookupGeo(ip: string | null) {
  const empty = {
    countryCode: null as string | null,
    country: null as string | null,
    region: null as string | null,
    city: null as string | null,
  };
  if (!ip || ip === "127.0.0.1" || ip === "::1") return empty;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2000);
  try {
    const res = await fetch("https://ipwho.is/" + encodeURIComponent(ip), { signal: ctrl.signal });
    if (!res.ok) return empty;
    const data = await res.json();
    if (!data || data.success === false) return empty;
    return {
      countryCode: clip(data.country_code, 8),
      country: clip(data.country, 80),
      region: clip(data.region, 80),
      city: clip(data.city, 80),
    };
  } catch {
    return empty;
  } finally {
    clearTimeout(timer);
  }
}

async function optionalUserId(req: Request, url: string, anon: string): Promise<string | null> {
  const header = req.headers.get("Authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token || token.split(".").length !== 3) return null;
  const client = createClient(url, anon, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user?.id) return null;
  return data.user.id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !anon || !service) return json({ ok: false, error: "server" }, 500);

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const event = String(body.event || "");
  if (event !== "login" && event !== "chapter_open") {
    return json({ ok: false, error: "event" }, 400);
  }

  const admin = createClient(supabaseUrl, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const userId = await optionalUserId(req, supabaseUrl, anon);
  if (event === "login" && !userId) return json({ ok: false, error: "auth" }, 401);

  const ip = clientIp(req);
  const device = parseDevice(req);
  const geo = await lookupGeo(ip);
  const rateKey = userId ? "u:" + userId : "ip:" + (ip || "unknown");
  const mangaId = event === "chapter_open" ? clip(body.manga_id, 180) : null;
  const chapterId = event === "chapter_open" ? clip(body.chapter_id, 180) : null;

  const row = {
    user_id: userId,
    manga_id: mangaId,
    chapter_id: chapterId,
    ip,
    user_agent: device.user_agent,
    device_brand: device.device_brand,
    device_model: device.device_model,
    os: device.os,
    os_version: device.os_version,
    browser: device.browser,
    approx_country_code: geo.countryCode,
    approx_country: geo.country,
    approx_region: geo.region,
    approx_city: geo.city,
    rate_key: rateKey,
  };

  let throttled = false;
  let retryAfter = 0;
  const prefetch = body.prefetch === true;
  if (event === "chapter_open" && !prefetch) {
    const since = new Date(Date.now() - RATE_WINDOW_MS).toISOString();
    const { data: recent } = await admin
      .from("fahmzy_access_logs")
      .select("manga_id, chapter_id")
      .eq("rate_key", rateKey)
      .eq("event", "chapter_open")
      .gte("created_at", since)
      .limit(400);
    const seen = new Set((recent || []).map((item) => String(item.manga_id || "") + "|" + String(item.chapter_id || "")));
    const reopen = seen.has(String(mangaId || "") + "|" + String(chapterId || ""));
    if (!reopen && seen.size >= RATE_LIMIT) {
      throttled = true;
      const untilMs = Date.now() + THROTTLE_MS;
      retryAfter = Math.ceil(THROTTLE_MS / 1000);
      await admin.from("fahmzy_access_throttle").upsert({
        rate_key: rateKey,
        until_at: new Date(untilMs).toISOString(),
        reason: "rate",
        updated_at: new Date().toISOString(),
      });
      await admin.from("fahmzy_access_logs").insert({
        ...row,
        event: "suspicious",
        suspicious: true,
      });
    }
  }

  if (prefetch) return json({ ok: true, throttled: false, retry_after: 0 });

  const { error } = await admin.from("fahmzy_access_logs").insert({
    ...row,
    event,
    suspicious: throttled,
  });
  if (error) return json({ ok: false, error: "log" }, 500);

  return json({ ok: true, throttled, retry_after: retryAfter });
});
