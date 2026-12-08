import { PageSkeleton } from "@/components/account/PageHeader";

// Hesap sayfaları arası gezinmede her sayfanın kendi yükleme sınırı olur (oturum okuması bunun içinde).
export default function Loading() {
  return <PageSkeleton />;
}
