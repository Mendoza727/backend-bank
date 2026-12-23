import AppError from "../../shared/errors/app-error";
import authRepository from "./auth.repository";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { environment } from "../../config/environment";

async function login(email: string, password: string) {
  const existUser = await authRepository.findUserByEmail(email);

  if (!existUser) throw new AppError("Credenciales inválidas", 401);

  const passwordIsValid = await bcrypt.compare(
    password,
    existUser.password_hash,
  );

  if (!passwordIsValid) throw new AppError("Credenciales inválidas", 401);

  const token = jwt.sign(
    {
        sub: existUser.id.toString()
    },
    environment.SECURITY.JWT_SECRET,
    {
        expiresIn: environment.SECURITY.JWT_EXPIRES_IN
    }
  )

  return {
    token,
    user: {
        id: existUser.id,
        name: existUser.name,
        email: existUser.email
    }
  };
}

export default {
    login,
};
