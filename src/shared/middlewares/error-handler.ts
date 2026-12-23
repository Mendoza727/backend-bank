import type { ErrorRequestHandler } from "express";
import AppError from "../errors/app-error";

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.status).json({
      status: "ERROR",
      message: error.message,
    });
    return;
  }

  console.error(error);
  res.status(500).json({
    status: "ERROR",
    message: "Ocurrio un error, por favor intenta de nuevo"
  });
};

export default errorHandler;
