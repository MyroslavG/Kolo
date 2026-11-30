import QRCode from "qrcode";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const rawDestination = request.nextUrl.searchParams.get("url");

  if (!rawDestination) {
    return new Response("Missing referral URL.", { status: 400 });
  }

  let destination: URL;

  try {
    destination = new URL(rawDestination);
  } catch {
    return new Response("Invalid referral URL.", { status: 400 });
  }

  const requestOrigin = request.nextUrl.origin;
  const isTrustedOrigin =
    destination.origin === requestOrigin ||
    destination.origin === "https://koloapp.ca";
  const source = destination.searchParams.get("utm_source");
  const isPartnerReferral =
    source === "partner" &&
    destination.pathname === "/" &&
    destination.searchParams.get("utm_medium") === "referral" &&
    Boolean(destination.searchParams.get("partner"));
  const isBusinessReferral =
    source === "business" &&
    /^\/business\/[^/]+$/.test(destination.pathname) &&
    destination.searchParams.get("utm_medium") === "referral" &&
    Boolean(destination.searchParams.get("partner"));

  if (!isTrustedOrigin || (!isPartnerReferral && !isBusinessReferral)) {
    return new Response("Unsupported referral URL.", { status: 400 });
  }

  const svg = await QRCode.toString(destination.toString(), {
    color: {
      dark: "#101826",
      light: "#ffffff",
    },
    errorCorrectionLevel: "M",
    margin: 1,
    type: "svg",
    width: 768,
  });

  return new Response(svg, {
    headers: {
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      "Content-Disposition": "inline",
      "Content-Type": "image/svg+xml; charset=utf-8",
    },
  });
}
