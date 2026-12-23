// imports library
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { environment } from "./config/environment";
import errorHandler from "./shared/middlewares/error-handler";
import authRoutes from "./modules/auth/auth.routes";

const app = express();

app.use(helmet());

app.use(cors({
    origin: environment.CORS.ORIGIN,
    credentials: true,
}));

app.use(express.json());
app.use(authRoutes); 

// health check
app.get("/health", (_req, res) => {
    res.json({
        status: 'OK',
        env: environment.NODE_ENV,
        app: environment.APP_NAME
    });
});

app.use(errorHandler);
export default app;
