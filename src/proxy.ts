import { NextResponse } from "next/server";
import { auth } from "@/auth";

/**
 * Optimistic check before the page renders: anonymous visitors of private
 * pages are sent to /login right away. It only looks at the session cookie;
 * pages and Server Actions still verify access themselves (see
 * requireUserId), because proxy matchers are easy to get wrong.
 */
export const proxy = auth((request) => {
  if (!request.auth) {
    const loginUrl = new URL("/login", request.nextUrl);
    loginUrl.searchParams.set(
      "callbackUrl",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(loginUrl);
  }
});

export const config = {
  matcher: ["/lists/:path*", "/santa/:path*", "/account"],
};
