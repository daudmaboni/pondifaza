import "server-only";

/**
 * SMS sending (signup/login codes and VIP notices).
 *
 * Provider order:
 *   1. NextSMS (nextsms.co.tz): used when NEXTSMS_USERNAME + NEXTSMS_PASSWORD are set.
 *      POST https://messaging-service.co.tz/api/sms/v1/text/single
 *      Basic auth = base64("username:password") of the NextSMS login.
 *   2. Beem Africa: kept as a fallback when only BEEM_* keys are set.
 *
 * Without any keys, messages are only logged to the server console (demo mode).
 */

const NEXT_USER = process.env.NEXTSMS_USERNAME;
const NEXT_PASS = process.env.NEXTSMS_PASSWORD;
const NEXT_SENDER = process.env.NEXTSMS_SENDER_ID || "NEXTSMS";

const BEEM_KEY = process.env.BEEM_API_KEY;
const BEEM_SECRET = process.env.BEEM_SECRET_KEY;
const BEEM_SENDER = process.env.BEEM_SENDER_ID || "INFO";

const useNext = Boolean(NEXT_USER && NEXT_PASS);
const useBeem = !useNext && Boolean(BEEM_KEY && BEEM_SECRET);

export const smsConfigured = useNext || useBeem;
export const smsProvider: "nextsms" | "beem" | null = useNext ? "nextsms" : useBeem ? "beem" : null;

function basic(user: string, pass: string) {
  return `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
}

async function sendNext(to: string, text: string) {
  const res = await fetch("https://messaging-service.co.tz/api/sms/v1/text/single", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: basic(NEXT_USER!, NEXT_PASS!),
    },
    body: JSON.stringify({
      from: NEXT_SENDER,
      to,
      text,
      reference: `pf${Date.now()}`,
    }),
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

async function sendBeem(to: string, message: string) {
  const res = await fetch("https://apisms.beem.africa/v1/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: basic(BEEM_KEY!, BEEM_SECRET!) },
    body: JSON.stringify({
      source_addr: BEEM_SENDER,
      encoding: 0,
      schedule_time: "",
      message,
      recipients: [{ recipient_id: 1, dest_addr: to }],
    }),
  });
  if (!res.ok) throw new Error(`Beem failed: ${res.status} ${await res.text()}`);
}

export async function sendSms(phoneE164: string, message: string): Promise<void> {
  const to = phoneE164.replace(/^\+/, ""); // both providers want 2557XXXXXXXX
  if (useNext) return sendNext(to, message);
  if (useBeem) return sendBeem(to, message);
  console.info(`[sms:demo] to ${phoneE164}: ${message}`);
}
