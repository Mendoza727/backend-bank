import app from "@/app";
import { environment } from "@/config/environment";
const server = app.listen(environment.PORT, () => {
    console.log(`${environment.APP_NAME} is running on port ${environment.PORT} in ${environment.NODE_ENV} mode`);
});
process.on("SIGINT", () => {
    server.close(() => {
        console.log("Server is shutting down");
        process.exit(0);
    });
});
//# sourceMappingURL=server.js.map