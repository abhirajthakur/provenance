import { badRequest } from "../utils/api-error.js";

import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

type RequestPart = "body" | "query" | "params";

export const validate = (schema: ZodType, part: RequestPart = "body") => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[part]);

    if (!result.success) {
      throw badRequest("Validation failed", result.error.issues);
    }

    const parsed = result.data;

    if (part !== "body") {
      Object.defineProperty(req, part, {
        value: parsed,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    } else {
      req.body = parsed;
    }

    next();
  };
};
