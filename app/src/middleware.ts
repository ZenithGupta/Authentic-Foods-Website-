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
      signIn: "/astera-food-delivery-1536/admin/login",
    },
  }
);

export const config = {
  matcher: [
    "/astera-food-delivery-1536/admin",
    "/astera-food-delivery-1536/admin/((?!login).*)",
    "/astera-food-delivery-1536/api/admin",
    "/astera-food-delivery-1536/api/admin/((?!login).*)",
  ],
};
