import "server-only";

/**
 * SMS sending. Beem Africa is a Tanzanian SMS provider with local sender IDs
 * and TZS billing, which is why it is the default here.
 *
 * Endpoint and body follow Beem's SMS API (POST /v1/send, Basic auth with
 * API key + secret). Check them against your Beem dashboard docs when you
 * create the account, and register the sender name (e.g. PONDIFAZA) there.
 *
 * Without keys, messages are only logged to the server console (demo mode).
 */

const KEY = process.env.BEEM_API_KEY;
const SECRET = process.env.BEEM_SECRET_KEY;
const SENDER = process.env.BEEM_SENDER_ID || "INFO";

export const smsConfigured = Boolean(KEY && SECRET);

export async function sendSms(phoneE164: string, message: string): Promise<void> {
  if (!smsConfigured) {
    console.info(`[sms:demo] to ${phoneE164}: ${message}`);
    return;
  }
  const res = await fetch("https://apisms.beem.africa/v1/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${KEY}:${SECRET}`).toString("base64")}`,
    },
    body: JSON.stringify({
      source_addr: SENDER,
      encoding: 0,
      schedule_time: "",
      message,
      recipients: [{ recipient_id: 1, dest_addr: phoneE164.replace("+", "") }],
    }),
  });
  if (!res.ok) throw new Error(`SMS failed: ${res.status} ${await res.text()}`);
}
