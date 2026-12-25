-- Cada usuario tiene sus propios destinatarios: el mismo documento puede
-- estar en los contactos de varios usuarios.
CREATE TABLE user_payees (
    user_id BIGINT UNSIGNED NOT NULL,

    document VARCHAR(20) NOT NULL,

    name VARCHAR(120) NOT NULL,

    PRIMARY KEY (user_id, document),

    CONSTRAINT fk_payees_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Los usuarios que ya existen conservan los destinatarios que podían usar.
INSERT INTO user_payees (user_id, document, name)
SELECT users.id, payees.document, payees.name
FROM users
CROSS JOIN payees;

DROP TABLE payees;

RENAME TABLE user_payees TO payees;
