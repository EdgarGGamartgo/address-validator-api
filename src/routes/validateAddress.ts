import { Router } from "express";
import { z } from "zod";
import { validateAddress } from "../services/validateAddressService.js";

const bodySchema = z.object({
  address: z.string().min(1, "address is required").max(500, "address too long")
});

export const validateAddressRouter = Router();

validateAddressRouter.post("/validate-address", async (req, res, next) => {
  try {
    const body = bodySchema.parse(req.body);
    const result = await validateAddress(body.address);
    res.json(result);
  } catch (e) {
    next(e);
  }
});
