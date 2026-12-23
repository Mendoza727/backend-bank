import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { environment } from "../../config/environment";
import AppError from "../errors/app-error";

function readWebToken(token: string): string {
  try {
    const payload = jwt.verify(
      token,
      environment.SECURITY.JWT_SECRET,
    );

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      !payload.sub
    ) {
      throw new AppError("Token inválido", 401);
    }

    return payload.sub;
  } catch {
    throw new AppError("Token inválido o expirado", 401);
  }
}

const checkToken: RequestHandler = (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    throw new AppError("Token no proporcionado", 401);
  }

  const token = authorization.split(" ")[1];

  if (!token) {
    throw new AppError("Token inválido", 401);
  }

  res.locals.userId = readWebToken(token);

  next();
};

export default checkToken;