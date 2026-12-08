import type { ActionResult } from "@/lib/actions/account";
import Alert from "./Alert";

export default function ActionMessage({ result, className = "" }: { result: ActionResult | null; className?: string }) {
  if (!result) return null;
  if (!result.ok) return <Alert tone="error" className={className}>{result.error ?? "İşlem başarısız."}</Alert>;
  if (!result.message) return null;
  return <Alert tone="success" className={className}>{result.message}</Alert>;
}
