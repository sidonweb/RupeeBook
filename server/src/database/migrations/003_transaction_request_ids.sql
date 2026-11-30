-- Idempotency key for saves. The client gets one with each preview and sends it
-- on confirm; a second confirm with the same key returns the first transaction
-- instead of writing another (double taps, retries after a dropped connection).
ALTER TABLE transactions ADD COLUMN request_id TEXT;

CREATE UNIQUE INDEX idx_transactions_request_id ON transactions (request_id) WHERE request_id IS NOT NULL;
