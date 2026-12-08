import { can, getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import AnnouncementBanner from "./AnnouncementBanner";
import MaintenanceScreen from "./MaintenanceScreen";

/** Duyuru şeridi (kök düzende <Suspense> içinde). */
export async function Announcement() {
  const { announcement } = await getSettings();
  if (!announcement.trim()) return null;
  return <AnnouncementBanner text={announcement.trim()} />;
}

/** Bakım modu: admin.access izni olmayanlara bakım sayfası (kök düzende <Suspense> içinde). */
export async function MaintenanceGate() {
  const settings = await getSettings();
  if (!settings.maintenanceMode) return null;
  const s = await getSession();
  if (s && can(s.user.role, "admin.access")) return null;
  return <MaintenanceScreen siteName={settings.siteName} signedIn={!!s} />;
}
