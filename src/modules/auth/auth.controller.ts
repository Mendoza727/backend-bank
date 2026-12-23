import { Request, Response } from "express";
import loginSchema from "./auth.schema";
import authService from "./auth.service";

async function login(req: Request, res: Response) {
    const { email, password } = loginSchema.parse(req.body);

    // llamamos al servicio
    const result = await authService.login(
        email,
        password
    );

    // si todo esta bien retornamos 
    res.json(result);
}

export default {
    login
}