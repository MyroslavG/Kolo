"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type CommunityDialogProps = {
  trigger: ReactElement;
  title: string;
  description?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  action?: (data: FormData) => Promise<void>;
};

export function CommunityDialog({
  trigger,
  title,
  description,
  children,
  defaultOpen = false,
  action,
}: CommunityDialogProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="max-h-[90dvh] w-[calc(100%-1.5rem)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-[1.75rem] border-0 bg-card p-0 shadow-2xl [&>button:last-child]:grid [&>button:last-child]:size-10 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-white/10 [&>button:last-child]:text-white [&>button:last-child]:opacity-100 [&>button:last-child:hover]:bg-white/20"
      >
        <div className="bg-[#211529] py-5 pl-5 pr-16 text-white sm:pl-6">
          <DialogTitle className="line-clamp-3 text-2xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]">
            {title}
          </DialogTitle>
          <DialogDescription className={description ? "mt-1 text-white/75 [overflow-wrap:anywhere]" : "sr-only"}>
            {description ?? title}
          </DialogDescription>
        </div>
        <div className="min-h-0 min-w-0 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {action ? (
            <form
              action={async (data) => {
                await action(data);
                setOpen(false);
              }}
              className="grid min-w-0 grid-cols-1 gap-4"
            >
              {children}
            </form>
          ) : children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
