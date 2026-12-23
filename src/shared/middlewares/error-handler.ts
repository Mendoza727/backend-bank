import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import AppError from "../errors/app-error";

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.status).json({
      status: "error",
      message: error.message,
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      status: "error",
      message: "Datos inválidos",
    });
    return;
  }

  if (error.type === "entity.parse.failed") {
    res.status(400).json({
      status: "error",
      message: "JSON mal formado",
    });
    return;
  }

  console.error(error);

  res.status(500).json({
    status: "error",
    message: "Ocurrió un error, por favor intenta de nuevo",
  });
};

export default errorHandler;