import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import bcrypt from "bcryptjs";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { environment } from "../src/config/environment";
import authRepository from "../src/modules/auth/auth.repository";
import authService from "../src/modules/auth/auth.service";
import { request } from "./helpers/http";

const user = {
  id: 7,
  name: "Ana",
  email: "ana@test.com",
  password_hash: bcrypt.hashSync("Clave123!", 4),
};

const invalidCredentials = { status: 401, message: "Credenciales inválidas" };

afterEach(() => mock.restoreAll());

describe("authService.login", () => {
  it("devuelve el token y el usuario sin el hash", async () => {
    mock.method(authRepository, "findUserByEmail", async () => user);

    const result = await authService.login(user.email, "Clave123!");

    assert.deepEqual(result.user, { id: 7, name: "Ana", email: user.email });
    assert.deepEqual(Object.keys(result).sort(), ["token", "user"]);
  });

  it("firma un token con el id como texto y la duración en segundos", async () => {
    mock.method(authRepository, "findUserByEmail", async () => user);

    const { token } = await authService.login(user.email, "Clave123!");
    const payload = jwt.verify(
      token,
      environment.SECURITY.JWT_SECRET,
    ) as JwtPayload;

    assert.equal(payload.sub, "7");
    assert.equal(payload.exp! - payload.iat!, 3600);
  });

  it("responde igual si falla el correo o la contraseña", async () => {
    mock.method(authRepository, "findUserByEmail", async (email: string) =>
      email === user.email ? user : null,
    );

    await assert.rejects(
      authService.login("otro@test.com", "Clave123!"),
      invalidCredentials,
    );
    await assert.rejects(
      authService.login(user.email, "incorrecta"),
      invalidCredentials,
    );
  });
});

describe("POST /login", () => {
  it("normaliza el correo antes de buscarlo", async () => {
    const find = mock.method(authRepository, "findUserByEmail", async () => user);

    const response = await request("/login", {
      method: "POST",
      body: { email: "  Ana@Test.com ", password: "Clave123!" },
    });

    assert.equal(response.status, 200);
    assert.deepEqual(find.mock.calls[0]?.arguments, ["ana@test.com"]);
  });

  it("rechaza datos inválidos con 400 sin consultar la base", async () => {
    const find = mock.method(authRepository, "findUserByEmail", async () => user);

    for (const body of [
      { email: "no-es-correo", password: "x" },
      { email: user.email, password: "" },
      {},
    ]) {
      const response = await request("/login", { method: "POST", body });
      assert.equal(response.status, 400);
    }

    assert.equal(find.mock.callCount(), 0);
  });
});
