/* eslint-disable @next/next/no-img-element -- kullanıcı avatarları küçük ve harici/medya kaynaklı olabilir */
export function Avatar({ name, image, size = 32 }: { name: string; image: string | null; size?: number }) {
  if (image) {
    return (
      <img
        src={image}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        className="shrink-0 rounded-full bg-neutral-200 object-cover dark:bg-neutral-800"
        style={{ width: size, height: size }}
      />
    );
  }
  const initial = (name.trim()[0] ?? "?").toLocaleUpperCase("tr");
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-neutral-300 text-sm font-semibold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200"
      style={{ width: size, height: size }}
    >
      {initial}
    </span>
  );
}
