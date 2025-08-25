import express from "express";
import { authenticationJWT } from "../middleware/authMiddleware.js";

import { authorizeRoles } from "../middleware/roleMiddleware.js";
import {
  addUser,
  getUsers,
  getStores,
  getDashboardStats,
} from "../controllers/adminController.js";

const router = express.Router();

router.post("/add-user", authenticationJWT, authorizeRoles("admin"), addUser);

router.get("/get-store", authenticationJWT, authorizeRoles("admin"), getStores);

router.get("/get-user", authenticationJWT, authorizeRoles("admin"), getUsers);

router.get(
  "/dashboard-stat",
  authenticationJWT,
  authorizeRoles("admin"),
  getDashboardStats,
);

export default router;
