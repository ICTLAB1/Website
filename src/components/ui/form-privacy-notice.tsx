import Link from "next/link";

/**
 * The short notice shown with every enquiry form, at the point the details are given.
 *
 * Under the Digital Personal Data Protection Act a person should be told, when they hand over personal
 * data, what it will be used for and how to exercise their rights, in plain words and without having to
 * hunt for it. The privacy policy has the full account; this is the part that belongs next to the button.
 *
 * It states only what the privacy policy already says: the details are used to answer the request, are
 * kept for the published periods, and can be corrected, erased or withdrawn through the grievance officer.
 * It also says where the cookie choice lives, because the form is often where a visitor first wonders.
 *
 * A server component with no state, so it can sit inside client forms without adding to their bundle.
 */
export function FormPrivacyNotice({
  purpose = "answer this request and prepare your quotation",
  className = "mt-3",
}: {
  /** Finishes "We use the details you enter only to …". */
  purpose?: string;
  className?: string;
}) {
  return (
    <p className={`${className} max-w-2xl text-label leading-relaxed text-ink-500`}>
      We use the details you enter only to {purpose}. We keep them for the periods in our{" "}
      <Link href="/privacy" className="text-accent-700 underline">
        privacy policy
      </Link>
      , where you can also see how to correct, erase or withdraw them. Analytics and advertising cookies follow
      the choice you made in the banner; you can change it any time in our{" "}
      <Link href="/cookie-policy" className="text-accent-700 underline">
        cookie policy
      </Link>
      .
    </p>
  );
}
