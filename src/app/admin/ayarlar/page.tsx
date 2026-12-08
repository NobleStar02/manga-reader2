import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin-ops/settings-form";
import { updateSettings } from "@/lib/actions/admin-ops";
import { requirePermission } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Site ayarları" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Site ayarları" description="Değişiklikler tüm sitede hemen geçerli olur ve denetim kaydına yazılır." />
      <Suspense fallback={<p className="text-sm text-neutral-500">Yükleniyor…</p>}>
        <SettingsContent />
      </Suspense>
    </>
  );
}

async function SettingsContent() {
  await requirePermission("settings.manage", "/admin/ayarlar");
  const values = await getSettings();
  return (
    <Card className="max-w-2xl">
      <SettingsForm action={updateSettings} values={values} />
    </Card>
  );
}
