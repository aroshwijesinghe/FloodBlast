-- Wave 0/1: human-facing Master Ticket codes for EOC and relief linkage
ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS ticket_code VARCHAR(32);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tickets_ticket_code
  ON tickets(ticket_code)
  WHERE ticket_code IS NOT NULL;
