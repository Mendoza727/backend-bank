CREATE TABLE transfers (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    account_id BIGINT UNSIGNED NOT NULL,

    value DECIMAL(14, 2) NOT NULL,

    currency CHAR(3) NOT NULL,

    payee_document VARCHAR(20) NOT NULL,

    payee_name VARCHAR(120) NOT NULL,

    transfer_date DATE NOT NULL,

    status VARCHAR(20) NOT NULL,

    created_at TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_transfers_account
        FOREIGN KEY (account_id)
        REFERENCES accounts(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_transfers_currency
        FOREIGN KEY (currency)
        REFERENCES currencies(code)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT chk_transfers_value
        CHECK (value > 0),

    CONSTRAINT chk_transfers_status
        CHECK (status IN ('scheduled', 'completed', 'failed')),

    INDEX idx_transfers_account (account_id),
    INDEX idx_transfers_date (transfer_date),
    INDEX idx_transfers_status (status),
    INDEX idx_transfers_currency (currency)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;