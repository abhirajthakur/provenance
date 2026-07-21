import { performSearch as performSearchService } from "../services/search.service.js";
import { sendSuccess } from "../utils/api-response.js";

import type { SearchRequest } from "@provenance/shared";
import type { Request, Response } from "express";

export async function createSearch(req: Request, res: Response) {
  const input = req.body as SearchRequest;
  const result = await performSearchService(input);
  sendSuccess(res, result, 201, "Search completed");
}
