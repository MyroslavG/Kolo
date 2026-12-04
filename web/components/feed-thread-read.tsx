"use client";

import { useEffect } from "react";
import { recordFeedThreadRead } from "@/app/feed/actions";

export function FeedThreadRead({ postId, commentIds }: { postId: string; commentIds: string[] }) {
  const visibleComments = commentIds.join(",");
  useEffect(() => {
    if (visibleComments) {
      void recordFeedThreadRead(postId, visibleComments.split(","));
    }
  }, [postId, visibleComments]);
  return null;
}
