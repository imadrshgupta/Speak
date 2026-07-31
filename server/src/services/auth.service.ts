import User from "../models/user.model";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, } from "../utils/jwt";
import { comparePassword, hashPassword } from "../utils/password";
import { LoginUserDto, RegisterUserDto, GoogleLoginDto } from "../types/auth.types";
import AppError from "../utils/AppError";
import { HTTP_STATUS } from "../constants/httpStatus";
import RefreshToken from "../models/refreshToken.model";
import PasswordResetToken from "../models/passwordResetToken";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import path from "path";
import fs from "fs";

class AuthService {
    async registerUser(data: RegisterUserDto) {
        const { name, email, password, level, goal } = data;

        //check if email already exists
        const existingUser = await User.findOne({
            where: { email },
        });

        if (existingUser) {
            throw new AppError(
                "Email already exists",
                HTTP_STATUS.CONFLICT
            );
        }
        //hashed password
        const hashedPassword = await hashPassword(password);

        //Create user
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            level,
            goal,
        });

        //generate jwt
        const userId = user.getDataValue("id");
        const accessToken = generateAccessToken(userId);
        const refreshToken = generateRefreshToken(userId);

        // Persist the refresh token (consistent with login & Google login)
        await RefreshToken.create({
            user_id: userId,
            token: refreshToken,
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        });

        const userData = user.toJSON();

        delete userData.password;

        //Return response
        return {
            user: userData,
            accessToken,
            refreshToken,
        };
    }

    /**
     * Log in (or auto-register) a user via a Google ID token.
     *
     * The `credential` is the JWT returned by Google Identity Services.
     * It is verified against the configured GOOGLE_CLIENT_ID; if the
     * email is not registered yet, a user is created on the fly with
     * a random (unusable) password so the NOT NULL constraint holds.
     */
    async googleLogin(data: GoogleLoginDto) {
        const googleClientId = process.env.GOOGLE_CLIENT_ID;

        if (!googleClientId) {
            throw new AppError(
                "Google login is not configured on the server",
                HTTP_STATUS.SERVICE_UNAVAILABLE
            );
        }

        // Verify the ID token signature + audience (free, server-side).
        // A failed verification surfaces as a clean 401, never a 500.
        let payload;
        try {
            const client = new OAuth2Client(googleClientId);
            const ticket = await client.verifyIdToken({
                idToken: data.credential,
                audience: googleClientId,
            });
            payload = ticket.getPayload();
        } catch (error) {
            console.error("[GoogleLogin] Token verification failed:", error);
            throw new AppError(
                "Invalid Google credential",
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        // Only trust accounts with a verified email address
        if (!payload?.email || !payload.email_verified) {
            throw new AppError(
                "Invalid Google account",
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        let user = await User.findOne({
            where: { email: payload.email },
        });

        // Auto-register new Google users (password is random & unusable).
        // If two requests race to create the same email, re-fetch instead.
        if (!user) {
            const randomPassword = crypto.randomBytes(24).toString("hex");
            const hashedPassword = await hashPassword(randomPassword);

            try {
                user = await User.create({
                    name: payload.name || payload.email.split("@")[0],
                    email: payload.email,
                    password: hashedPassword,
                    level: "BEGINNER",
                    goal: "General Fluency",
                });
            } catch (err: any) {
                if (err?.name === "SequelizeUniqueConstraintError") {
                    user = await User.findOne({
                        where: { email: payload.email },
                    });
                    if (!user) throw err;
                } else {
                    throw err;
                }
            }
        }

        const userId = user.getDataValue("id");
        const accessToken = generateAccessToken(userId);
        const refreshToken = generateRefreshToken(userId);

        await RefreshToken.create({
            user_id: userId,
            token: refreshToken,
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        });

        const userData = user.toJSON();
        delete userData.password;

        return {
            user: userData,
            accessToken,
            refreshToken,
        };
    }

    async loginUser(data: LoginUserDto) {
        const { email, password } = data;

        const user = await User.findOne({
            where: { email }
        })

        if (user == null) {
            throw new AppError(
                "Invalid email or password",
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        const isPasswordCorrect = await comparePassword(
            password,
            user.getDataValue("password")
        );

        if (!isPasswordCorrect) {
            throw new AppError(
                "Invalid email or password",
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        const userId = user.getDataValue("id");
        const accessToken = generateAccessToken(userId);
        const refreshToken = generateRefreshToken(userId);

        await RefreshToken.create({
            user_id: userId,
            token: refreshToken,
            expires_at: new Date(
                Date.now() + 30 * 24 * 60 * 60 * 1000
            )
        })

        const userData = user.toJSON();
        delete userData.password;

        return {
            user: userData,
            accessToken,
            refreshToken,
        };
    }

    async updateProfile(userId: string, data: any) {

        const user = await User.findByPk(userId);
        if (!user) {
            throw new AppError(
                "user not found",
                HTTP_STATUS.NOT_FOUND
            )
        }

        await user.update(data);

        const userData = user.toJSON();

        delete userData.password;

        return userData;

    }

    async updateProfilePhoto(userId: string, filename: string) {
        const user = await User.findByPk(userId);
        if (!user) {
            throw new AppError("User not found", HTTP_STATUS.NOT_FOUND);
        }

        const avatarUrl = `/uploads/avatars/${filename}`;

        // Delete the previous avatar file (if it was locally hosted) to avoid orphans
        const oldAvatar: string | null = user.getDataValue("avatar");
        if (oldAvatar && oldAvatar.startsWith("/uploads/")) {
            const oldPath = path.join(process.cwd(), oldAvatar);
            fs.unlink(oldPath, () => { /* ignore missing files */ });
        }

        await user.update({ avatar: avatarUrl });

        const userData = user.toJSON();
        delete userData.password;

        return userData;
    }

    async changePassword(
        userId: string,
        currentPassword: string | number,
        newPassword: string | number
    ) {
        const user = await User.findByPk(userId);
        if (!user) {
            throw new AppError(
                "User not found",
                HTTP_STATUS.NOT_FOUND
            );
        }
        const isPasswordCorrect = await comparePassword(
            currentPassword,
            user.getDataValue("password")
        );
        if (!isPasswordCorrect) {
            throw new AppError(
                "Invalid current password",
                HTTP_STATUS.BAD_REQUEST
            )
        }

        if (String(currentPassword) === String(newPassword)) {
            throw new AppError(
                "New password cannot be same as current password",
                HTTP_STATUS.BAD_REQUEST
            );
        }
        const hashedPassword = await hashPassword(newPassword);

        await user.update({
            password: hashedPassword
        })
        return {
            message: "Password changed successfully"
        };
    }

    async refreshToken(
        refreshToken: string
    ) {
        const decoded = verifyRefreshToken(
            refreshToken
        ) as { id: string };

        const storedToken = await RefreshToken.findOne({
            where: {
                token: refreshToken,
                is_revoked: false
            }
        });

        if (!storedToken) {
            throw new AppError(
                "Invalid or revoked refresh token",
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        const user = await User.findByPk(decoded.id);

        if (!user) {
            throw new AppError(
                "User not found",
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        const accessToken = generateAccessToken(decoded.id);

        return {
            accessToken
        };
    }

    async logout(refreshToken: string) {

        const storedToken = await RefreshToken.findOne({
            where: {
                token: refreshToken
            }
        });

        if (!storedToken) {
            throw new AppError(
                "Refresh token not found",
                HTTP_STATUS.NOT_FOUND
            );
        }

        await storedToken.update({
            is_revoked: true
        });

        return {
            message: "Logged out successfully"
        };
    }

    async forgotPassword(email: string) {

        const user = await User.findOne({
            where: { email },
        });

        if (!user) {
            throw new AppError(
                "User not found",
                HTTP_STATUS.NOT_FOUND
            );
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        await PasswordResetToken.create({
            user_id: user.getDataValue("id"),
            token: resetToken,
            expires_at: new Date(
                Date.now() + 15 * 60 * 1000
            ), // 15 minutes
        });

        return {
            resetToken,
        };
    }

    async resetPassword(
        token: string,
        password: string | number
    ) {

        const resetRecord =
            await PasswordResetToken.findOne({
                where: {
                    token,
                    used: false,
                },
            });

        if (!resetRecord) {
            throw new AppError(
                "Invalid reset token",
                HTTP_STATUS.BAD_REQUEST
            );
        }

        if (
            new Date() >
            resetRecord.getDataValue("expires_at")
        ) {
            throw new AppError(
                "Reset token expired",
                HTTP_STATUS.BAD_REQUEST
            );
        }

        const user = await User.findByPk(
            resetRecord.getDataValue("user_id")
        );

        if (!user) {
            throw new AppError(
                "User not found",
                HTTP_STATUS.NOT_FOUND
            );
        }

        const hashedPassword =
            await hashPassword(password);

        await user.update({
            password: hashedPassword,
        });

        await resetRecord.update({
            used: true,
        });

        return {
            message:
                "Password reset successfully",
        };
    }
}


export default new AuthService();