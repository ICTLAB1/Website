import { WORKING_HOURS_LABEL } from "@/lib/reply-time";
import { telHref } from "@/lib/product-context";

/**
 * What a visitor is told once their enquiry is in: who will ring, how soon, and
 * what to do if that is too slow. The call link is an ordinary `tel:` anchor, so
 * it is counted like every other one.
 */
export function QuoteThanks({ phone }: { phone?: string | null }) {
  const tel = telHref(phone);
  return (
    <p className="mt-4 text-body leading-relaxed text-graphite-900">
      Thanks! Our licensing team will call you within working hours ({WORKING_HOURS_LABEL}), normally within one working day.
      {phone && tel ? (
        <>
          {" "}Need it faster? Call{" "}
          <a href={tel} className="font-medium whitespace-nowrap text-accent-700 underline underline-offset-2">
            {phone}
          </a>
          .
        </>
      ) : null}
    </p>
  );
}
