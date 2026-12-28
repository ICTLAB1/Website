/**
 * The legal pages of the UAE site (techzoid.ae): terms, privacy, refunds and cancellation, delivery, cookies.
 *
 * Written for the UAE and not adapted from the Indian documents, which are served on the Indian site only. Rules
 * these texts follow, so a later edit keeps them:
 *
 *  - No statute, decree, regulation or section is cited by name or number. The texts say "UAE law" and
 *    "applicable law"; a reviewer can add citations once counsel has confirmed them.
 *  - The registered legal name of the contracting entity, the trade licence number and the tax registration
 *    number are not written in these texts. The office block under each document is read from the site settings
 *    (the same record the footer prints), so it cannot drift from the rest of the site.
 *  - Timings that are TechZoid's own commitment (the 48-hour acknowledgement and the one-month resolution of a
 *    complaint) are said to be that, not a legal requirement.
 *  - Nothing excludes a remedy the law gives a customer.
 *  - Governing law and courts are the proposal in the brief (UAE law as applied in the Emirate of Ajman, the
 *    courts of Ajman) and are subject to legal review before the pages are relied on.
 */

/**
 * Internal marker for the exact registered name of the UAE contracting entity, which has not been verified.
 * It is deliberately never rendered: tests fail if it reaches a page. Replace the use of the trading name
 * below with the verified name once the owner supplies it, then delete this constant.
 */
export const LEGAL_ENTITY_NAME_TO_VERIFY = "[VERIFY: exact registered legal entity name of the UAE company]";

export const UAE_LEGAL_UPDATED = "2026-12-27";

export type UaeLegalSection = { heading: string; paragraphs?: string[]; bullets?: string[] };
export type UaeLegalDoc = {
  path: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: UaeLegalSection[];
};

const WE = "TechZoid Technologies (\"TechZoid\", \"we\", \"us\")";
const COMPLAINT =
  "If something has gone wrong and the person handling your account has not put it right, write to us at the address below and say it is a complaint. As our own service commitment, and not because any law requires it of us, we aim to acknowledge a complaint within 48 hours and to resolve it within one month. If it will take longer, we will tell you why and when to expect an answer.";

export const UAE_LEGAL: Record<"terms" | "privacy" | "refund" | "delivery" | "cookies" | "acceptableUse" | "disclaimer" | "accessibility" | "legalNotice" | "support" | "sla", UaeLegalDoc> = {
  terms: {
    path: "/terms",
    title: "Terms and Conditions | TechZoid",
    description: "The terms on which TechZoid Technologies supplies software licences, subscriptions, hardware and IT services to businesses in the UAE, and on which this website may be used.",
    h1: "Terms and Conditions",
    intro: `These terms apply to this website and to every quotation, order and supply made through it by ${WE} from our office in the Ajman Free Zone. By using the website, or by accepting a quotation or placing an order, you agree to them. If you do not agree, please do not use the website or place an order.`,
    sections: [
      { heading: "1. Who we are", paragraphs: ["The contracting company is the one named in the office details at the foot of this page. Our head office is in New Delhi, India, and it is a separate business: an order placed on this website is with the UAE office, and no order here is a contract with the Indian company."] },
      { heading: "2. Using the website", paragraphs: ["You may use the website to learn about what we supply, to request quotations and to contact us. You must not misuse it. That includes trying to gain access to parts of it you are not meant to reach, interfering with its operation, sending it harmful code, collecting its content in bulk by automated means without our written permission, or using it for anything unlawful."] },
      { heading: "3. Product information and prices", paragraphs: ["We take care to describe products accurately, using the publisher's or manufacturer's own information, but descriptions, specifications and availability can change at the source without notice. Where a price is shown it is shown in UAE dirhams (AED) and is indicative: it is not an offer, and the price that applies to you is the one on your quotation. Software licensing prices move with the publisher's price lists, exchange rates and licensing programmes. Where we have no confirmed UAE price for a product we show none and ask you to request a quotation instead."] },
      { heading: "4. Quotations", paragraphs: ["A quotation is our offer to supply the items on it at the prices and on the terms it states, for the period of validity printed on it. After that period it lapses and we may re-quote. A quotation is based on what you told us about your requirements; if what you told us was incomplete or wrong, we may revise or withdraw it. Value added tax is shown as a separate line where it applies, and the treatment applied depends on the supply and on the customer."] },
      { heading: "5. Orders and acceptance", paragraphs: ["An order is a contract only when we accept it in writing, which may be by email, by issuing an invoice or by delivering the licence. We may decline an order, for example where an item is not available, where the information given is incomplete, or where we cannot verify the customer or the licensing eligibility the product requires. If we decline after you have paid, we will refund what you paid for that order."] },
      { heading: "6. Payment", paragraphs: ["Payment terms, the accepted payment methods and the due date are stated on the quotation or invoice. Unless they say otherwise, an invoice is payable in full before a licence or subscription is delivered or activated. Amounts not paid when due may delay or suspend supply. Prices exclude bank charges unless the quotation says otherwise."] },
      { heading: "7. Software licences and subscriptions", paragraphs: ["Software is licensed, not sold. Each product is supplied under the publisher's own licence, subscription or service agreement, and by accepting the product you agree to be bound by it. You are responsible for checking that the product, edition, programme and quantity you order suit your needs and that you are eligible for it. Some programmes are open to commercial, educational or government customers only, and the publisher may check eligibility and may withdraw or change a product, a price or a programme. Licences may be used only by the organisation they are issued to, within the quantity and for the term purchased. They may not be resold, shared or used beyond the terms the publisher sets."] },
      { heading: "8. Subscriptions and renewal", paragraphs: ["A subscription runs for the term stated on the quotation or invoice. Whether it renews automatically, the date it renews on, the notice needed to stop it and what happens to your data afterwards are set by the publisher and are stated in our Refund and Cancellation Policy and on your order. Keeping track of renewal dates is your responsibility; where we manage your renewals, we will tell you what we have agreed to do."] },
      { heading: "9. Delivery and activation", paragraphs: ["Delivery is covered in our Delivery Policy. We will tell you what we expect the timing to be, but unless we have said otherwise in writing a delivery time is an estimate and not a guarantee."] },
      { heading: "10. Cancellation, returns and refunds", paragraphs: ["Our Refund and Cancellation Policy forms part of these terms. Nothing in these terms, or in that policy, takes away a right or remedy the law gives you that cannot lawfully be excluded."] },
      { heading: "11. Your responsibilities", bullets: ["Give us accurate and complete information, and tell us promptly if it changes.", "Keep account details, licence keys and activation codes confidential, and tell us at once if you think they have been misused.", "Use products only as their licence allows.", "Provide the access, information and decisions we need for a service, on time."] },
      { heading: "12. Intellectual property", paragraphs: ["The content of this website, including its text, design and layout, belongs to us or to those who license it to us, and may not be copied or reused without our written permission, other than to read it or to print a copy for your own business use. Product names, logos and trademarks belong to their owners and appear here only to identify the products. Their use does not mean the owner endorses us or this website."] },
      { heading: "13. Third-party products, websites and services", paragraphs: ["Many products are made, hosted or supported by others. We are not responsible for the availability, performance or terms of a publisher's or manufacturer's service, or for another website we link to, except where the law makes us so."] },
      { heading: "14. Warranties", paragraphs: ["Software and hardware carry the publisher's or manufacturer's own terms and warranty, which we pass on and do not replace. Our own commitments are to supply what you ordered, as described on the order, and to carry out services with reasonable care and skill. Beyond what is stated in these terms and in the law that applies, we give no other promise about fitness for a particular purpose or about uninterrupted or error-free operation, to the extent the law allows us to say so. Our Warranty and Support position is explained in the Refund and Cancellation Policy."] },
      { heading: "15. Limits on our liability", paragraphs: ["We are liable for what the law says we must be liable for, and nothing in these terms limits liability that cannot lawfully be limited, including liability for fraud or for death or personal injury caused by negligence. Subject to that, and to the extent the law allows, we are not liable for loss of profit, revenue, business, goodwill or data, or for any indirect or consequential loss, and our total liability for a supply is limited to the amount you paid us for it."] },
      { heading: "16. Indemnity", paragraphs: ["To the extent the law allows, you will reimburse us for loss we suffer because you used a product in breach of its licence, gave us information that was untrue, or used the website unlawfully."] },
      { heading: "17. Events outside our control", paragraphs: ["We are not responsible for a delay or failure caused by something outside our reasonable control, including a publisher, distributor or carrier failing to supply, an interruption of a cloud or network service, a government action, or an event such as fire, flood or a failure of utilities. We will tell you if this affects your order and will look for a way to complete it."] },
      { heading: "18. Complaints", paragraphs: [COMPLAINT] },
      { heading: "19. Governing law and courts", paragraphs: ["These terms, and any dispute arising out of them or out of a supply made under them, are governed by the laws of the United Arab Emirates as they apply in the Emirate of Ajman. Before either of us starts proceedings, we will each raise the matter through the complaint process above and allow thirty days for it to be resolved. Subject to that, the competent courts of Ajman have jurisdiction over any dispute. Nothing here stops either of us from asking a court for urgent interim relief, and nothing here limits any right you have to bring a claim in a court or body that the law says you may use."] },
      { heading: "20. Changes", paragraphs: ["We may change these terms. The date they were last changed is shown on this page. A change applies to orders accepted after it is published, and not to an order already accepted."] },
      { heading: "21. Other terms", paragraphs: ["If part of these terms cannot be enforced, the rest continues to apply. Our not enforcing a term at once does not mean we give up the right to do so later. These terms and the documents they refer to are the whole agreement between us about a supply, and replace anything said earlier."] },
    ],
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy | TechZoid",
    description: "What personal data TechZoid Technologies collects on techzoid.ae, why, who receives it, how long it is kept and how to ask us to correct, delete or stop using it.",
    h1: "Privacy Policy",
    intro: `This policy explains how ${WE} handles personal data collected through this website and through quotations, orders and support for customers in the UAE. We handle personal data in line with the data protection law that applies in the UAE. We do not describe in this policy any safeguard that we have not put in place.`,
    sections: [
      { heading: "Who is responsible", paragraphs: ["The UAE office named at the foot of this page decides why and how the personal data described here is used. Our head office in New Delhi, India is a separate company in our group. It may receive and process some of the data described below to help us serve you, for example to support a quotation or an order."] },
      { heading: "What we collect", bullets: ["Details you give us in an enquiry, quotation request, contact form or support request: your name, work email, telephone number, company, job title, country, what you want to buy and anything else you write.", "Details of your order and account: the licences and services ordered, the organisation's billing details, and where you have a customer account, your sign-in details. Passwords are stored in a protected form and not in readable form.", "Billing and transaction records for orders and invoices.", "Records of our own communication with you, including emails and call notes.", "Technical data when you visit: the address of your device, browser and device type, the pages you view and when. If you accept analytics, our analytics provider also receives cookie identifiers and information about how you use the site (see the Cookie Policy)."] },
      { heading: "Why we use it, and on what basis", bullets: ["To answer your enquiry, prepare a quotation, supply what you ordered and support it. This is needed to deal with you at your request or to carry out a contract with you.", "To invoice you, keep accounting records and meet our legal duties.", "To keep the website secure, prevent fraud and misuse, and fix faults. This is in our legitimate business interest.", "To measure how the website is used and improve it, and, where you agree, to measure advertising. We do this only with your consent.", "To send you news and offers. We do this only where you have asked for them or agreed, and you can stop at any time."] },
      { heading: "Marketing", paragraphs: ["We send marketing messages only to people who have agreed to receive them, or, for business contacts, where the law allows it. Every marketing email has a way to stop receiving them. Stopping marketing does not stop messages about an order or a licence you hold."] },
      { heading: "Cookies and analytics", paragraphs: ["Strictly necessary cookies keep forms secure and keep you signed in. On this website, analytics and advertising measurement are off until you accept them, and you can withdraw that choice at any time. The Cookie Policy lists every cookie and what it does."] },
      { heading: "Who receives your data", paragraphs: ["We share personal data only as far as needed for the purposes above, with the following kinds of recipient:"], bullets: ["Software publishers and distributors, such as Microsoft, Adobe and Autodesk, when we need to set up a licence or subscription in your organisation's name.", "Service providers that host the website, store our records, send email and measure how the site is used, who act on our instructions.", "Our head office and group company in India, for the purposes above.", "Our professional advisers, our bankers and payment providers, and the authorities where the law requires us to disclose data.", "A buyer, if the business is sold, who must continue to protect the data as this policy describes."] },
      { heading: "Transfers outside the UAE", paragraphs: ["Some recipients, including our head office in India and some service providers, are outside the UAE, so your data may be stored or processed there. Where we send personal data abroad, we do so only where the law allows it and we take steps to make sure it is protected, such as contractual commitments from the recipient."] },
      { heading: "Keeping data secure", paragraphs: ["We use technical and organisational measures that are appropriate to the risk, including encrypted connections to the website, access limited to the people who need the data, and protected storage of passwords. No system is completely secure, and we cannot promise that data will never be accessed without permission."] },
      { heading: "How long we keep it", paragraphs: ["We keep personal data only as long as we need it for the purpose it was collected for, and for as long as the law requires us to keep records, for example accounting records. Enquiries that do not lead to an order are kept for a limited time so that we can follow up and answer questions about them, and then deleted or made anonymous."] },
      { heading: "Your rights", paragraphs: ["Subject to the conditions and exceptions the law sets, you may ask us to:"], bullets: ["tell you whether we hold personal data about you and give you a copy;", "correct data that is wrong or incomplete;", "delete your data, where we no longer need it or where the law says we should;", "restrict or stop our using it, including withdrawing a consent you gave, and object to its use for marketing;", "give you the data you gave us in a form you can reuse."], },
      { heading: "How to make a request", paragraphs: ["Write to the address below and say what you want. We may need to confirm who you are first. We will answer within a reasonable time, and we aim to answer within one month. That aim is our own commitment. If we cannot do what you ask, we will say why. You also have the right to complain to the data protection authority in the UAE."] },
      { heading: "If something goes wrong", paragraphs: ["If we find that personal data we hold has been accessed, lost or disclosed without authority in a way that puts you at risk, we will investigate and contain it, and tell the people affected and the authority where the law requires us to."] },
      { heading: "Changes to this policy", paragraphs: ["When we change this policy we will change the date on this page. If a change matters to how we use your data, we will tell you in a way that suits the change."] },
      { heading: "Contact", paragraphs: ["Questions or requests about personal data: write to us at the email address or the address below and mark it for the attention of data protection."] },
    ],
  },
  refund: {
    path: "/refund-policy",
    title: "Refund and Cancellation Policy | TechZoid",
    description: "When an order for software, a subscription, hardware or a service can be cancelled, returned or refunded by TechZoid Technologies in the UAE, product by product.",
    h1: "Refund and Cancellation Policy",
    intro: `This policy says what happens when you want to cancel, return or be refunded for something you bought from ${WE}. It forms part of our Terms and Conditions. Different things are treated differently because a licence key that has been delivered, a subscription that has started and a laptop in a box are not the same. Nothing in this policy limits a right or remedy the law gives you that cannot lawfully be limited. If a product is faulty, is not what we described, or was not supplied as it should have been, the law's remedies apply, whatever this policy says.`,
    sections: [
      { heading: "The basic rule", paragraphs: ["Until we have delivered a licence, subscription, product or service, you can ask us to cancel the order and we will do so, and refund what you have paid, as long as we have not already placed the order with the publisher, distributor or manufacturer or committed to something we cannot undo. We will tell you if that is the case. This applies to every product below."] },
      { heading: "Digital software licences, keys and activation codes", paragraphs: ["A digital licence is delivered when we send you the licence key, code or download, or when we assign it to your organisation's account. After that it cannot be returned to us in a way that lets us resell it, and a publisher will not usually take it back. So we do not refund or cancel a digital licence after it has been delivered because you changed your mind or ordered the wrong edition, quantity or programme.", "We will refund or replace a licence that is delivered but does not work through no fault of yours, is not the product on the order, or is rejected by the publisher as invalid, if we cannot put it right within a reasonable time. Tell us promptly, with the details, and do not use the licence in the meantime."] },
      { heading: "Subscriptions", paragraphs: ["Cloud subscriptions, including Microsoft 365, Adobe and Autodesk subscriptions, start on the date the publisher activates them and run for the term on the order. The publisher sets whether a term can be ended early, whether a refund is available, and for how long after the start it is available, and these rules differ by product and by programme. We will tell you the rules that apply to your product before you order, if you ask, and we will pass on any refund the publisher agrees to give for your subscription, less nothing but the charges we cannot recover from the publisher.", "A subscription that renews will do so on the date and for the term stated on the order unless it is cancelled before the deadline the publisher sets. Keep a note of the date. If we manage your renewal, we will tell you what we agreed to do and when. Cancelling stops future renewals. It does not usually refund the current term, and access can end when the term ends."] },
      { heading: "Perpetual licences", paragraphs: ["A perpetual licence is treated like the other digital licences above. Once delivered, it is not refundable for a change of mind. Ownership of the licence is subject to the publisher's licence terms, including any limits on transfer."] },
      { heading: "Enterprise, volume and custom procurement orders", paragraphs: ["An order for volume licensing, an enterprise agreement or a product we procure to your specification is placed with the publisher or manufacturer on your instruction. From the moment we place it, we may be unable to cancel it or to recover the cost. These orders cannot be cancelled after we have placed them, except where the publisher or manufacturer lets us do so, in which case we will pass on the refund. We will tell you the position on the quotation or before we place the order."] },
      { heading: "Hardware", paragraphs: ["If hardware arrives damaged or is not what you ordered, tell us within seven days of delivery, with photographs, and keep the packaging. We will arrange a repair, replacement or refund. Hardware that is as ordered may be returned for a refund only if we agreed it in writing when you ordered, if it is unused and in its original, complete packaging, and if it is returned at your cost, and we may deduct any loss in its value. Hardware is covered by the manufacturer's warranty, set out in the box or on the manufacturer's website. After the first week, faults are dealt with under that warranty, through us or through the manufacturer's service centre."] },
      { heading: "Consulting, migration and managed services", paragraphs: ["Services begin on the date stated in the order or statement of work. You can cancel before they begin without charge. Once they have begun, you can cancel at any time by written notice, and you will pay for work done up to the notice, for any non-refundable cost we have already committed for you, and, where the order says so, a cancellation charge that reflects the cost of the commitment we made. Managed services continue for the term in the order, and notice to end them is as that order says."] },
      { heading: "Where a refund is not due", paragraphs: ["We will not refund or cancel where the problem is caused by something on your side, including:"], bullets: ["a change of mind after a licence has been delivered or a subscription has started;", "an order made on wrong information, or a product or edition that does not suit your needs or your systems, where we described the product correctly;", "a duplicate or accidental order that you did not tell us about before delivery;", "licence use that is unauthorised or against the publisher's terms, including use beyond the number or term bought;", "a problem activating or installing the product that comes from your own systems, accounts or people, where the licence itself is valid;", "a delay caused by something you have to provide;", "an interruption in a publisher's or other third party's service that does not stop the licence being valid."] },
      { heading: "How a refund is made", paragraphs: ["When we owe a refund, we make it by the same method you paid with where we can, or by bank transfer to the account the payment came from, within fourteen days of agreeing it, and we will tell you if it will take longer. A refund is of the price paid for the item concerned, including the VAT on it."] },
      { heading: "How to ask", paragraphs: ["Write to us at the address below, give the quotation or order number, and say what you want and why. For a problem with a product, include the details and any screenshots. We will respond within two working days, and we will work with the publisher or manufacturer where needed."] },
      { heading: "Warranty and support", paragraphs: ["Software carries the publisher's own terms, and hardware the manufacturer's warranty. We do not replace those or promise coverage they do not give. Our own commitment is to supply what you ordered as described on the order, to help you get the supplied product working, and to carry out any service we sell with reasonable care and skill. Warranty periods and what they cover are set by the publisher or manufacturer and may be less than you hope, so please read them."] },
      { heading: "Complaints", paragraphs: [COMPLAINT] },
    ],
  },
  delivery: {
    path: "/delivery-policy",
    title: "Shipping and Delivery Policy | TechZoid",
    description: "How TechZoid Technologies delivers software licences, activation, hardware and services to customers in the UAE, and what it needs from you.",
    h1: "Shipping and Delivery Policy",
    intro: `This policy explains how ${WE} delivers what you buy and what we need from you. It forms part of our Terms and Conditions. We tell you our expected timing for each order, but we do not promise a delivery time we cannot control, and unless we have agreed a date in writing, a timing is an estimate.`,
    sections: [
      { heading: "Digital delivery of software", paragraphs: ["Most software is delivered electronically. Depending on the product, we deliver by emailing a licence key or download details, by assigning licences to your organisation's account with the publisher, or by setting up the subscription and sending the administrator an invitation. The delivery is complete when we send the key or details to the email address you gave us, or complete the set-up in your account. Please check that the address on the order is right and that our messages are not blocked or sent to a spam folder."] },
      { heading: "Activation", paragraphs: ["A licence has to be activated or redeemed with the publisher before it can be used. Activation is done by you or your IT team unless we agreed to do it. The publisher decides when a subscription starts and when it ends, and may need time to process a new account or a change. We can help you with activation, but we do not control publisher systems."] },
      { heading: "Delivery times", paragraphs: ["We aim to deliver electronically soon after payment is received and the order is confirmed, and we will tell you if we expect it to take longer. Programmes that need the publisher to approve a customer or an order, volume agreements and anything we procure to specification take longer, and we will tell you what to expect when we quote."] },
      { heading: "Hardware", paragraphs: ["Hardware is delivered to the address you give us in the UAE, by a carrier we choose, and we will tell you the expected date when we confirm the order. Stock and manufacturer lead times change, so the date is an estimate. Hardware is delivered when it reaches the address, and someone has to be there to receive it. Risk of loss or damage passes to you when it is delivered, and ownership passes when we have been paid in full, subject to the law that applies."] },
      { heading: "Delivery charges", paragraphs: ["There is no charge for digital delivery. Any charge for delivering hardware, and any import duty or tax that applies, is shown on the quotation or invoice before you accept it. Where no charge is shown, none applies."] },
      { heading: "Delivery outside the UAE", paragraphs: ["We supply customers in the UAE. If you want delivery elsewhere, or a licence for use outside the UAE, tell us when you request a quotation, because publisher programmes and prices can depend on where a customer is based and where the product is used, and we may not be able to supply it."] },
      { heading: "Installation and deployment", paragraphs: ["Unless an order says otherwise, installing, configuring and deploying software or hardware is your responsibility. If you want us to do it, we will quote for it as a service."] },
      { heading: "What we need from you", bullets: ["Correct contact, delivery and administrator details.", "Someone available to receive a hardware delivery and to sign for it.", "Prompt access, information and decisions where a service depends on them.", "Payment on the terms on the quotation or invoice."] },
      { heading: "Delay and failed delivery", paragraphs: ["If we expect a delay we will tell you, and we will do what we reasonably can to reduce it. If a hardware delivery fails because no-one was there or the address was wrong, we will arrange a second attempt and may charge you for the cost of the failed one. If an item cannot be delivered at all, you may cancel the undelivered part and we will refund what you paid for it."] },
      { heading: "Damage or a wrong item", paragraphs: ["If something arrives damaged or is not what you ordered, tell us within seven days, as the Refund and Cancellation Policy explains."] },
      { heading: "Complaints", paragraphs: [COMPLAINT] },
    ],
  },
  acceptableUse: {
    path: "/acceptable-use-policy",
    title: "Acceptable Use Policy | TechZoid",
    description: "What is and is not allowed when using the TechZoid website and the services, accounts and licences supplied through it in the UAE.",
    h1: "Acceptable Use Policy",
    intro: `This policy sets out how the website and the accounts, licences and services supplied by ${WE} may be used. It forms part of our Terms and Conditions. Where a publisher's own acceptable-use rules also apply to a product, you must follow those as well.`,
    sections: [
      { heading: "What you must not do", bullets: ["Break the law, or use the website or a product to help anyone else do so.", "Try to get into any part of the website, an account or a system that you are not authorised to use, or to test its security without our written permission.", "Send, upload or knowingly spread malicious code, or anything that could damage or overload the website.", "Collect content or data from the website in bulk by automated means without our written permission.", "Pretend to be another person or organisation, or give false details in a form, an order or an account.", "Use a licence for more users, devices or time than were bought, share keys or accounts outside the organisation they were issued to, or resell them without the publisher's permission.", "Use the website to send unsolicited marketing or to harass anyone."] },
      { heading: "Accounts and keys", paragraphs: ["You are responsible for what is done with your account, licence keys and activation codes. Keep them confidential and tell us promptly if you think they have been lost or misused."] },
      { heading: "What we may do", paragraphs: ["If we reasonably believe this policy has been broken, we may remove content, suspend or close an account, decline an order, stop a service, and report the matter to the authorities or to the publisher. Where we can, and where it is safe to do so, we will tell you why first."] },
      { heading: "Reporting a problem", paragraphs: ["If you see something on the website that breaks this policy, or a security weakness, write to us at the address below with the details. Please do not publish a weakness before we have had a reasonable time to fix it."] },
    ],
  },
  disclaimer: {
    path: "/website-disclaimer",
    title: "Website Disclaimer | TechZoid",
    description: "The limits of the information published on the TechZoid website in the UAE: indicative prices, publisher information and third-party links.",
    h1: "Website Disclaimer",
    intro: `The information on this website is published by ${WE} for general guidance. It is not legal, tax or licensing advice, and you should confirm anything important against a written quotation and the publisher's own terms.`,
    sections: [
      { heading: "Accuracy", paragraphs: ["We take care to keep the website accurate and up to date, but we do not promise that it is complete, that it has no errors, or that a page reflects the latest change made by a publisher or manufacturer."] },
      { heading: "Prices", paragraphs: ["A price shown on the website is indicative, is shown in UAE dirhams, and is not an offer. The price that applies to you is the one on your quotation. Where we show no price, none has been confirmed for the UAE, and we will quote on request."] },
      { heading: "Product information", paragraphs: ["Product descriptions come from the publisher's or manufacturer's own information and may change. Licensing rules, eligibility and programme terms are set by the publisher. Check them against the quotation before you order."] },
      { heading: "Brands and trademarks", paragraphs: ["Product names, logos and trademarks belong to their owners. They appear here to identify the products. They do not mean the owner endorses us or this website. Where we describe ourselves as a partner or reseller of a publisher, that describes the relationship set out in the programme we are part of, and you may ask us for the details."] },
      { heading: "Other websites", paragraphs: ["Links to other websites are for convenience. We do not control them and are not responsible for what they say or do."] },
      { heading: "Availability", paragraphs: ["We aim to keep the website available, but we do not promise that it will be uninterrupted or free of faults, and we may suspend it for maintenance."] },
      { heading: "Our liability", paragraphs: ["Our liability for the website, and for a supply, is governed by the Terms and Conditions. Nothing on this page limits a right the law gives you that cannot lawfully be limited."] },
    ],
  },
  accessibility: {
    path: "/accessibility",
    title: "Accessibility Statement | TechZoid",
    description: "TechZoid's approach to making the techzoid.ae website usable by everyone, what we know needs work, and how to ask for help or report a barrier.",
    h1: "Accessibility Statement",
    intro: `${WE} want everyone who needs to use this website to be able to. This statement says what we are doing, what we have not yet done, and how to ask for help.`,
    sections: [
      { heading: "What we do", bullets: ["We build pages with headings, labels, link text and image descriptions so that a screen reader can follow them.", "The website can be used with a keyboard, and the keyboard focus is visible.", "Text can be enlarged in the browser, and the layout adapts to small screens.", "We respect a visitor's setting for reduced motion."] },
      { heading: "How far we have got", paragraphs: ["We aim for the website to meet the Web Content Accessibility Guidelines at level AA. We have not had the website independently audited, so we do not claim that it meets that level on every page. Some product images, older articles and documents supplied by publishers may be harder to use than the rest."] },
      { heading: "Ask for help or tell us about a barrier", paragraphs: ["If you cannot use part of the website, or you need information in another form, write to us at the address below and say which page and what the problem is. We will try to help you with the task you were attempting, for example by preparing a quotation by email or by telephone, and we will use what you tell us to improve the website."] },
    ],
  },
  legalNotice: {
    path: "/legal-notice",
    title: "Legal Notice | TechZoid",
    description: "Who operates the techzoid.ae website, how to contact us, and how the UAE company relates to the TechZoid head office in India.",
    h1: "Legal Notice",
    intro: `This website is operated by ${WE} from our office in the Ajman Free Zone, United Arab Emirates.`,
    sections: [
      { heading: "Who operates this website", paragraphs: ["The company that operates this website, and with which orders placed here are made, is the one named in the office details at the foot of this page. The registration details of the company are shown in the footer of every page."] },
      { heading: "Our head office", paragraphs: ["TechZoid also has a head office in New Delhi, India. It is a separate company, with its own website for customers in India. It is not the contracting party for an order placed on this website."] },
      { heading: "Contact", paragraphs: ["Write to us at the address below. Email is the best way to reach us about an order, a quotation, a complaint or a request about personal data."] },
      { heading: "Rights in this website", paragraphs: ["The content and design of this website belong to us or to those who license them to us. The Terms and Conditions explain how you may use them."] },
      { heading: "Related policies", paragraphs: ["Our Terms and Conditions, Privacy Policy, Cookie Policy, Refund and Cancellation Policy and Shipping and Delivery Policy are linked below."] },
    ],
  },
  support: {
    path: "/support-policy",
    title: "Customer Support Policy | TechZoid",
    description: "What technical and account support TechZoid provides in the UAE for licences, subscriptions and hardware, how to ask for it, and what is handled by the publisher.",
    h1: "Customer Support Policy",
    intro: `This policy explains the support ${WE} gives to customers in the UAE for what we supply, and what the publisher or manufacturer provides instead.`,
    sections: [
      { heading: "What we support", bullets: ["Help receiving, activating and assigning the licences and subscriptions we sold you.", "Questions about your quotation, order, invoice and renewal dates.", "Raising and following up a fault with the publisher or manufacturer on your behalf.", "Services we have sold you, to the extent set out in the order or statement of work."] },
      { heading: "What the publisher or manufacturer supports", paragraphs: ["The running of a publisher's cloud service, the behaviour of the software itself, and the repair of hardware under warranty are provided by the publisher or manufacturer under their own terms. We will help you reach them and will keep the case moving, but we cannot fix their systems."] },
      { heading: "How to ask", paragraphs: ["Write to the support address below, or call the number shown on the contact page, and give your company name, the order or quotation number, the product, and what is wrong, with screenshots if they help. For a problem that stops your work, say so in the subject line."] },
      { heading: "Response", paragraphs: ["We aim to answer requests promptly in working hours in the UAE and will tell you what we are doing and what we need from you. We do not publish a fixed response or resolution time for general support; where a service has agreed times, they are in the order or statement of work (see the Service Level Agreement page)."] },
      { heading: "Outside what we support", paragraphs: ["We may charge, after telling you first, for work that is outside what we sold you, for example installing software across your network or training. We can quote for it as a service."] },
      { heading: "Complaints", paragraphs: [COMPLAINT] },
    ],
  },
  sla: {
    path: "/service-level-agreement",
    title: "Service Level Agreement | TechZoid",
    description: "How service levels apply to TechZoid's IT services in the UAE: they are agreed in writing for each service, and this page explains what an agreement covers.",
    h1: "Service Level Agreement",
    intro: `${WE} do not publish one set of service levels for every customer. Where we sell a service with agreed levels, such as a managed service, the levels are written into the order or statement of work for that service. This page explains what such an agreement covers.`,
    sections: [
      { heading: "Where service levels apply", paragraphs: ["Service levels apply to a service only where the order or statement of work for it says so. They do not apply to the website, to licences or subscriptions supplied by a publisher, or to general support, which is described in the Customer Support Policy. A publisher's own service levels for its cloud services are the publisher's, and are set out in its agreement with you."] },
      { heading: "What a written agreement states", bullets: ["The service covered and the hours it is provided.", "How a request or fault is reported, and how its priority is decided.", "The target times to respond and to resolve, for each priority.", "What is excluded, for example faults caused by your own systems, planned maintenance, and events outside our control.", "What happens if a target is missed, and how any remedy is claimed."] },
      { heading: "Measures and reports", paragraphs: ["Where an agreement sets a target, it says how the target is measured and whether we will report against it, and how often."] },
      { heading: "Changes", paragraphs: ["A service level can be changed only in writing, agreed by both sides."] },
      { heading: "Ask for an agreement", paragraphs: ["If you want a service with agreed levels, ask us for a quotation and say what you need."] },
    ],
  },
  cookies: {
    path: "/cookie-policy",
    title: "Cookie Policy | TechZoid",
    description: "The cookies techzoid.ae uses, what each one does, how long it lasts and how to change your choice.",
    h1: "Cookie Policy",
    intro: `A cookie is a small file a website saves in your browser. This page lists the cookies that ${WE} sets on this website, what each one is for and how to control them.`,
    sections: [
      { heading: "Strictly necessary cookies", paragraphs: ["These work without your consent because the website cannot work safely without them. They do not track you across other websites."], bullets: ["csrf_token: ties a form you submit to your browser, so another site cannot forge one. It lasts for the browser session.", "ictlab_session: keeps you signed in. It is set only when you sign in and lasts until you sign out or it expires. It holds a random code and no personal details."] },
      { heading: "Analytics cookies", paragraphs: ["These help us count visits and see which pages are useful. On this website they are not set until you accept them.", "If you accept, Google Analytics sets cookies named _ga and _ga_ followed by a property identifier. They tell one browser from another and hold the state of a visit, and they last for up to two years from your last visit unless you clear them first. We do not measure signed-in pages, and we do not record sessions, keystrokes or mouse movements."] },
      { heading: "Advertising measurement cookies", paragraphs: ["These are used to measure the effect of our advertising. They are not set until you accept. If you accept, Google's advertising measurement and Meta's measurement tool may set cookies and receive information about your visit. We do not sell personal data."] },
      { heading: "Functional cookies", paragraphs: ["We set a small record in your browser to remember your cookie choice, and may remember choices such as the contents of your enquiry list. It stays until you clear it."] },
      { heading: "Third-party cookies", paragraphs: ["The analytics and advertising cookies above are set by Google and Meta, which have their own privacy policies. We do not use social media plug-ins or embedded feeds that would set others."] },
      { heading: "Your choice", paragraphs: ["Analytics and advertising measurement stay off until you say yes. The notice at the foot of the page lets you accept or refuse, and you can change your answer at any time in the box on this page. You can also block or delete cookies in your browser settings, but if you block the necessary ones, forms and sign-in may stop working."] },
      { heading: "Changes", paragraphs: ["If we change the cookies we use we will change this page and its date."] },
    ],
  },
};

/** The paths this module serves, keyed by path, for the route files. */
export const UAE_LEGAL_BY_PATH: Record<string, UaeLegalDoc> = Object.fromEntries(Object.values(UAE_LEGAL).map((doc) => [doc.path, doc]));

/** Pages that exist only on the UAE site; the Indian site answers 404 for them. */
export const UAE_ONLY_LEGAL_PATHS = ["/acceptable-use-policy", "/website-disclaimer", "/accessibility", "/legal-notice", "/support-policy", "/service-level-agreement"] as const;
