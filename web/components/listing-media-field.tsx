"use client";

import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, ImagePlus, RotateCcw, Star } from "lucide-react";

import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Leave room for text fields and multipart headers under the 6 MB Server Action limit.
const maxPhotoBytes = 6 * 1024 * 1024 - 64 * 1024;
const photoTypes = "image/png,image/jpeg,image/webp,image/gif";

type ListingMediaFieldProps = {
  hint: string;
  id: string;
  label: string;
  locale: Locale;
  current: string[];
  logo?: boolean;
};

export function ListingMediaField({
  hint,
  id,
  label,
  locale,
  current,
  logo = false,
}: ListingMediaFieldProps) {
  const uk = locale === "uk";
  const input = useRef<HTMLInputElement>(null);
  const [selection, setSelection] = useState<{ url: string; size: number }[]>([]);
  const [cover, setCover] = useState(0);
  const accept = logo ? photoTypes + ",image/svg+xml" : photoTypes;
  const selected = selection.length > 0;
  const images = selected ? selection.map((photo) => photo.url) : current;
  const tooLarge = selection.reduce((sum, photo) => sum + photo.size, 0) > maxPhotoBytes;

  useEffect(() => {
    return () => selection.forEach((photo) => URL.revokeObjectURL(photo.url));
  }, [selection]);

  // Let native form validation focus this control instead of submitting a request
  // too large for the server action. The visible alert also describes the limit.
  useEffect(() => {
    input.current?.setCustomValidity(tooLarge ? hint : "");
  }, [tooLarge, hint]);

  function resetSelection() {
    if (input.current) input.current.value = "";
    setSelection([]);
    setCover(0);
    input.current?.focus();
  }

  const pick = logo
    ? (images.length ? (uk ? "Змінити логотип" : "Change logo") : (uk ? "Вибрати логотип" : "Choose logo"))
    : (uk ? "Вибрати фото" : "Choose photos");
  const reset = logo ? (uk ? "Скасувати вибір" : "Undo selection") : current.length
    ? (uk ? "Залишити поточні" : "Keep originals")
    : (uk ? "Очистити" : "Clear selection");

  return (
    <fieldset className={cn(
      "min-w-0 rounded-3xl bg-[#f1ebf6] p-4 text-[#211529] dark:bg-[#33243f] dark:text-white",
      logo && "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-y-0",
    )}>
      <legend className="sr-only">{label}</legend>
      {logo ? (
        <div className="row-span-2 grid size-16 place-items-center overflow-hidden rounded-2xl bg-white ring-1 ring-black/5 sm:size-20">
          {images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={images[0]} alt={label} className="size-full object-contain" />
          ) : (
            <ImageIcon className="size-7 text-[#665372]" aria-hidden />
          )}
        </div>
      ) : null}
      <div className={cn("flex flex-wrap items-center justify-between gap-2", logo && "col-start-2 row-start-1 self-end")}>
        <span className="text-base font-extrabold">{label}{images.length > 1 ? ` · ${images.length}` : ""}</span>
        {selected ? (
          <button type="button" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-bold hover:underline" onClick={resetSelection}>
            <RotateCcw className="size-4" />{reset}
          </button>
        ) : null}
      </div>
      {!logo && images.length ? (
        <div className="mt-3 flex min-w-0 snap-x gap-2 overflow-x-auto pb-2">
          {images.map((url, index) => {
            const thumbnail = (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={`${label} ${index + 1}`} className="rounded-2xl bg-white h-24 w-32 object-cover" />
            );
            return selected && images.length > 1 ? (
              <button
                key={url}
                type="button"
                className="relative shrink-0 snap-start rounded-2xl p-1 focus-visible:outline-offset-[-2px] aria-pressed:bg-[#ffd54d]"
                aria-pressed={cover === index}
                aria-label={uk ? `Обрати фото ${index + 1} обкладинкою` : `Use photo ${index + 1} as cover`}
                onClick={() => setCover(index)}
              >
                {thumbnail}
                {cover === index ? (
                  <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-[#ffd54d] px-2 py-1 text-xs font-bold text-[#211529]">
                    <Star className="size-3 fill-current" />{uk ? "Обкладинка" : "Cover"}
                  </span>
                ) : null}
              </button>
            ) : <div className="shrink-0" key={url}>{thumbnail}</div>;
          })}
        </div>
      ) : null}
      <label htmlFor={id} className={cn(
        "relative flex min-h-11 cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-center text-sm font-bold focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
        logo
          ? "col-span-2 row-start-3 rounded-full bg-[#211529] text-white hover:bg-[#41284f] sm:col-span-1 sm:col-start-3 sm:row-span-2 sm:row-start-1 dark:bg-[#ffd54d] dark:text-[#211529] dark:hover:bg-[#ffe384]"
          : "mt-3 min-h-12 rounded-2xl border border-dashed border-current/30 bg-card/60 hover:bg-card",
      )}>
        <ImagePlus className="size-5 shrink-0" />
        {pick}
        <input
          aria-label={pick}
          ref={input}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          name={logo ? "logoFile" : "imageFile"}
          id={id}
          accept={accept}
          aria-describedby={tooLarge ? `${id}-error` : `${id}-hint`}
          aria-invalid={tooLarge}
          multiple={!logo}
          type="file"
          onChange={(event) => {
            const next = Array.from(event.currentTarget.files ?? []);
            setSelection(next.map((file) => ({ url: URL.createObjectURL(file), size: file.size })));
            setCover(0);
          }}
        />
      </label>
      <p className={cn("text-xs leading-5 opacity-80", logo ? "col-start-2 row-start-2 self-start" : "mt-2")} id={`${id}-hint`}>{hint}</p>
      {selected && current.length > 0 && !logo ? (
        <p className="mt-1 text-sm font-bold">
          {uk ? "Нові фото замінять усі попередні після збереження." : "Saving will replace all the original photos."}
        </p>
      ) : null}
      {selection.length > 1 ? (
        <p className="mt-1 text-sm">{uk ? "Натисніть на фото, щоб зробити його обкладинкою." : "Select a photo to make it the cover."}</p>
      ) : null}
      {tooLarge ? (
        <p id={`${id}-error`} role="alert" className="col-span-full mt-2 text-sm font-bold text-destructive">
          {uk ? "Виберіть менші файли. Разом фото мають займати менше ніж 6 МБ." : "Choose smaller files. Keep the combined size under 6 MB."}
        </p>
      ) : null}
      {!logo ? <input type="hidden" name="coverIndex" value={cover} /> : null}
    </fieldset>
  );
}

// The upload action uses the first photo as the public cover.
export function prepareListingPhotos(data: FormData) {
  if (!data.has("coverIndex")) return;
  const files = data.getAll("imageFile");
  const cover = Number(data.get("coverIndex"));
  data.delete("coverIndex");
  if (cover > 0 && files[cover]) {
    const [first] = files.splice(cover, 1);
    data.delete("imageFile");
    for (const file of [first, ...files]) data.append("imageFile", file);
  }
}
