import { today } from "@/domain/dates";
import { t } from "@/domain/i18n";
import { config } from "@/shared/config";
import { telegram } from "../telegram";
import type { Action, MessageLanguage, PayloadOf, ResponseOf } from "./contract";

export class ApiError extends Error {}

interface CallOptions {
  /** Let the request finish even if the page is being hidden/closed */
  keepalive?: boolean;
}

/** Call a backend action. Every request carries the Telegram init data and today's local date. */
export async function call<A extends Action>(
  action: A,
  ...[payload, opts]: {} extends PayloadOf<A>
    ? [payload?: PayloadOf<A>, opts?: CallOptions]
    : [payload: PayloadOf<A>, opts?: CallOptions]
): Promise<ResponseOf<A>> {
  if (config.demo) {
    const { demoCall } = await import("./demo/server");
    return demoCall(action, payload, today());
  }
  const res = await fetch(config.apiUrl, {
    method: "POST",
    keepalive: !!opts?.keepalive,
    headers: { "content-type": "application/json", "x-init-data": telegram.initData },
    body: JSON.stringify({ action, day: today(), ...payload }),
  });
  let data: (ResponseOf<A> & { error?: string }) | null = null;
  try {
    data = await res.json();
  } catch {
    // handled below
  }
  if (!data) throw new ApiError(t("services.api.noResponse"));
  if (!res.ok || data.error) throw new ApiError(data.error || t("services.api.serverError"));
  return data;
}

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : t("services.api.unknown");

/** Tell the server which language the bot should write Telegram messages in */
export async function setMessageLanguage(to: MessageLanguage): Promise<void> {
  if (config.demo) return;
  const res = await fetch(config.langUrl, {
    method: "POST",
    headers: { "content-type": "application/json", "x-init-data": telegram.initData },
    body: JSON.stringify({ to }),
  });
  if (!res.ok) throw new ApiError(t("services.api.serverError"));
}
