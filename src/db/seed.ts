import bcrypt from "bcryptjs";
import type { ResultSetHeader } from "mysql2";
import { environment } from "../config/environment";
import authRepository from "../modules/auth/auth.repository";
import { db } from "./pool";

const TEST_USER = {
  name: "Usuario de Prueba",
  email: "prueba@bancoxyz.com",
  password: "Prueba123!",
  currency: "COP",
  balance: "1000000.00",
};

const TEST_PAYEES = [
  { document: "900000001", name: "Carlos Andrés Rodríguez" },
  { document: "900000002", name: "María Fernanda Torres" },
  { document: "1000000001", name: "Juan Sebastián Martínez" },
];

async function createTestUser(): Promise<void> {
  // La clave de prueba es pública: no debe existir en producción.
  if (environment.NODE_ENV === "production") {
    throw new Error("El seed no se puede ejecutar en producción");
  }

  if (await authRepository.findUserByEmail(TEST_USER.email)) {
    console.log(`El usuario ${TEST_USER.email} ya existe`);
    return;
  }

  const passwordHash = await bcrypt.hash(TEST_USER.password, 10);
  const connection = await db.getConnection();

  try {
    // Usuario, cuenta y destinatarios se guardan juntos, o no se guarda nada.
    await connection.beginTransaction();

    const user = await connection.execute<ResultSetHeader>(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [TEST_USER.name, TEST_USER.email, passwordHash],
    );

    await connection.execute(
      "INSERT INTO accounts (user_id, currency, balance) VALUES (?, ?, ?)",
      [user.insertId, TEST_USER.currency, TEST_USER.balance],
    );

    for (const payee of TEST_PAYEES) {
      await connection.execute(
        "INSERT INTO payees (user_id, document, name) VALUES (?, ?, ?)",
        [user.insertId, payee.document, payee.name],
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  console.log(`Usuario creado: ${TEST_USER.email}`);
}

createTestUser()
  .catch((error: unknown) => {
    console.error("No se pudo crear el usuario de prueba:", error);
    process.exitCode = 1;
  })
  .finally(() => db.close());
