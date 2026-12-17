import { supabaseEnv } from "../../lib/supabase-env";

/**
 * Called once a day by Vercel Cron (vercel.json). Supabase pauses free projects after a week
 * without activity, which would break RSVPs and sign-in, so this makes one tiny read.
 * Vercel sends CRON_SECRET with the call; anyone else gets a 401.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const env = supabaseEnv();
  if (!env) return new Response("Supabase isn't configured", { status: 500 });

  const response = await fetch(`${env.url}/rest/v1/site_content?select=id&limit=1`, {
    headers: { apikey: env.key },
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("Keep-alive read failed:", response.status, await response.text());
    return new Response("Supabase read failed", { status: 502 });
  }
  return new Response("ok");
}
