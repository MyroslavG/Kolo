import { authReturnPath } from "@/lib/auth-return";
import { NextResponse } from "next/server";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const callback = new URL(request.url);
  // Next dev may normalize 127.0.0.1 to localhost, which loses the PKCE cookie.
  const host = request.headers.get("host");
  if (process.env.NODE_ENV === "development" && host && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)) {
    callback.host = host;
  }
  const { searchParams, origin } = callback;
  const code = searchParams.get("code");
  const next = authReturnPath(searchParams.get("next"));
  const retry = encodeURIComponent(next);

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(
      `${origin}/auth/error?message=supabase-not-configured&next=${retry}`,
    );
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${next}`);
      }

      if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}`);
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/error?message=auth-code-error&next=${retry}`);
}
