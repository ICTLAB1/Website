import { NeedPicker, type PickerResult } from "@/components/marketing/need-picker";
import { AUTOCAD_PICKER, M365_PICKER } from "@/lib/pickers";
import { NO_PRICE_TEXT, resolvePriceTokens } from "@/lib/price-tokens";

/**
 * The two pickers, with their prices read from the catalogue at render time.
 * A plan without a price says "Price on request" — never a number from here.
 */

type Entry = { slug: string; name: string; blurb: string };

async function build(entries: Entry[]): Promise<Record<string, PickerResult>> {
  const prices = await resolvePriceTokens(entries.map((entry) => `{{annual:${entry.slug}}}`));
  return Object.fromEntries(
    entries.map((entry, index) => {
      const price = prices[index]!;
      return [
        entry.slug,
        { name: entry.name, blurb: entry.blurb, priceText: price === NO_PRICE_TEXT ? "Price on request" : `From ${price}` },
      ];
    }),
  );
}

export async function M365PlanPicker() {
  const results = await build([
    {
      slug: "microsoft-365-business-basic",
      name: "Microsoft 365 Business Basic",
      blurb: "Email, Teams and online Office for teams that work in the browser and on mobile.",
    },
    {
      slug: "microsoft-365-business-standard",
      name: "Microsoft 365 Business Standard",
      blurb: "Everything in Basic plus the installed Word, Excel, PowerPoint and Outlook apps.",
    },
    {
      slug: "microsoft-365-business-premium",
      name: "Microsoft 365 Business Premium",
      blurb: "Standard plus device management and advanced security, for teams that handle client or sensitive data.",
    },
    {
      slug: "microsoft-365-e3",
      name: "Microsoft 365 E3",
      blurb: "For organisations with more than 300 users, which is beyond the Business plans. We price it for your headcount.",
    },
  ]);
  return (
    <NeedPicker
      heading="Which Microsoft 365 plan do I need?"
      intro="Four quick questions. We suggest one plan and you can ask for a quote straight away."
      config={M365_PICKER}
      results={results}
    />
  );
}

export async function AutoCadPicker({ contained = true }: { contained?: boolean } = {}) {
  const results = await build([
    {
      slug: "autocad",
      name: "AutoCAD",
      blurb: "Full AutoCAD: 3D, industry toolsets, the web and mobile apps and customisation.",
    },
    {
      slug: "autocad-lt",
      name: "AutoCAD LT",
      blurb: "2D drafting and documentation at a lower price, without 3D or the specialised toolsets.",
    },
  ]);
  return (
    <NeedPicker
      heading="AutoCAD or AutoCAD LT?"
      intro="Three quick questions to tell you which one fits."
      contained={contained}
      config={AUTOCAD_PICKER}
      results={results}
    />
  );
}
