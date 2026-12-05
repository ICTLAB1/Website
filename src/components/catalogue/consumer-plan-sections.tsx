/**
 * Plan-page sections for Microsoft 365 Family: key benefits, apps included, device requirements
 * and a summary of benefits, in the order a buyer reads a consumer plan page.
 *
 * The wording is TechZoid's own. The facts (six people, 2 TB shared, five devices at once,
 * the device requirements, AI features for the subscription owner only) are Microsoft's
 * published plan terms and are shown with a pointer to Microsoft's current page. App tiles are
 * lettered marks, not Microsoft's logos: official artwork goes here only from the partner
 * asset pack.
 */
const BENEFITS = [
  { mark: "6", title: "Up to 6 people", text: "One subscription, six people, each with their own sign-in." },
  { mark: "5", title: "5 devices at once", text: "Each person can be signed in on five devices at the same time." },
  { mark: "2T", title: "2 TB shared storage", text: "Cloud storage the household shares, on top of each person's free allowance." },
  { mark: "OS", title: "Windows, macOS, iOS, Android", text: "Install on the computers, phones and tablets the family already uses." },
];

const APPS: Array<[string, string, string]> = [
  ["Word", "W", "#2b579a"],
  ["Excel", "X", "#217346"],
  ["PowerPoint", "P", "#c43e1c"],
  ["Outlook", "O", "#0f6cbd"],
  ["OneNote", "N", "#7719aa"],
  ["OneDrive", "☁", "#0f78d4"],
  ["Defender", "D", "#1b6ec2"],
  ["Teams", "T", "#5b5fc7"],
  ["Copilot", "C", "#8a4fe0"],
];

const REQUIREMENTS = [
  { os: "Windows PC", lines: ["Windows 11 or Windows 10", "1.6 GHz or faster processor, 2 cores", "4 GB RAM (2 GB for 32-bit)", "4 GB free disk space", "1280 × 768 display"] },
  { os: "Mac", lines: ["The three most recent versions of macOS", "Intel or Apple Silicon", "4 GB RAM", "10 GB free disk space", "1280 × 800 display"] },
  { os: "Android", lines: ["The last four major Android versions", "ARM or Intel x86 processor", "1 GB memory"] },
  { os: "iPhone and iPad", lines: ["The two most recent versions of iOS"] },
];

const SUMMARY = [
  ["Office apps with Copilot", "Word, Excel, PowerPoint, Outlook and OneNote with Copilot built in, for writing, number-crunching and presentations."],
  ["More AI usage for the owner", "The person who owns the subscription gets higher AI usage limits than the free tier. AI features are not shared with other members."],
  ["Shared cloud storage", "2 TB of OneDrive for the household, so photos, files and backups live in one place and are reachable from any device."],
  ["Protection for the family", "Microsoft Defender helps watch phones and computers for viruses, harmful apps and ransomware."],
  ["Private space for each person", "Everyone keeps their own files, email and settings under their own Microsoft account, with a Personal Vault for important documents."],
  ["Create images with AI", "Describe a picture in words and Copilot draws it, within the owner's usage limits."],
  ["Ad-free email and calendar", "Outlook for each person's mail and calendar, with built-in security tools."],
  ["Video calls with Teams", "Group calls for the whole family, with chat and meeting recordings."],
  ["Always up to date", "Apps update automatically while the subscription is active, so everyone has the current version."],
  ["Support from Microsoft", "Technical support for Microsoft 365 and Windows is available from Microsoft."],
];

export function ConsumerPlanSections({ name }: { name: string }) {
  return (
    <div className="mt-10 space-y-12">
      <section aria-labelledby="key-benefits">
        <h2 id="key-benefits" className="text-center text-[1.6rem] font-bold text-graphite-900">Key benefits</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((benefit) => (
            <div key={benefit.title} className="overflow-hidden rounded-(--radius-lg) border border-line bg-white shadow-sm">
              <div className="flex h-28 items-center justify-center bg-surface-muted text-4xl font-bold text-accent-700">{benefit.mark}</div>
              <div className="p-5">
                <h3 className="text-[1.1rem] font-semibold text-graphite-900">{benefit.title}</h3>
                <p className="mt-1.5 text-[16px] leading-relaxed text-ink-600">{benefit.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="apps-included" className="rounded-(--radius-lg) bg-surface-muted px-4 py-8">
        <h2 id="apps-included" className="text-center text-[1.6rem] font-bold text-graphite-900">Apps included</h2>
        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-5">
          {APPS.map(([label, mark, colour]) => (
            <li key={label} className="flex w-20 flex-col items-center gap-2 text-center text-[15px] text-graphite-900">
              <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-xl text-xl font-bold text-white" style={{ backgroundColor: colour }}>
                {mark}
              </span>
              {label}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="summary-benefits">
        <h2 id="summary-benefits" className="text-center text-[1.6rem] font-bold text-graphite-900">Summary of benefits</h2>
        <dl className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
          {SUMMARY.map(([title, text]) => (
            <div key={title}>
              <dt className="font-semibold text-graphite-900">{title}</dt>
              <dd className="mt-1 text-[16.5px] leading-relaxed text-ink-600">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-meta text-ink-500">
          AI features are available to the subscription owner only and are subject to usage limits; some need a recent app version.
        </p>
      </section>

      <section aria-labelledby="device-requirements">
        <h2 id="device-requirements" className="text-[1.6rem] font-bold text-graphite-900">What your devices need to run {name}</h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {REQUIREMENTS.map((entry) => (
            <div key={entry.os}>
              <h3 className="text-[1.1rem] font-semibold text-graphite-900">{entry.os}</h3>
              <ul className="mt-2 space-y-1.5 text-[16px] text-ink-600">
                {entry.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-4 text-meta text-ink-500">
          An internet connection is needed to install, activate and keep the apps up to date. Requirements change with each Microsoft release: check Microsoft&apos;s current system requirements before buying.
        </p>
      </section>
    </div>
  );
}
