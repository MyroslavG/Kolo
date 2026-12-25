import type { ReactNode } from "react";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type DashboardDialogProps = {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  busy?: boolean;
  size?: "sm" | "md" | "lg";
};

const widths = {
  sm: "sm:max-w-xl",
  md: "sm:max-w-2xl",
  lg: "sm:max-w-3xl",
};

export function DashboardDialog({
  title,
  description,
  children,
  footer,
  busy = false,
  size = "md",
}: DashboardDialogProps) {
  return (
    <DialogContent
      closeDisabled={busy}
      onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
      onInteractOutside={(event) => { if (busy) event.preventDefault(); }}
      className={cn(
        "max-h-[90dvh] w-[calc(100%-1.5rem)] grid-cols-[minmax(0,1fr)] gap-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[1.75rem] border-0 bg-card p-0 shadow-2xl [&>button:last-child]:grid [&>button:last-child]:size-10 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-white/10 [&>button:last-child]:text-white [&>button:last-child]:opacity-100",
        footer && "grid-rows-[auto_minmax(0,1fr)_auto]",
        busy && "[&>button:last-child]:opacity-50",
        widths[size],
      )}
    >
      <DialogHeader className="bg-[#211529] py-5 pl-5 pr-16 text-left text-white">
        <DialogTitle className="text-2xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]">
          {title}
        </DialogTitle>
        <DialogDescription className={description ? "text-white/75" : "sr-only"}>
          {description ?? title}
        </DialogDescription>
      </DialogHeader>
      <div className="min-h-0 min-w-0 overflow-y-auto overscroll-contain p-5 sm:p-6 [&_input]:min-w-0 [&_input]:rounded-xl [&_input]:text-base [&_textarea]:rounded-xl [&_textarea]:text-base [&_select]:min-w-0 [&_select]:text-base">
        {children}
      </div>
      {footer ? (
        <div className="min-w-0 border-t border-foreground/10 bg-card px-4 py-3 sm:px-6">
          {footer}
        </div>
      ) : null}
    </DialogContent>
  );
}
