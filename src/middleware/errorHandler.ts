import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "invalid_request",
      message: "Request validation failed",
      details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
    });
  }

  const anyErr = err as any;
  const status = typeof anyErr?.status === "number" ? anyErr.status : 500;

  return res.status(status).json({
    error: status === 500 ? "internal_error" : "request_error",
    message: anyErr?.message || "Unexpected error"
  });
}
