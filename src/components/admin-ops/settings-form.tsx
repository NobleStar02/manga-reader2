"use client";
// Site ayarları formu.
import { useState } from "react";
import { ActionForm, Alert, Checkbox, Field, SubmitButton, type FormAction } from "@/components/admin/ui";
import { inputClass } from "@/components/admin/styles";

export type SettingsValues = {
  siteName: string;
  announcement: string;
  registrationOpen: boolean;
  commentsEnabled: boolean;
  maintenanceMode: boolean;
  maxUploadMb: number;
};

export function SettingsForm({ action, values }: { action: FormAction; values: SettingsValues }) {
  const [maintenance, setMaintenance] = useState(values.maintenanceMode);
  return (
    <ActionForm action={action} className="space-y-5">
      <Field label="Site adı" name="siteName" required>
        <input name="siteName" required maxLength={80} defaultValue={values.siteName} className={inputClass} />
      </Field>
      <Field label="Duyuru" name="announcement" hint="Boş bırakılırsa duyuru şeridi gösterilmez. En fazla 500 karakter.">
        <textarea name="announcement" rows={3} maxLength={500} defaultValue={values.announcement} className={inputClass} />
      </Field>
      <Field label="En büyük yükleme boyutu (MB)" name="maxUploadMb" required hint="Tek dosya için sınır, 1–200 MB.">
        <input name="maxUploadMb" type="number" inputMode="numeric" required min={1} max={200} step={1} defaultValue={values.maxUploadMb} className={`${inputClass} max-w-40`} />
      </Field>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium text-neutral-800 dark:text-neutral-200">Seçenekler</legend>
        <div>
          <Checkbox name="registrationOpen" label="Yeni kayıtlar açık" defaultChecked={values.registrationOpen} />
        </div>
        <div>
          <Checkbox name="commentsEnabled" label="Yorumlar açık" defaultChecked={values.commentsEnabled} />
        </div>
        <div>
          <Checkbox
            name="maintenanceMode"
            label="Bakım modu"
            aria-describedby="maintenance-warning"
            checked={maintenance}
            onChange={(e) => setMaintenance(e.currentTarget.checked)}
          />
        </div>
      </fieldset>
      <div id="maintenance-warning">
        {maintenance ? (
          <Alert tone="error">
            Bakım modu açıkken yönetici ve moderatörler dışındaki herkes yalnızca bakım sayfasını görür. Giriş sayfaları açık kalır.
          </Alert>
        ) : (
          <p className="text-xs text-neutral-600 dark:text-neutral-400">
            Bakım modu açılırsa yönetici ve moderatörler dışındaki ziyaretçiler siteyi kullanamaz.
          </p>
        )}
      </div>
      <SubmitButton>Ayarları kaydet</SubmitButton>
    </ActionForm>
  );
}
