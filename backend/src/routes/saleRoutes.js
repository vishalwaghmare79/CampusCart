import express from "express";
import {
  cancelHandover,
  completeHandover,
  getSellerSales,
  setPickup,
} from "../controllers/saleController.js";
import { requireSignIn } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.use(requireSignIn);
router.get("/", getSellerSales);
router.put("/:id/pickup", setPickup);
router.post("/:id/complete", completeHandover);
router.post("/:id/cancel", cancelHandover);

export const saleRoutes = router;
