/**
 * Auth options for Rumbo - modular monorepo
 * 
 * Configura Better Auth con email/password principal y Google secundario.
 * 
 * NOTA: Better Auth gestiona la sesión y el flujo de auth en el servidor.
 * Los handlers se usan en routes y middleware de Next.js.
 */
import { BetterAuth } from "better-auth";
import { db } from "../packages/core/src/db";

// Extender tipos de Better Auth
declare module "better-auth" {
  interface User {
    role: "user" | "admin";
    status: "active" | "suspended";
  }
  interface Session {
    user: User & {
      id: string;
      email: string;
      name?: string;
      image?: string;
    };
  }
}

export const authOptions = {
  // Database adapter - se configura con la URL de DATABASE_URL
  database: {
    provider: "prisma" as const,
  } as any,

  website: process.env.BETTER_AUTH_URL || "http://localhost:3000",

  // Email/password SIEMPRE habilitado - este es el login principal
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    // Configuración de verified email
    verification: {
      enabled: true,
      from: "no-reply@rumbo.dev",
    },
    // Reset password
    resetPassword: {
      enabled: true,
      from: "no-reply@rumbo.dev",
    },
  },

  // Google OAuth - opción secundaria, solo si tiene credenciales
  providers: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    },
  },

  // Configuración de sesión
  session: {
    strategy: "database" as const,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60, // 30 días
      path: "/",
    },
  },

  // Configuración de usuario
  user: {
    additionalFields: [],
  },

  // Hooks para flujo de onboarding
  hooks: {
    afterCreateUser: [{ async handler({ user }: any) {
      // Aquí podría inicializar el perfil y verificar si es admin
      // El rol admin se asigna basándose en ADMIN_EMAIL
      return null;
    } }],
    afterSignIn: [{ async handler({ user }: any) {
      // Después del login, verificar onboarding y perfil
      return null;
    } }],
  },

  // Mensajes personalizados para la UI
  messages: {
    userAlreadyExists: "Este correo ya está registrado",
    emailInvalid: "Por favor ingresa un correo válido",
    passwordTooShort: "La contraseña debe tener al menos 6 caracteres",
  },
};

export type = authOptions;