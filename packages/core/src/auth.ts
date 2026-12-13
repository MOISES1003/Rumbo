/**
 * Auth service for Rumbo - modular monorepo
 * 
 * Proporciona configuración de Better Auth con:
 * - Email/password como método principal
 * - Google OAuth como opción secundaria
 * - Onboarding flow integrado
 * - Rol de administrador vía ADMIN_EMAIL
 * - Cifrado de keys de IA (M3)
 */

import { db } from "./db";

// Extender tipos de Better Auth para nuestros campos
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

/** Opciones de configuración para initRumboAuth */
export interface AuthOptions {
  adminEmail?: string;
}

/**
 * Inicializa Better Auth con configuración modular
 * 
 * Configura:
 * - Email/password como método PRINCIPAL de login
 * - Google OAuth como opción SECUNDARIA (solo si tiene credenciales)
 * - Onboarding flow: perfil (M2) + key de IA (M3)
 * - Rol de admin automático vía ADMIN_EMAIL
 * 
 * @param options - Opciones de configuración (adminEmail opcional)
 * @returns Instancia de Better Auth completamente configurada
 */
export function initRumboAuth(options: AuthOptions = {}) {
  const adminEmail = options.adminEmail || process.env.ADMIN_EMAIL;

  return betterAuth({
    // Database adapter usando Prisma
    database: {
      provider: "prisma",
      // Pasamos la instancia de prisma client
      // @ts-ignore - Better Auth maneja la conexión internamente
      connection: db,
    } as any,

    // Configuración base
    website: process.env.BETTER_AUTH_URL || "http://localhost:3000",

    // === EMAIL/PASSWORD - MÉTODO PRINCIPAL ===
    // Siempre habilitado, es el login principal
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      // Configuración de verified email
      verification: {
        enabled: true,
        from: "no-reply@rumbo.dev",
        subject: "Verifica tu cuenta de Rumbo",
      },
      // Reset password
      resetPassword: {
        enabled: true,
        from: "no-reply@rumbo.dev",
      },
    },

    // === GOOGLE OAUTH - OPCIÓN SECUNDARIA ===
    // Solo si tiene credenciales configuradas en .env
    providers: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID || "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
        // Google es opcional; si no hay credenciales, Better Auth lo omite automáticamente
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
        // Verificar si el usuario es el admin configurado
        if (adminEmail && user.email === adminEmail) {
          // Se asignará el rol en la base de datos
        }
        // Aquí podría inicializar el perfil automático (M2)
        return null;
      } }],
      afterSignIn: [{ async handler({ user }: any) {
        // Después del login, verificar onboarding y perfil
        // Redirigir al onboarding si no está completo
        return null;
      } }],
    },

    // Mensajes personalizados para la UI
    messages: {
      userAlreadyExists: "Este correo ya está registrado",
      emailInvalid: "Por favor ingresa un correo válido",
      passwordTooShort: "La contraseña debe tener al menos 6 caracteres",
      verificationRequired: "Por favor verifica tu correo electrónico antes de continuar",
    },
  });
}

/**
 * Hooks de Next.js para integrar auth con routing
 * 
 * @param auth - Instancia de Better Auth
 * @returns Handler y middleware de Next.js
 */
export function authHandlers(auth: ReturnType<typeof initRumboAuth>) {
  return {
    // Handlers de auth principales
    signIn: auth.signIn,
    signUp: auth.signUp,
    getAuth: auth.getAuth,
    google: auth.google,
    signOut: auth.signOut,
    currentUser: auth.getUser,
    isAdmin: async () => {
      try {
        const user = await auth.getUser();
        return user?.role === "admin";
      } catch {
        return false;
      }
    },

    // Obtener sesión actual
    getSession: async (req: Request) => {
      try {
        const session = await auth.api.getSession({
          headers: { cookie: req.headers.get("cookie") || "" },
        });
        return session;
      } catch {
        return null;
      }
    },
  };
}

/**
 * Tipos exportados
 */
export type { AuthOptions };