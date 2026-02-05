import express from "express";
import { validateAddressRouter } from "./routes/validateAddress.js";
import { errorHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use(validateAddressRouter);

  app.use(errorHandler);

  return app;
}
