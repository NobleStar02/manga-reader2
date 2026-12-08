import { ReaderFallback } from "@/components/reader/ReaderFallback";

// Sonradan eklenen bölümler istek anında render edilir; params erişimini Suspense içine alır.
export default function Loading() {
  return <ReaderFallback title="Yükleniyor" />;
}
