import express from "express";
import cors from "cors";
import helmet from "helmet";
import { environment } from "./config/environment";
import errorHandler from "./shared/middlewares/error-handler";
import authRoutes from "./modules/auth/auth.routes";
import accountRoutes from "./modules/accounts/accounts.routes";
import transfersRoutes from "./modules/transfers/transfers.routes";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: environment.CORS.ORIGIN,
    credentials: true,
  }),
);

app.use(express.json());

// llamado para comprobar que el api funciona
app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "OK",
      env: environment.NODE_ENV,
      app: environment.APP_NAME,
    });
  });

  
// rutas
app.use(authRoutes);
app.use(accountRoutes);
app.use(transfersRoutes);

// interceptor de errores globales
app.use(errorHandler);

export default app;