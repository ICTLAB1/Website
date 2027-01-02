-- A support ticket raised here is the same ticket as the one on the sales
-- team's CRM desk, rather than a second copy nobody reads.
--
-- The customer raises it here and watches it here; the team works it there.
-- These columns are what lets the two halves recognise each other.

-- The CRM's reference, so a customer can quote one number however they
-- reach us. Not unique: a ticket here may never reach the CRM (the link
-- switched off, a delivery still pending), and NULL is the honest value
-- for that rather than an invented reference.
ALTER TABLE "SupportTicket" ADD COLUMN "crmReference" TEXT;

-- The CRM's last-changed stamp, in milliseconds.
--
-- Deliveries arrive late and out of order, because that is what a retrying
-- sender does. An update describing an older state than the one already
-- here is ignored. Without this, a retry of "we are looking at it"
-- silently undoes "resolved" — the same rule, and the same reason, as the
-- quotation mirror.
ALTER TABLE "SupportTicket" ADD COLUMN "crmStampMs" BIGINT;

-- When we last heard, so the screen can say how fresh this is.
ALTER TABLE "SupportTicket" ADD COLUMN "crmSyncedAt" TIMESTAMP(3);

-- The CRM's own id for a reply from their desk.
--
-- UNIQUE is the whole point: the CRM pushes a ticket's entire visible
-- thread every time anything about that ticket changes, so without this
-- the same reply would be appended to the conversation on every push, and
-- a customer reading it would see us say the same thing ten times.
ALTER TABLE "TicketMessage" ADD COLUMN "crmEventId" TEXT;

CREATE UNIQUE INDEX "TicketMessage_crmEventId_key" ON "TicketMessage"("crmEventId");
