"use server";

import { redirect } from "next/navigation";

import type { ActionState } from "@/app/account/actions";
import { deleteOwnAccount, REFUSALS } from "@/lib/account-deletion";
import { recordAudit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/guards";
import { hit } from "@/lib/auth/rate-limit";
import { clientIp } from "@/lib/auth/request";
import { destroySession } from "@/lib/auth/session";

/**
 * "Delete your account", from the profile page.
 *
 * The user id comes from the session, never the form. The password is asked for again because a stolen
 * session cookie must not be enough to erase somebody's account, and the confirmation word is there
 * because this cannot be undone.
 */
export async function deleteAccount(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/account/profile");

  const limit = hit(`delete-account:${user.id}`, 5, 900);
  if (!limit.allowed) return { status: "error", message: "Too many attempts. Please wait a few minutes." };

  const result = await deleteOwnAccount({
    userId: user.id,
    password: String(formData.get("password") ?? ""),
    confirmation: String(formData.get("confirmation") ?? ""),
  });
  if (!result.ok) return { status: "error", message: REFUSALS[result.reason] };

  await recordAudit({
    actorId: user.id,
    action: "account.deleted_by_owner",
    entityType: "User",
    entityId: user.id,
    ip: await clientIp(),
  });

  await destroySession();
  redirect("/");
}
