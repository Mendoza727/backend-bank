"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const environment_1 = require("./config/environment");
const server = app_1.default.listen(environment_1.environment.PORT, () => {
    console.log(`${environment_1.environment.APP_NAME} is running on port ${environment_1.environment.PORT} in ${environment_1.environment.NODE_ENV} mode`);
});
process.on("SIGINT", () => {
    server.close(() => {
        console.log("Server is shutting down");
        process.exit(0);
    });
});
//# sourceMappingURL=server.js.map