import { getAppSettings } from "@rumbo/core";
import { db } from "@rumbo/db";

export function loadAppSettings() {
  return getAppSettings({
    list: () => db.appSetting.findMany({ select: { key: true, value: true } }),
  });
}
