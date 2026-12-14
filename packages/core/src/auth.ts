export type UserRole = "user" | "admin";
export type AccountStatus = "active" | "suspended";

export interface AuthIdentity {
  email: string;
  emailVerified: boolean;
  role: UserRole;
  status: AccountStatus;
}

export function resolveUserRole(email: string, emailVerified: boolean, adminEmail: string | undefined): UserRole {
  if (emailVerified && adminEmail && email.trim().toLowerCase() === adminEmail.trim().toLowerCase()) {
    return "admin";
  }
  return "user";
}

export function canAccessAccount(identity: Pick<AuthIdentity, "status">): boolean {
  return identity.status === "active";
}
