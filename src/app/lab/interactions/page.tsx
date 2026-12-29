import type { Metadata } from "next";

import { Interactions } from "./interactions";

export const metadata: Metadata = {
  title: "Interaction demos",
  robots: { index: false, follow: false },
};

/**
 * A private demo page: ten small interactions, each working on its own, so they can be tried before any is used on a
 * real page. Not in the sitemap, blocked in robots.txt and marked noindex; the UAE site redirects /lab to the Indian one.
 */
export default function InteractionsPage() {
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl">Interaction demos</h1>
      <p className="mt-2 max-w-2xl text-[16px] text-ink-600">
        Ten small interactions, each working on its own. Nothing here is used on a live page yet. With &ldquo;reduce motion&rdquo; turned on in your
        system settings the movement is switched off.
      </p>
      <Interactions />
    </div>
  );
}
