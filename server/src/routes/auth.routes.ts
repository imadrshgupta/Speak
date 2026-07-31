import { Router } from "express";
import authController from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth.middleware";
import { uploadAvatar } from "../middleware/upload.middleware";


const router = Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/google", authController.googleLogin);
router.get("/profile", authenticate, authController.profile);
router.put("/profile", authenticate, authController.updateProfile);
router.put("/profile/photo", authenticate, uploadAvatar.single("avatar"), authController.updateProfilePhoto);
router.put("/change-password", authenticate, authController.changePassword);
router.post("/refresh-token", authController.refreshToken);
router.post("/logout", authController.logout);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);



export default router; 