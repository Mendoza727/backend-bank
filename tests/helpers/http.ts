import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";
import app from "../../src/app";
import { environment } from "../../src/config/environment";

interface RequestOptions {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: unknown;
}

// Levanta la API en un puerto libre, hace una petición y la apaga.
export async function request(path: string, options: RequestOptions = {}) {
  const server = app.listen(0);

  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address() as AddressInfo;

    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: options.method ?? "GET",
      headers: { "Content-Type": "application/json", ...options.headers },
      body:
        options.body === undefined || typeof options.body === "string"
          ? options.body
          : JSON.stringify(options.body),
    });

    return { status: response.status, body: await response.json() };
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

export function bearer(
  payload: object = { sub: "1" },
  secret = environment.SECURITY.JWT_SECRET,
  expiresIn = 60,
) {
  return { Authorization: `Bearer ${jwt.sign(payload, secret, { expiresIn })}` };
}
