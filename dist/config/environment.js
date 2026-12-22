import dotenv from "dotenv";
dotenv.config();
export const environment = {
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    APP_NAME: process.env.APP_NAME,
    DATABASE: {
        HOST: process.env.DB_HOST,
        PORT: process.env.DB_PORT,
        NAME: process.env.DB_NAME,
        USER: process.env.DB_USER,
        PASSWORD: process.env.DB_PASSWORD,
    },
    SECURITY: {
        JWT_SECRET: process.env.JWT_SECRET,
        JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
    },
    CORS: {
        ORIGIN: process.env.CORS_ORIGIN,
    },
};
//# sourceMappingURL=environment.js.map