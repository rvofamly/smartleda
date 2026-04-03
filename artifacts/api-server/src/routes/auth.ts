import { Router, type IRouter } from "express";

const router: IRouter = Router();

const USERNAME = "Khaleda";
const PASSWORD = "rasmuserdejlig";

router.post("/auth/login", (req, res): void => {
  const { username, password } = req.body ?? {};
  if (username?.toLowerCase() === USERNAME.toLowerCase() && password === PASSWORD) {
    (req.session as any).authenticated = true;
    res.json({ ok: true });
  } else {
    res.status(401).json({ error: "Forkert brugernavn eller adgangskode" });
  }
});

router.post("/auth/logout", (req, res): void => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

router.get("/auth/me", (req, res): void => {
  if ((req.session as any).authenticated) {
    res.json({ authenticated: true, username: USERNAME });
  } else {
    res.status(401).json({ authenticated: false });
  }
});

export default router;
