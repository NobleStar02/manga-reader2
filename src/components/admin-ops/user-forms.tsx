"use client";
// Kullanıcı ayrıntı sayfasındaki formlar.
import { ActionForm, Field, SubmitButton, type FormAction } from "@/components/admin/ui";
import { inputClass } from "@/components/admin/styles";

const ROLES = [
  { value: "user", label: "Kullanıcı" },
  { value: "moderator", label: "Moderatör" },
  { value: "admin", label: "Yönetici" },
];

export function RoleForm({ action, userId, role, disabledReason }: { action: FormAction; userId: string; role: string; disabledReason?: string }) {
  return (
    <ActionForm action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="userId" value={userId} />
      <Field label="Rol" name="role" hint={disabledReason} className="min-w-48 flex-1">
        <select name="role" defaultValue={role} disabled={!!disabledReason} className={inputClass}>
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </Field>
      {disabledReason ? null : <SubmitButton pendingLabel="Güncelleniyor…">Rolü kaydet</SubmitButton>}
    </ActionForm>
  );
}

export function BanForm({ action, userId }: { action: FormAction; userId: string }) {
  return (
    <ActionForm action={action} className="space-y-3" resetOnSuccess>
      <input type="hidden" name="userId" value={userId} />
      <Field label="Gerekçe" name="reason" required hint="Kullanıcıya bildirimde gösterilir. En az 3, en fazla 500 karakter.">
        <textarea name="reason" required minLength={3} maxLength={500} rows={3} className={inputClass} />
      </Field>
      <Field label="Süre" name="duration">
        <select name="duration" defaultValue="7d" className={inputClass}>
          <option value="1d">1 gün</option>
          <option value="7d">7 gün</option>
          <option value="30d">30 gün</option>
          <option value="perm">Süresiz</option>
        </select>
      </Field>
      <p className="text-xs text-neutral-600 dark:text-neutral-400">Yasaklama kullanıcının tüm açık oturumlarını da kapatır.</p>
      <SubmitButton variant="danger" pendingLabel="Yasaklanıyor…">
        Yasakla
      </SubmitButton>
    </ActionForm>
  );
}
