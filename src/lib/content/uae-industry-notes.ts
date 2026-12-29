/**
 * What a UAE team in each sector should settle before asking for a software quotation.
 *
 * Shown on the UAE site only, under "How this sector buys". It is written for the UAE site and makes no claim
 * about a regulator, a customer or a result: it describes how software is chosen and licensed, and what
 * TechZoid does with a request (a written quotation in dirhams, excluding 5% UAE VAT).
 */
export type UaeIndustryNotes = {
  heading: string;
  lead: string;
  points: string[];
  close: string;
};

export const UAE_INDUSTRY_NOTES: Record<string, UaeIndustryNotes> = {
  aec: {
    heading: "Software for architecture, engineering and construction teams in the UAE",
    lead: "Design and construction teams work in drawing and model files that pass between many hands: the design practice, the structural and building-services consultants, the contractor and the client. The software decision is rarely one product. It is a mix of drafting, modelling and coordination tools, each bought for a different group of people.",
    points: [
      "Count who draws and who only reviews, because reviewers often need a lighter licence than a full seat.",
      "Decide whether the work is in 2D drawings, in BIM models or in both. That decides between AutoCAD, Revit or a collection that holds several tools.",
      "Check which file versions your consultants and clients exchange, so everyone opens the same project without conversion.",
      "Plan the term against your project pipeline and ask what term options the publisher offers for the products you need.",
    ],
    close: "Send us the products, the seats and the term. We return one written quotation in dirhams that covers every brand on the list, with prices excluding 5% UAE VAT.",
  },
  "media-creative": {
    heading: "Software for media and creative teams in the UAE",
    lead: "Agencies, studios and in-house creative teams buy software by role. A designer, a video editor and a motion artist each need different applications, and the cost of getting it wrong is either paying for tools nobody opens or making people wait for access to the one they need.",
    points: [
      "List each role and the applications it truly uses, then compare a single-app plan with an all-apps plan for the people who use several.",
      "Decide who administers licences. A named-user model lets you move a seat from a leaver to a new starter through the admin console.",
      "Ask about shared storage, fonts and stock content early, because they are often priced and licensed separately from the applications.",
      "Agree the renewal date for the whole team so seats added during the year do not leave you with several different terms.",
    ],
    close: "Tell us the roles and the number of people in each, and we quote the Adobe plans that fit, in dirhams and excluding 5% UAE VAT, in one written quotation.",
  },
  "it-technology": {
    heading: "Software for IT and technology companies in the UAE",
    lead: "An IT or technology company is usually both a buyer and a user of licensing: it runs its own Microsoft environment, it develops or supports software for clients, and it often needs separate licences for development, testing and production. Keeping those apart on paper is what makes a later licence review straightforward.",
    points: [
      "Separate the licences you use internally from those you buy on behalf of a client, so each is documented against the right entity.",
      "Check which Microsoft licensing programme fits your size and how you want to pay, because the programmes differ in terms and in how seats are added.",
      "Keep a record of cloud subscriptions and who owns them, since subscriptions started by a team often outlive the project.",
      "Decide who approves a new seat or a new product, so requests do not arrive by several routes.",
    ],
    close: "Send us your current products and what you plan to add. We set out a written quotation in dirhams, excluding 5% UAE VAT, and can quote cloud services and licences together.",
  },
  "professional-services": {
    heading: "Software for professional services firms in the UAE",
    lead: "Consulting, legal, accounting and advisory firms run on a small set of tools used by almost everyone: email, documents, meetings, PDF work and a few specialist applications. The licensing question is less about choice than about keeping every person correctly covered as the team grows and changes.",
    points: [
      "Start with a single productivity suite for the whole firm, then add the specialist tools only for the people who need them.",
      "Look at PDF software for the work you do with contracts and client documents, in particular editing, comparison and signatures.",
      "Make sure client work stays in accounts the firm controls, so a departing member of staff does not take files with them.",
      "Plan seat counts with a margin for new starters, and ask how seats can be added part-way through a term.",
    ],
    close: "Send us the headcount and the applications you use, and we return a written quotation in dirhams, excluding 5% UAE VAT, covering every product on one document.",
  },
  "energy-utilities": {
    heading: "Software for energy and utilities companies in the UAE",
    lead: "Energy and utilities organisations combine office users with engineers who work in drawing, modelling and project-coordination tools. The office side is a standard licensing exercise. The engineering side is where the cost is, and where the number of seats and the type of licence need the most thought.",
    points: [
      "Separate office users from engineering users, because they usually need different products and different terms.",
      "Check whether engineering applications are used by named people or shared across shifts, since that decides the licence model.",
      "Ask about the files your contractors and consultants send you, so the versions you license can open them.",
      "Plan renewals around project phases so licences are not left running after a project closes.",
    ],
    close: "Tell us the user groups and the products each needs. We quote them together in dirhams on one written quotation, with prices excluding 5% UAE VAT.",
  },
  "defence-aerospace": {
    heading: "Software for defence and aerospace organisations in the UAE",
    lead: "Organisations in defence and aerospace tend to hold design data that needs careful handling, and their engineers work in specialist 3D design and simulation tools. That makes licensing as much a matter of who may use a product, and where, as of how many seats are needed.",
    points: [
      "Confirm with your own security and contracts teams what a licence, a cloud service or a subscription may and may not be used for before you order.",
      "List the design and engineering products by team and by project, and decide who administers access to each.",
      "Ask whether a product is delivered as a cloud service or installed on your own machines, because that changes how it is managed.",
      "Keep the licence record current so an audit of what is installed matches what you own.",
    ],
    close: "We do not decide those questions for you. Send us the products and the seat counts and we return a written quotation in dirhams, excluding 5% UAE VAT.",
  },
  healthcare: {
    heading: "Software for healthcare organisations in the UAE",
    lead: "A hospital group, a clinic or a laboratory has two kinds of software users. Clinical staff need reliable email, scheduling and document tools, and administrative and management staff need the usual office suite and security. Licensing both well means knowing who is who before the order is placed.",
    points: [
      "Count staff by group and decide which groups need a full mailbox and applications and which need only email or a web version.",
      "Think about where documents and patient-related files are stored, and ask your own compliance team what is expected before you choose a cloud service.",
      "Plan security and backup alongside the licences so they are budgeted together.",
      "Allow for shift patterns when you count seats, and ask how a seat can be reassigned between people.",
    ],
    close: "Send us the staff groups and the services you want, and we return one written quotation in dirhams, excluding 5% UAE VAT, covering licences and the related services.",
  },
  telecommunications: {
    heading: "Software for telecommunications companies in the UAE",
    lead: "Telecommunications companies run large, distributed teams across sales, network operations, customer service and corporate functions, and a good deal of software is bought by each department for its own use. The licensing work is bringing that into one view and one renewal calendar.",
    points: [
      "List every department's subscriptions in one place, so overlapping products are found before the next renewal.",
      "Choose a single identity and email platform for the whole company and attach applications to it.",
      "Separate engineering and design tools from office tools and buy each on the term that fits the people who use them.",
      "Ask how licences are added across offices and how users are moved when they change teams.",
    ],
    close: "Send us what each team uses today. We set it out as a single written quotation in dirhams, excluding 5% UAE VAT, so the company holds one document and one renewal date.",
  },
  "corporate-enterprise": {
    heading: "Software for corporate and enterprise teams in the UAE",
    lead: "In a larger organisation the difficulty is not finding software but knowing what is already owned. Different departments buy at different times, from different suppliers, on different terms, and the result is a set of licences that nobody can describe in one page.",
    points: [
      "Start by listing the products you already own, the number of seats, the term and the renewal date for each.",
      "Decide which products are company-wide and which belong to a department, and who signs off each.",
      "Group renewals onto fewer dates, so the work happens once a year rather than every month.",
      "Ask whether your Microsoft programme still suits your size, because the right programme changes as headcount grows.",
    ],
    close: "We can quote Microsoft, Adobe, Autodesk and other products together. You receive one written quotation in dirhams, with prices excluding 5% UAE VAT, and one point of contact.",
  },
  manufacturing: {
    heading: "Software for manufacturing companies in the UAE",
    lead: "Manufacturers have two software worlds. The office runs on email, documents and finance tools, while the engineering and design side runs on CAD and product-design applications. The two are licensed differently, and a quotation that treats them as one product list tends to miss something.",
    points: [
      "Count designers and engineers separately from office users and ask which product, or which collection, covers each group.",
      "Check which CAD file formats your customers and suppliers send, so your product opens them directly.",
      "Decide whether design tools are used by named people or shared, since that sets the licence model.",
      "Plan backup and protection for design files alongside the licences, not afterwards.",
    ],
    close: "Tell us the design products and the office suite you want. We return a written quotation in dirhams, excluding 5% UAE VAT, that prices both on one document.",
  },
  "transportation-logistics": {
    heading: "Software for transport and logistics companies in the UAE",
    lead: "Transport and logistics companies have office staff in one place and operations staff in many: drivers, depot teams, dispatchers and customer-service desks. Most of the software they need is communication and productivity, and the licensing question is how to cover a changing, spread-out workforce at a sensible cost.",
    points: [
      "Count office users separately from frontline users, because many frontline roles need only email and messaging rather than the full suite.",
      "Choose a plan that lets you add or reassign seats as shifts and contracts change.",
      "Make sure email, files and calendars sit on one platform so dispatch and customer service see the same information.",
      "Plan security for shared devices and for staff who work away from the office.",
    ],
    close: "Send us the number of office and frontline users and we quote the plans that fit them, in dirhams and excluding 5% UAE VAT, on one written quotation.",
  },
  "retail-distribution": {
    heading: "Software for retail and distribution businesses in the UAE",
    lead: "Retail and distribution businesses run store, warehouse and head-office teams that use software very differently. Head office needs the full set of office and finance tools, while store and warehouse staff need dependable email, a shared calendar and a way to reach head office quickly.",
    points: [
      "Group users by site and by role, and match each group to the lightest plan that does the job.",
      "Keep sales, stock and finance documents in accounts the company controls, with clear ownership of each file.",
      "Plan seasonal staffing so you can add seats for a busy period and review them afterwards.",
      "Consider accounting and customer-management software alongside the office suite, so the choices fit together.",
    ],
    close: "Send us the sites, roles and headcount and we return a written quotation in dirhams, excluding 5% UAE VAT, covering the licences and any setup help you want.",
  },
  "banking-financial-services": {
    heading: "Software for banking and financial services firms in the UAE",
    lead: "Banks, insurers and financial firms place a high value on control: who can open which file, how long it is kept and how access is removed when someone leaves. Software choices in this sector are made with security and records in mind first, and price second.",
    points: [
      "Decide which security and compliance features you need before you compare plans, because they differ from plan to plan.",
      "Ask your own compliance and legal teams what records and access controls your regulator expects, and choose services against that list.",
      "Check how a user is removed and how their files are handed over, as that is the moment control matters most.",
      "Include email protection and backup in the same discussion as the licences, so security is not bought in pieces.",
    ],
    close: "We quote the licences and the security products together. Send us the user count and the features you need, and we return a written quotation in dirhams, excluding 5% UAE VAT.",
  },
  "infrastructure-construction": {
    heading: "Software for infrastructure and construction companies in the UAE",
    lead: "Infrastructure and construction companies run projects with many partners: designers, subcontractors, suppliers and clients. Software has to travel with the project, which means licences that can be added when a project starts and reviewed when it ends, and tools that share files cleanly across organisations.",
    points: [
      "Separate head-office users from project users, and decide who needs design, review or only viewing access.",
      "Check the project-coordination and cloud-collaboration tools your partners already use, so you do not run two systems for one project.",
      "Plan licence terms against project dates and review seats at each project close.",
      "Keep drawing and model files in a storage location the company controls, with backup in place.",
    ],
    close: "Tell us the products, the seats and the project term. We quote Autodesk and other brands together in dirhams on one written quotation, with prices excluding 5% UAE VAT.",
  },
  education: {
    heading: "Software for schools, colleges and universities in the UAE",
    lead: "Education institutions manage two very different groups of users, staff and students, and they often have different needs for the same product. Licensing is mostly about choosing the right plan for each group, and being clear on whether a plan is meant for teaching or for administration.",
    points: [
      "Count staff, teaching staff and students separately, and ask which plans the publisher offers for each group.",
      "Confirm that an educational plan is available to your type of institution and what you will need to show to qualify.",
      "Plan for the academic calendar, so seats and renewals match the start of a term.",
      "Consider creative, design and engineering software for the departments that teach it, on terms separate from the office suite.",
    ],
    close: "Send us the groups and the products you want. We return a written quotation in dirhams, excluding 5% UAE VAT,, and help you match each group to the plan that fits.",
  },
};
