import type { Metadata } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";

// A page that does not exist: its own plain title, and never indexed.
export const metadata: Metadata = {
  title: { absolute: "Page not found | TechZoid" },
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-[15px] font-semibold uppercase tracking-[0.14em] text-accent-700">
        404
      </p>
      <h1 className="mt-3 text-3xl sm:text-4xl">This page could not be found</h1>
      <p className="mt-4 max-w-lg text-[16.5px] text-ink-600">
        The page you are looking for has moved or no longer exists. You can search the
        catalogue or browse by brand instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/products">Browse software</ButtonLink>
        <ButtonLink href="/" variant="outline">
          Back to home
        </ButtonLink>
        <ButtonLink href="/contact" variant="ghost">
          Contact us
        </ButtonLink>
      </div>
      <div className="mt-10 max-w-xl text-[16.5px] text-ink-600">
        <p className="font-medium text-graphite-900">Popular places</p>
        <ul className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1">
          {[
            { href: "/microsoft", label: "Microsoft licensing" },
            { href: "/adobe", label: "Adobe licensing" },
            { href: "/autodesk", label: "Autodesk licensing" },
            { href: "/microsoft-365", label: "Microsoft 365" },
            { href: "/get-a-quote/bulk", label: "Get a bulk quote" },
          ].map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-accent-700 underline underline-offset-2">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
