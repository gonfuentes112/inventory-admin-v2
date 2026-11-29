import { NextRequest, NextResponse } from "next/server";
export function proxy(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const pathname = request.nextUrl.pathname;
  if (!token && pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (token && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Run the guard on every path EXCEPT those starting with
  // api, _next/static, _next/image or favicon.ico.
  //
  //   /            every path begins with a slash
  //   (?!a|b|c)    "what follows must not start with a, b or c"
  //   .*           then any characters
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
