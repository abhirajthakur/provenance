import { searchRequestSchema } from "@provenance/shared";
import { Router } from "express";
import { createSearch } from "../controllers/search.controller.js";
import { validate } from "../middlewares/validate.js";

const searchRouter: Router = Router();

searchRouter.post("/", validate(searchRequestSchema), createSearch);

export default searchRouter;
