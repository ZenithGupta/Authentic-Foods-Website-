import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/app/astera-food-delivery-1536/api/auth/[...nextauth]/route";

/**
 * Guards admin API routes. Returns null if authenticated,
 * otherwise returns a 401 NextResponse to short-circuit with.
 */
export async function requireAdmin(): Promise<null | NextResponse> {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
