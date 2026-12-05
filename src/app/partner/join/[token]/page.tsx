import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminForm } from "@/components/admin/admin-form";
import { ButtonLink } from "@/components/ui/button";
import { claimResellerInvite } from "@/app/partner/actions";
import { getSessionUser } from "@/lib/auth/session";
import { inviteForToken } from "@/lib/reseller/onboarding";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Reseller invitation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await inviteForToken(token);
  const user = await getSessionUser();
  const here = `/partner/join/${token}`;

  if (!invite) {
    return <Box title="This invitation is not valid" body="It has expired or has already been used. Ask TechZoid to send you a new one, or apply directly." action={<ButtonLink href="/partner/apply">Apply directly</ButtonLink>} />;
  }
  if (user?.companyId && (await prisma.resellerAccount.findUnique({ where: { companyId: user.companyId }, select: { id: true } }))) redirect("/partner/onboarding");

  return (
    <Box
      title={invite.companyName ? `${invite.companyName}, you are invited to resell` : "You are invited to resell Microsoft"}
      body={invite.note || "TechZoid has invited you to resell Microsoft subscriptions. Complete a short application and we will review it."}
      action={
        !user ? (
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink href={`/register?next=${encodeURIComponent(here)}`}>Create an account</ButtonLink>
            <ButtonLink href={`/login?next=${encodeURIComponent(here)}`} variant="outline">Sign in</ButtonLink>
          </div>
        ) : !user.companyId ? (
          <ButtonLink href="/account/company">Add your company first</ButtonLink>
        ) : (
          <AdminForm action={claimResellerInvite} submitLabel="Accept and start the application" pendingLabel="Accepting…" hidden={{ token }} />
        )
      }
      footnote={`Sent to ${invite.email}. Sign in with that address.`}
    />
  );
}

function Box({ title, body, action, footnote }: { title: string; body: string; action: React.ReactNode; footnote?: string }) {
  return (
    <div className="container-page py-16">
      <div className="mx-auto max-w-xl rounded-(--radius-lg) border border-line bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-graphite-900">{title}</h1>
        <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">{body}</p>
        <div className="mt-6 flex justify-center">{action}</div>
        {footnote ? <p className="mt-4 text-[13.5px] text-ink-500">{footnote}</p> : null}
      </div>
    </div>
  );
}
