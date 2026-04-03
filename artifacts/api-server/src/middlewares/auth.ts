import { type Request, type Response, type NextFunction } from "express";

const PUBLIC_PATHS = ["/api/auth/login", "/api/auth/logout", "/api/auth/me", "/api/healthz"];

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (PUBLIC_PATHS.some((p) => req.path === p || req.path.startsWith(p))) {
    next();
    return;
  }
  if ((req.session as any)?.authenticated) {
    next();
    return;
  }
  res.status(401).json({ error: "Ikke autoriseret" });
}
