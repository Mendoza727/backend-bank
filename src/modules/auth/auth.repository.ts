import { db } from "../../db/pool";

interface User {
  id: number
  name: string;
  email: string;
  password_hash: string;
}

async function findUserByEmail(email: string): Promise<User | null> {
  const rows = await db.query<User[]>(
    `
            SELECT 
                id, 
                name, 
                email, 
                password_hash
            FROM users
            WHERE email = ?
            LIMIT 1
        `,
    [email],
  );

  return rows[0] ?? null;
}

export default {
    findUserByEmail
};