import type { ReactNode } from "react";

type InfoPageHeaderProps = {
  title: string;
  intro: string;
  children?: ReactNode;
};

export function InfoPageHeader({ title, intro, children }: InfoPageHeaderProps) {
  return (
    <header className="min-w-0 rounded-[1.75rem] bg-[#f1ebf6] px-5 py-6 text-[#211529] sm:px-9 sm:py-8 lg:px-12 lg:py-10 dark:bg-[#33243f] dark:text-white">
      <h1 className="text-balance text-[clamp(1.625rem,8.5vw,2.125rem)] sm:text-[clamp(2.125rem,5.3vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.05em] [overflow-wrap:anywhere]">
        {title}
      </h1>
      <p className="mt-4 max-w-3xl text-base font-medium leading-6 text-[#57465f] sm:text-lg sm:leading-7 dark:text-white/80">
        {intro}
      </p>
      {children}
    </header>
  );
}
