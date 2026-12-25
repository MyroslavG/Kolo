import Image from "next/image";

export function KoloLogo({ priority = false }: { priority?: boolean }) {
  return (
    <Image
      alt="Kolo"
      className="h-11 w-11 dark:brightness-0 dark:invert"
      height={44}
      priority={priority}
      src="/kolo.svg"
      width={44}
    />
  );
}
