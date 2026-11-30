/**
 * Netlify scheduled function: runs the results engine every 15 minutes by
 * calling the protected cron route on this same site. Free on Netlify, so no
 * outside scheduler (cron-job.org) is needed.
 */
export default async function settle() {
  const base = process.env.URL; // set by Netlify: the site's main address
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    console.error("settle: URL or CRON_SECRET missing");
    return new Response("missing config", { status: 500 });
  }
  const res = await fetch(`${base}/api/cron/settle`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const body = await res.text();
  console.info(`settle: ${res.status} ${body.slice(0, 300)}`);
  return new Response(body, { status: res.status });
}

export const config = { schedule: "*/15 * * * *" };
