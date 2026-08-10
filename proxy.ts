import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

function equalSecret(actual: string, expected: string) {
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export function proxy(request: NextRequest) {
  const expectedPassword = process.env.WEDDINGOS_ACCESS_PASSWORD;
  const expectedUser = process.env.WEDDINGOS_ACCESS_USER || "wedding";

  if (!expectedPassword) {
    if (process.env.VERCEL) return new NextResponse("WeddingOS access password is not configured.", { status: 503 });
    return NextResponse.next();
  }

  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Basic ")) {
    try {
      const [user, ...passwordParts] = Buffer.from(authorization.slice(6), "base64").toString("utf8").split(":");
      const password = passwordParts.join(":");
      if (equalSecret(user, expectedUser) && equalSecret(password, expectedPassword)) return NextResponse.next();
    } catch {
      // Fall through to the authentication challenge.
    }
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="WeddingOS", charset="UTF-8"', "Cache-Control": "no-store" },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|og.png).*)"],
};
