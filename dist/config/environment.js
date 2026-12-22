"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.environment = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config();
const environmentSchema = zod_1.z.object({
    NODE_ENV: zod_1.z
        .enum(["development", "production", "test"])
        .default("development"),
    PORT: zod_1.z.coerce.number().default(3000),
    APP_NAME: zod_1.z.string().default("BancoXYZ"),
    DB_HOST: zod_1.z.string().min(1),
    DB_PORT: zod_1.z.coerce.number().default(3306),
    DB_NAME: zod_1.z.string().min(1),
    DB_USER: zod_1.z.string().min(1),
    DB_PASSWORD: zod_1.z.string().min(1),
    JWT_SECRET: zod_1.z.string().min(32),
    JWT_EXPIRES_IN: zod_1.z.string().default("900"),
    CORS_ORIGIN: zod_1.z.string().default("http://localhost:3000"),
});
const env = environmentSchema.parse(process.env);
exports.environment = {
    NODE_ENV: env.NODE_ENV,
    PORT: env.PORT,
    APP_NAME: env.APP_NAME,
    DATABASE: {
        HOST: env.DB_HOST,
        PORT: env.DB_PORT,
        NAME: env.DB_NAME,
        USER: env.DB_USER,
        PASSWORD: env.DB_PASSWORD,
    },
    SECURITY: {
        JWT_SECRET: env.JWT_SECRET,
        JWT_EXPIRES_IN: env.JWT_EXPIRES_IN,
    },
    CORS: {
        ORIGIN: env.CORS_ORIGIN,
    },
};
//# sourceMappingURL=environment.js.map