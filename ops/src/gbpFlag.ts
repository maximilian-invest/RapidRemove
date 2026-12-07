/* „Mit Google verbinden" – Schalter (ohne weitere Abhängigkeiten, damit customers.ts ihn ohne Zirkelimport nutzen kann).
 *   GBP_CONNECT = off (Standard) | test (nur Test-E-Mails, z. B. maximilian@hoelzl.investments) | on (alle Kunden)
 * Zusätzlich müssen GBP_CLIENT_ID, GBP_CLIENT_SECRET und GBP_TARGET_ACCOUNT gesetzt sein. */
import { isTestEmail } from "./testAccounts";

export function gbpConfigured(): boolean {
  return !!(process.env.GBP_CLIENT_ID && process.env.GBP_CLIENT_SECRET && /^accounts\/\d+$/.test(String(process.env.GBP_TARGET_ACCOUNT || "").trim()));
}

export function gbpEnabledFor(email: string): boolean {
  if (!gbpConfigured()) return false;
  const m = String(process.env.GBP_CONNECT || "off").trim().toLowerCase();
  if (m === "on") return true;
  if (m === "test") return isTestEmail(email);
  return false;
}

/** Profil-Leistungen, bei denen eine Inhaberschaft übertragen wird. */
export const GBP_SERVICES = ["remove", "reset", "express"];
