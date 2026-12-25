import { registerPlugin, type PermissionState } from "@capacitor/core";
import type { Sms } from "./readBankSms";

type Permissions = { sms: PermissionState };

/** Android only. See BankSmsPlugin.java. */
export const BankSmsPlugin = registerPlugin<{
  checkPermissions(): Promise<Permissions>;
  requestPermissions(): Promise<Permissions>;
  getMessages(options: { since: number }): Promise<{ messages: Sms[] }>;
  openSettings(): Promise<void>;
}>("BankSms");
