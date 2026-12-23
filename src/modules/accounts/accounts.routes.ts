import { Router } from "express";
import accountsController from "./accounts.controller";
import checkToken from "../../shared/middlewares/authenticate";

const accountRouter = Router();

accountRouter.get("/balance", checkToken, accountsController.getAccount);

export default accountRouter;


