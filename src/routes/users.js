import express from "express";
import {
  changePassword,
  getStores,
  rateStore,
} from "../controllers/userController.js";
import { authenticationJWT } from "../middleware/authMiddleware.js";

import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.patch(
  "/edit-password-user",
  authenticationJWT,
  authorizeRoles("user"),
  changePassword,
);

router.patch(
  "/edit-password-owner",
  authenticationJWT,
  authorizeRoles("store_owner"),
  changePassword,
);

router.get("/get-stores", authenticationJWT, authorizeRoles("user"), getStores);
router.post(
  "/rate-store/:storeId",
  authenticationJWT,
  authorizeRoles("user"),
  rateStore,
);

export default router;
