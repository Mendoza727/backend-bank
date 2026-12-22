CREATE TABLE accounts (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    user_id BIGINT UNSIGNED NOT NULL UNIQUE,

    currency CHAR(3) NOT NULL,

    balance DECIMAL(14, 2) NOT NULL DEFAULT 0.00,

    updated_at TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_accounts_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_accounts_currency
        FOREIGN KEY (currency)
        REFERENCES currencies(code)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT chk_accounts_balance
        CHECK (balance >= 0)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;