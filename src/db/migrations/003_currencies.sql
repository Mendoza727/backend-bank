CREATE TABLE currencies (
    code CHAR(3) NOT NULL PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    decimal_places TINYINT UNSIGNED NOT NULL DEFAULT 2,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_currencies_code
        CHECK (code REGEXP '^[A-Z]{3}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO currencies (code, name, decimal_places)
VALUES
    ('COP', 'Peso colombiano', 2),
    ('USD', 'Dólar estadounidense', 2),
    ('BRL', 'Real brasileño', 2);