/* „Mit Google verbinden" – Hauptschalter im Admin (Einstellungen → „Mit Google verbinden"), gespeichert in partner_settings „gbp_connect".
 *   An  = Kunden verbinden im Dashboard ihr Google-Konto, RapidRemove übernimmt die Inhaberschaft automatisch; Mails (Auftragsbestätigung,
 *         „Rechte benötigt") und Chatbot erklären diesen Weg.
 *   Aus = wie bisher (Anfrage über Google → Kunde bestätigt in der Google-Mail). Test-Konten sehen den Button trotzdem (zum Testen).
 * Technisch nötig: GBP_CLIENT_ID, GBP_CLIENT_SECRET, GBP_TARGET_ACCOUNT (Railway). Ohne die bleibt alles aus, egal was der Schalter sagt.
 * Ohne Abhängigkeit zu customers.ts (kein Zirkelimport). */
import { pool } from "./db";
import { isTestEmail } from "./testAccounts";

export function gbpConfigured(): boolean {
  return !!(process.env.GBP_CLIENT_ID && process.env.GBP_CLIENT_SECRET && /^accounts\/\d+$/.test(String(process.env.GBP_TARGET_ACCOUNT || "").trim()));
}

let cache: { v: boolean; at: number } | null = null;
/** Schalter im Admin (unabhängig davon, ob alles eingerichtet ist). */
export async function gbpSwitch(): Promise<boolean> {
  if (cache && Date.now() - cache.at < 20_000) return cache.v;
  let v = false;
  if (pool) {
    const r = await pool.query(`SELECT value FROM partner_settings WHERE key='gbp_connect'`).catch(() => ({ rows: [] as { value: string }[] }));
    v = r.rows[0]?.value === "1";
  }
  cache = { v, at: Date.now() };
  return v;
}
export async function setGbpSwitch(on: boolean): Promise<void> {
  if (!pool) throw new Error("keine Datenbank");
  await pool.query(`INSERT INTO partner_settings (key, value) VALUES ('gbp_connect',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`, [on ? "1" : "0"]);
  cache = { v: on, at: Date.now() };
}

/** Für alle Kunden aktiv: eingerichtet UND Schalter an. Steuert Mails + Chatbot. */
export async function gbpOn(): Promise<boolean> {
  return gbpConfigured() && (await gbpSwitch());
}

/** Sieht dieser Kunde den Button im Dashboard? (Test-Konten immer, sobald eingerichtet.) */
export async function gbpEnabledFor(email: string): Promise<boolean> {
  if (!gbpConfigured()) return false;
  return isTestEmail(email) || (await gbpSwitch());
}

/** Profil-Leistungen, bei denen eine Inhaberschaft übertragen wird. */
export const GBP_SERVICES = ["remove", "reset", "express"];
export const gbpService = (s: unknown) => GBP_SERVICES.includes(String(s || "remove"));
