ALTER TABLE transfers
    ADD COLUMN idempotency_key VARCHAR(64) NULL,
    ADD CONSTRAINT uq_transfers_idempotency UNIQUE (account_id, idempotency_key);