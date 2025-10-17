import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { storage } from "./storage";
import type { User } from "@shared/schema";

// Configure passport local strategy
passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      const user = await storage.getUserByUsername(username);
      
      if (!user) {
        return done(null, false, { message: "Usuario o contraseña incorrectos" });
      }

      // In production, passwords should be hashed with bcrypt
      // For demo purposes, we're doing direct comparison
      if (user.password !== password) {
        return done(null, false, { message: "Usuario o contraseña incorrectos" });
      }

      // Check if user is active
      if (user.isActive !== 1) {
        return done(null, false, { message: "Usuario inactivo" });
      }

      return done(null, user);
    } catch (error) {
      return done(error);
    }
  })
);

// Serialize user to session
passport.serializeUser((user: Express.User, done) => {
  done(null, (user as User).id);
});

// Deserialize user from session
passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await storage.getUser(id);
    done(null, user);
  } catch (error) {
    done(error);
  }
});

// Middleware to check if user is authenticated
export function isAuthenticated(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "No autorizado" });
}

// Middleware to check if user is super admin
export function isSuperAdmin(req: any, res: any, next: any) {
  if (req.isAuthenticated() && (req.user as User).role === "superadmin") {
    return next();
  }
  res.status(403).json({ message: "Acceso denegado - solo super administradores" });
}

// Middleware to check if user is therapist
export function isTherapist(req: any, res: any, next: any) {
  if (req.isAuthenticated() && (req.user as User).role === "therapist") {
    return next();
  }
  res.status(403).json({ message: "Acceso denegado - solo terapeutas" });
}

export default passport;
