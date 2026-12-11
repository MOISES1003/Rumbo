import { db } from "@rumbo/db";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { parseAuthEnvironment } from "@/auth-env";

const authEnvironment = parseAuthEnvironment(process.env);

export const auth = betterAuth({
  appName: "Rumbo",
  baseURL: authEnvironment.BETTER_AUTH_URL,
  secret: authEnvironment.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),
  user: {
    additionalFields: {
      role: {
        type: ["user", "admin"],
        required: false,
        defaultValue: "user",
        input: false,
      },
      status: {
        type: ["active", "suspended"],
        required: false,
        defaultValue: "active",
        input: false,
      },
      aiEnabled: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      onboardingComplete: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
    validateUserInfo: async ({ user }) => {
      if (!user.email) {
        return {
          error: "email_required",
          errorDescription: "La cuenta de Google debe tener un correo.",
        };
      }

      const existingUser = await db.user.findFirst({
        where: { email: { equals: user.email, mode: "insensitive" } },
        select: { status: true },
      });

      if (existingUser?.status === "suspended") {
        return {
          error: "account_suspended",
          errorDescription: "La cuenta está suspendida.",
        };
      }
    },
  },
  socialProviders: {
    google: {
      clientId: authEnvironment.GOOGLE_CLIENT_ID,
      clientSecret: authEnvironment.GOOGLE_CLIENT_SECRET,
      requireEmailVerification: true,
    },
  },
  advanced: {
    database: {
      generateId: "uuid",
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const adminEmail = authEnvironment.ADMIN_EMAIL?.toLowerCase();
          if (
            adminEmail &&
            user.email.toLowerCase() === adminEmail &&
            user.emailVerified
          ) {
            return { data: { role: "admin" } };
          }
          return { data: { role: "user" } };
        },
      },
    },
  },
});
