import express from "express";
import { getOwnerStoresWithRatings } from "../controllers/storeController.js";
import { authenticationJWT } from "../middleware/authMiddleware.js";

import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get(
  "/dashboard-stat",
  authenticationJWT,
  authorizeRoles("store_owner"),
  getOwnerStoresWithRatings,
);
export default router;
