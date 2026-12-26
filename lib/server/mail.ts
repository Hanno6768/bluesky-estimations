import { randomUUID } from "node:crypto";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { after } from "next/server";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import { appOrigin, localDataDir, localMode } from "./config";

type Kind = "verify" | "reset" | "delete";
type Recipient = { email: string; locale?: unknown };

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendMail(type: Kind, recipient: Recipient, url: string) {
  if (new URL(url).origin !== appOrigin()) throw new Error("Invalid mail link origin.");
  const locale = recipient.locale === "ar" ? "ar" : "en";
  const { brand, mail } = locale === "ar" ? ar : en;
  const copy = mail[type];
  const subject = `${copy.subject} | ${brand.name}`;
  const text = [brand.name, copy.body, url, mail.ignore].join("\n\n");
  const html = `<div lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}" style="max-width:520px;margin:auto;font:16px/1.7 Arial,sans-serif;color:#10294b">
    <strong>${escapeHtml(brand.name)}</strong><h2>${escapeHtml(copy.subject)}</h2>
    <p>${escapeHtml(copy.body)}</p>
    <a style="display:inline-block;padding:12px 20px;background:#1059ae;color:white;border-radius:8px;text-decoration:none" href="${escapeHtml(url)}">${escapeHtml(copy.action)}</a>
    <p style="font-size:14px;color:#56667a">${escapeHtml(mail.ignore)}</p>
  </div>`;
  const message = { to: recipient.email, subject, text, html };
  if (localMode()) {
    const directory = join(localDataDir(), "mail");
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const path = join(directory, `${Date.now()}-${randomUUID()}`);
    await writeFile(path + ".tmp", JSON.stringify({ ...message, type, locale, url }, null, 2), {
      mode: 0o600,
      flag: "wx",
    });
    await rename(path + ".tmp", path + ".json");
    return;
  }
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) throw new Error("Configure RESEND_API_KEY and EMAIL_FROM.");
  // Complete the HTTP response independently of delivery time. Next keeps
  // the callback alive on serverless infrastructure. Never log the link.
  after(async () => {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ from, ...message }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) console.error("Resend rejected authentication email", response.status);
    } catch {
      console.error("Authentication email delivery failed");
    }
  });
}
