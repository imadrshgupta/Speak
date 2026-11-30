import jwt from "jsonwebtoken";
import crypto from "crypto";

export const generateAccessToken = (userId: string) => {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET!,
        {
            expiresIn: "15m"
        }
    );
};

export const generateRefreshToken = (userId: string) => {
    return jwt.sign(
        {
            id: userId,
            // Unique per-token ID. JWT `iat` only has second granularity, so two
            // tokens issued in the same second (register + immediate login,
            // double-tap login, etc.) would otherwise be byte-identical and
            // collide with the UNIQUE constraint on refresh_tokens.token.
            jti: crypto.randomUUID(),
        },
        process.env.JWT_REFRESH_SECRET!,
        { expiresIn: "30d" }
    );
}

export const verifyRefreshToken = (
    token: string
) => {
    return jwt.verify(
        token,
        process.env.JWT_REFRESH_SECRET!
    );
};

export const verifyAccessToken = (
    token: string
) => {
    return jwt.verify(
        token,
        process.env.JWT_SECRET!
    );
};