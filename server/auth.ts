import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { storage } from "./storage";
import type { User } from "@shared/schema";
import bcrypt from "bcryptjs";

// Configure passport local strategy
passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      console.log(`🔐 Login attempt for: ${username}`);
      
      // Try to find user by username first
      let user = await storage.getUserByUsername(username);
      
      // If not found, try by email
      if (!user) {
        console.log(`   Not found by username, trying by email...`);
        user = await storage.getUserByEmail(username);
      }
      
      if (!user) {
        console.log(`❌ User not found by username or email: ${username}`);
        return done(null, false, { message: "Usuario o contraseña incorrectos" });
      }

      console.log(`   User found: ${user.username} (${user.id})`);
      console.log(`   Password in DB starts with: ${user.password.substring(0, 7)}...`);
      
      let isPasswordValid = false;
      
      // Check if password is hashed (bcrypt hashes start with $2a$, $2b$, or $2y$)
      const isHashed = user.password.startsWith('$2a$') || 
                       user.password.startsWith('$2b$') || 
                       user.password.startsWith('$2y$');
      
      if (isHashed) {
        console.log(`   Password is hashed, using bcrypt.compare...`);
        isPasswordValid = await bcrypt.compare(password, user.password);
      } else {
        console.log(`   Password is plain text (legacy), using direct comparison...`);
        isPasswordValid = user.password === password;
        
        // If login successful with plain text, hash it for next time
        if (isPasswordValid) {
          console.log(`   ⚡ Auto-upgrading plain text password to bcrypt hash...`);
          const hashedPassword = await bcrypt.hash(password, 10);
          await storage.updateUser(user.id, { password: hashedPassword });
          console.log(`   ✅ Password upgraded successfully`);
        }
      }
      
      console.log(`   Password valid: ${isPasswordValid ? '✅' : '❌'}`);
      
      if (!isPasswordValid) {
        return done(null, false, { message: "Usuario o contraseña incorrectos" });
      }

      // Check if user is active
      if (user.isActive !== 1) {
        console.log(`❌ User inactive: ${username}`);
        return done(null, false, { message: "Usuario inactivo" });
      }

      console.log(`✅ Login successful for ${username}`);
      return done(null, user);
    } catch (error) {
      console.error(`❌ Login error:`, error);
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
