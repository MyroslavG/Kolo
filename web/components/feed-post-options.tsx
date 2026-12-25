"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type FeedPostOptionsProps = {
  businesses: { id: string; name: string }[];
  request: boolean;
  postType: string;
  postTypePost: string;
  postTypeRequest: string;
  postAs: string;
  postAsMe: string;
  requestHint: string;
};

export function FeedPostOptions({
  businesses,
  request,
  postType,
  postTypePost,
  postTypeRequest,
  postAs,
  postAsMe,
  requestHint,
}: FeedPostOptionsProps) {
  const [kind, setKind] = useState(request ? "request" : "post");

  return (
    <>
      <div className={cn("grid min-w-0 gap-3", businesses.length > 0 && kind === "post" && "sm:grid-cols-2")}>
        <label className="grid min-w-0 gap-1 text-sm font-bold text-muted-foreground">
          <span>{postType}</span>
          <select
            className="h-12 w-full min-w-0 rounded-2xl border bg-muted/50 px-3 text-base font-semibold text-foreground"
            name="postKind"
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="post">{postTypePost}</option>
            <option value="request">{postTypeRequest}</option>
          </select>
        </label>
        {businesses.length > 0 && kind === "post" ? (
          <label className="grid min-w-0 gap-1 text-sm font-bold text-muted-foreground">
            <span>{postAs}</span>
            <select
              className="h-12 w-full min-w-0 rounded-2xl border bg-muted/50 px-3 text-base font-semibold text-foreground"
              name="businessId"
            >
              <option value="">{postAsMe}</option>
              {businesses.map((business) => (
                <option key={business.id} value={business.id}>
                  {business.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {kind === "request" ? (
        <p className="rounded-2xl bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">
          {requestHint}
        </p>
      ) : null}
    </>
  );
}
