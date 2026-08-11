import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/mgmt-panel-8472/login",
    },
  }
);

export const config = {
  matcher: [
    "/mgmt-panel-8472",
    "/mgmt-panel-8472/((?!login).*)",
    "/api/admin",
    "/api/admin/((?!login).*)",
  ],
};
