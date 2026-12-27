import type { Metadata } from "next";
import Link from "next/link";

import { AuthLayout } from "@/components/auth/auth-layout";
import { ForgotPasswordForm } from "@/components/auth/password-reset-forms";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const indiaMetadata: Metadata = buildMetadata({
  title: "Reset your password",
  description: "Request a password reset link for your account.",
  path: "/forgot-password",
  noIndex: true,
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Reset your password"
      description="Enter the email address on your account and we will send a link to set a new password. The link is valid for 30 minutes."
      aside={
        <>
          <h2 className="text-[1.15rem]">Not receiving the email?</h2>
          <ul className="mt-4 space-y-3 text-[16px] leading-relaxed text-ink-600">
            <li>Check the spam or quarantine folder — reset emails are often filtered.</li>
            <li>Confirm you are using the address the account was created with.</li>
            <li>Only the most recent link works; earlier ones are invalidated.</li>
          </ul>
          <p className="mt-6 border-t border-line pt-5 text-[15px] text-ink-500">
            Still stuck?{" "}
            <Link href="/contact" className="text-accent-700 hover:underline">
              Contact support
            </Link>
            .
          </p>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
