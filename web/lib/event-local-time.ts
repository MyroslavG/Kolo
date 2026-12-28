import { getCity } from "@/lib/data";

const timeZones: Record<string, string> = {
  BC: "America/Vancouver",
  AB: "America/Edmonton",
  SK: "America/Regina",
  MB: "America/Winnipeg",
  NB: "America/Moncton",
  NS: "America/Halifax",
  PE: "America/Halifax",
  NL: "America/St_Johns",
};

export function getEventTimeZone(slug: string) {
  return timeZones[getCity(slug)?.province ?? ""] ?? "America/Toronto";
}
