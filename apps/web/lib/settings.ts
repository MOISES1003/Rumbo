import { db } from "@rumbo/db";
import type { SettingsRepository } from "@rumbo/core";

export function createSettingsRepository(): SettingsRepository & {
  getAuditLogs(): Promise<any[]>;
  getUsers(): Promise<any[]>;
  setUserStatus(userId: string, status: string, adminId: string): Promise<boolean>;
} {
  return {
    async get(key: string): Promise<unknown | null> {
      const setting = await db.appSetting.findUnique({ where: { key } });
      return setting ? setting.value : null;
    },
    async getAll(): Promise<Record<string, unknown>> {
      const settings = await db.appSetting.findMany();
      const map: Record<string, unknown> = {};
      for (const s of settings) {
        map[s.key] = s.value;
      }
      return map;
    },
    async set(key: string, value: unknown, adminId: string): Promise<void> {
      const existing = await db.appSetting.findUnique({ where: { key } });
      const oldValue = existing ? existing.value : null;

      await db.appSetting.upsert({
        where: { key },
        create: { key, value: value as any },
        update: { value: value as any },
      });

      await db.adminAuditLog.create({
        data: {
          adminId,
          action: "UPDATE_SETTING",
          target: key,
          oldValue: oldValue as any,
          newValue: value as any,
        },
      });
    },
    async getAuditLogs() {
      return db.adminAuditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { admin: { select: { name: true, email: true } } },
      });
    },
    async getUsers() {
      return db.user.findMany({
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
      });
    },
    async setUserStatus(userId: string, status: string, adminId: string): Promise<boolean> {
      const targetUser = await db.user.findUnique({ where: { id: userId } });
      if (!targetUser || targetUser.role === "admin") return false; // Prevent modifying admin status or self

      const updated = await db.user.update({
        where: { id: userId },
        data: { status },
      });

      await db.adminAuditLog.create({
        data: {
          adminId,
          action: "SET_USER_STATUS",
          target: userId,
          oldValue: { status: targetUser.status },
          newValue: { status },
        },
      });

      return Boolean(updated);
    },
  };
}
