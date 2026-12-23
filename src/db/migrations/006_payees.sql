CREATE TABLE payees (
    document VARCHAR(20) NOT NULL PRIMARY KEY,

    name VARCHAR(120) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO payees (document, name) VALUES
    ('900000001', 'Carlos Andrés Rodríguez'),
    ('900000002', 'María Fernanda Torres'),
    ('1000000001', 'Juan Sebastián Martínez');