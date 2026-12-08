// Kullanıcı avatarı: görsel yoksa adın baş harfi gösterilir.
export default function Avatar({ name, image, size = 32, className = "" }: { name: string; image: string | null; size?: number; className?: string }) {
  const initial = (name.trim()[0] ?? "?").toLocaleUpperCase("tr-TR");
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 rounded-full object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-amber-200 font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }}
    >
      {initial}
    </span>
  );
}
