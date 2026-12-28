import Link from "next/link";

import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/auth/login-form";

/*
 * The UAE site's own sign-in and sign-up framing. The Indian site's pages talk about GST, orders and renewals,
 * none of which the UAE panel has: this one is for following enquiries and quotations, support and the profile.
 */

const REASONS = [
  "Follow every enquiry and quotation in one place, with its reference.",
  "Read a quotation, ask a question about it or ask for changes.",
  "Raise a support request and keep every reply together.",
  "Keep your name, company and phone number on file for the next enquiry.",
];

export function UaeBenefits({ heading = "Your TechZoid UAE account" }: { heading?: string }) {
  return (
    <>
      <h2 className="text-[1.3rem] font-bold text-white">{heading}</h2>
      <ul className="mt-6 space-y-4 text-[16.5px] leading-relaxed text-white/90">
        {REASONS.map((item) => (
          <li key={item} className="flex gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-career-orange"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" className="text-white">
                <path d="M4.7 8.6 2.2 6.1l.9-.9 1.6 1.6 4-4 .9.9z" />
              </svg>
            </span>
            {item}
          </li>
        ))}
      </ul>
      <p className="mt-6 border-t border-white/20 pt-5 text-[16px] text-white/80">
        You can ask for a quotation without an account.{" "}
        <Link href="/enquiry" className="font-semibold text-white underline underline-offset-2">
          Go straight to an enquiry
        </Link>
        .
      </p>
    </>
  );
}

export function UaeLogin({ next, registered }: { next?: string; registered?: boolean }) {
  return (
    <AuthLayout
      title="Sign in"
      description="Follow your enquiries and quotations, and reach our team about them."
      aside={<UaeBenefits />}
    >
      {registered ? (
        <div
          role="status"
          className="mb-6 rounded-(--radius-md) border border-success-600/30 bg-success-50 px-4 py-3 text-[16px] text-success-700"
        >
          If that email address was available, your account is ready. Sign in below.
        </div>
      ) : null}
      <LoginForm next={next} />
      <p className="mt-8 border-t border-line pt-5 text-[16px] text-ink-700">
        New to TechZoid?{" "}
        <Link href="/register" className="font-semibold text-accent-700 underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
