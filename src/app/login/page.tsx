import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginExperience } from "@/components/auth/login-experience";
import { getSessionUser } from "@/lib/auth/session";
import { buildMetadata } from "@/lib/seo";
import { safeRedirectPath } from "@/lib/utils";
import { regionalMetadata } from "@/lib/regional-metadata";
import { UaeLogin } from "@/components/auth/uae-auth";
import { isUae } from "@/lib/region-server";

const indiaMetadata: Metadata = buildMetadata({
  title: "Sign in",
  description:
    "Sign in to track enquiries, quotations, orders, licences and renewals.",
  path: "/login",
  noIndex: true,
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

type PageProps = {
  searchParams: Promise<{ next?: string | string[]; registered?: string }>;
};

export default async function LoginPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (user) redirect(user.role === "CUSTOMER" ? "/account" : "/admin");

  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  // Only same-site relative paths survive, so `?next=` cannot become an open
  // redirect to an attacker's domain.
  const next = safeRedirectPath(rawNext, "");

  if (await isUae()) return <UaeLogin next={next || undefined} registered={Boolean(params.registered)} />;

  return (
    <LoginExperience
      next={next || undefined}
      registered={Boolean(params.registered)}
    />
  );
}
