import { Router } from "express";

import checkToken from "../../shared/middlewares/authenticate";
import transfersController from "./transfers.controller";

const transfersRoutes = Router();

transfersRoutes.post("/transfer", checkToken, transfersController.transfer);

export default transfersRoutes;