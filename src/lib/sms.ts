import "server-only";

/**
 * SMS sending (signup/PIN-reset codes, VIP alerts, payment confirmations).
 *
 * Provider order:
 *   1. Beem Africa: used first when BEEM_API_KEY + BEEM_SECRET_KEY are set.
 *      The PONDIFAZA sender ID is approved on Beem (Dec 2026).
 *   2. NextSMS (nextsms.co.tz) API v2: backup when Beem is missing or a send fails.
 *
 * Without any keys, messages are only logged to the server console (demo mode).
 */

const BEEM_KEY = process.env.BEEM_API_KEY;
const BEEM_SECRET = process.env.BEEM_SECRET_KEY;
const BEEM_SENDER = process.env.BEEM_SENDER_ID || "PONDIFAZA";

const NEXT_TOKEN = process.env.NEXTSMS_API_TOKEN;
const NEXT_SENDER = process.env.NEXTSMS_SENDER_ID || "NEXTSMS";

const hasBeem = Boolean(BEEM_KEY && BEEM_SECRET);
const hasNext = Boolean(NEXT_TOKEN);

export const smsConfigured = hasBeem || hasNext;
export const smsProvider: "beem" | "nextsms" | null = hasBeem ? "beem" : hasNext ? "nextsms" : null;

function basic(user: string, pass: string) {
  return `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
}

async function sendBeem(to: string[], message: string) {
  const res = await fetch("https://apisms.beem.africa/v1/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: basic(BEEM_KEY!, BEEM_SECRET!) },
    body: JSON.stringify({
      source_addr: BEEM_SENDER,
      encoding: 0,
      schedule_time: "",
      message,
      recipients: to.map((dest_addr, i) => ({ recipient_id: i + 1, dest_addr })),
    }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`Beem failed: ${res.status} ${body}`);
  // Beem answers { successful: true, valid, invalid, ... }; a false here means nothing went out.
  try {
    const json = JSON.parse(body) as { successful?: boolean; message?: string };
    if (json.successful === false) throw new Error(`Beem rejected: ${json.message ?? body}`);
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Beem rejected")) throw e;
  }
}

async function sendNext(to: string, text: string) {
  const res = await fetch("https://messaging-service.co.tz/api/sms/v2/text/single", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${NEXT_TOKEN}`,
    },
    body: JSON.stringify({ from: NEXT_SENDER, to, text, reference: `pf${Date.now()}` }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`NextSMS failed: ${res.status} ${body}`);
  // NextSMS can answer 200 with a rejected message inside, so check the status group.
  try {
    const json = JSON.parse(body) as { messages?: { status?: { groupName?: string; description?: string } }[] };
    const st = json.messages?.[0]?.status;
    if (st?.groupName && st.groupName.toUpperCase() === "REJECTED") {
      throw new Error(`NextSMS rejected: ${st.description ?? body}`);
    }
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("NextSMS rejected")) throw e;
  }
}

const toLocal = (phoneE164: string) => phoneE164.replace(/^\+/, ""); // both providers want 2557XXXXXXXX

/** One SMS to one number. Tries Beem, then NextSMS. Throws if every provider fails. */
export async function sendSms(phoneE164: string, message: string): Promise<void> {
  const to = toLocal(phoneE164);
  if (!smsConfigured) {
    console.info(`[sms:demo] to ${phoneE164}: ${message}`);
    return;
  }
  if (hasBeem) {
    try {
      return await sendBeem([to], message);
    } catch (e) {
      if (!hasNext) throw e;
      console.error("Beem failed, trying NextSMS", e);
    }
  }
  return sendNext(to, message);
}

/**
 * The same SMS to many numbers (VIP alerts). Beem takes a batch per request;
 * NextSMS (backup) is sent one by one. Returns how many numbers were sent to.
 */
export async function sendBulkSms(phonesE164: string[], message: string): Promise<{ sent: number; failed: number }> {
  const phones = [...new Set(phonesE164)].map(toLocal);
  if (!phones.length) return { sent: 0, failed: 0 };
  if (!smsConfigured) {
    console.info(`[sms:demo] to ${phones.length} numbers: ${message}`);
    return { sent: phones.length, failed: 0 };
  }
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < phones.length; i += 100) {
    const batch = phones.slice(i, i + 100);
    if (hasBeem) {
      try {
        await sendBeem(batch, message);
        sent += batch.length;
        continue;
      } catch (e) {
        console.error("Beem bulk failed", e);
        if (!hasNext) { failed += batch.length; continue; }
      }
    }
    const results = await Promise.allSettled(batch.map((to) => sendNext(to, message)));
    for (const r of results) {
      if (r.status === "fulfilled") sent++;
      else failed++;
    }
  }
  return { sent, failed };
}
