import { Request, Response, NextFunction } from "express";

// In .env set:
// ACCESS_TOKEN=your-secret-token
// or JWT_SECRET if you extend to real JWT later

const ACCESS_TOKEN = process.env.ACCESS_TOKEN;

if (!ACCESS_TOKEN) {
  console.warn(
    "⚠️  ACCESS_TOKEN missing in .env. Add ACCESS_TOKEN=your-token"
  );
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers["authorization"];

    // Validation 1: Missing header
    if (!authHeader) {
      return res.status(401).json({
        error: "Missing Authorization header. Use: Authorization: Bearer <token>"
      });
    }

    // Validation 2: Format must be "Bearer token"
    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({
        error: "Invalid Authorization format. Expected: Bearer <token>"
      });
    }

    // Validation 3: Token must match the configured backend token
    if (token !== ACCESS_TOKEN) {
      return res.status(403).json({
        error: "Invalid or expired access token."
      });
    }

    next();
  } catch (err) {
    return res.status(500).json({ error: "Authentication middleware failed." });
  }
}
