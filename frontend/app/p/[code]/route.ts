import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9_-]{32}$/.test(code)) {
    return new NextResponse(null, { status: 404 });
  }
  const token = Buffer.from(code, "base64url").toString("hex");
  const response = NextResponse.redirect(new URL("/presupuesto/" + token, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
