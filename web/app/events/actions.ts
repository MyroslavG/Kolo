"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { isRetentionId } from "../../../shared/retention";

export async function changeSavedEvent(formData: FormData) {
  const id = formData.get("eventId");
  const user = await getCurrentUser();
  if (!user || !isRetentionId(id)) return;
  const supabase = await createClient();
  const { error } = formData.get("intent") === "remove"
    ? await supabase.from("saved_events").delete().eq("content_item_id", id).eq("user_id", user.id)
    : await supabase.from("saved_events").upsert(
        { user_id: user.id, content_item_id: id },
        { onConflict: "user_id,content_item_id", ignoreDuplicates: true },
      );
  revalidatePath("/events");
  if (error) redirect("/events?error=save");
}
