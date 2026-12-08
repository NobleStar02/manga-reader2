import "server-only";
import { db, schema } from "@/db";

export async function audit(
  actorId: string | null,
  action: string,
  target: { type?: string; id?: string | number } = {},
  meta: Record<string, unknown> = {},
) {
  await db.insert(schema.auditLog).values({
    actorId,
    action,
    targetType: target.type ?? "",
    targetId: target.id === undefined ? "" : String(target.id),
    meta: JSON.stringify(meta),
  });
}
