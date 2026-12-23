import app from "./app";
import { environment } from "./config/environment";
import transfersService from "./modules/transfers/transfers.service";

const ONE_MINUTE = 60_000;

async function runScheduledTransfers() {
  try {
    await transfersService.processDueTransfers();
  } catch (error) {
    console.error("No se pudieron procesar las agendadas:", error);
  } finally {
    setTimeout(runScheduledTransfers, ONE_MINUTE);
  }
}

runScheduledTransfers();

const server = app.listen(environment.PORT, () => {
  console.log(
    `${environment.APP_NAME} is running on port ${environment.PORT} in ${environment.NODE_ENV} mode`,
  );
});

process.on("SIGINT", () => {
  server.close(() => {
    console.log("Server is shutting down");
    process.exit(0);
  });
});