import { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError";

/**
 * Global error handling middleware.
 *
 * - AppError: returns the custom status code and message
 * - Sequelize validation / unique constraint errors: extracts the meaningful message
 * - Everything else: returns 500 with the actual error message (safe for dev)
 */
export const errorMiddleware = (
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    console.error(`[ERROR] ${err.name}: ${err.message}`, err.stack);

    // Handle known custom errors
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
    }

    // Handle Sequelize errors (validation, unique constraint, etc.)
    if ((err as any).name?.startsWith("Sequelize")) {
        const sequelizeError = err as any;
        let message = "Database error";

        if (sequelizeError.name === "SequelizeUniqueConstraintError") {
            const field = sequelizeError.fields
                ? Object.keys(sequelizeError.fields).join(", ")
                : "field";
            message = `${field} already exists`;
        } else if (sequelizeError.name === "SequelizeValidationError") {
            message = sequelizeError.errors
                ?.map((e: any) => e.message)
                .join("; ") || "Validation error";
        } else if (sequelizeError.name === "SequelizeForeignKeyConstraintError") {
            message = "Referenced record not found";
        } else {
            message = sequelizeError.message || "Database error";
        }

        return res.status(400).json({
            success: false,
            message,
        });
    }

    // Handle multer upload errors (file too large, unexpected file, etc.)
    if (err.name === "MulterError") {
        let message = "Upload failed";
        if ((err as any).code === "LIMIT_FILE_SIZE") {
            message = "File too large. Maximum allowed size is 5MB.";
        }
        return res.status(400).json({
            success: false,
            message,
        });
    }

    // Handle Joi validation errors (in case one slips through)
    if ((err as any).isJoi) {
        return res.status(400).json({
            success: false,
            message: (err as any).details?.[0]?.message || "Validation error",
        });
    }

    // Handle JWT errors
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token",
        });
    }

    // Fallback: return the actual error message (helpful during development)
    return res.status(500).json({
        success: false,
        message: err.message || "Internal Server Error",
    });
};