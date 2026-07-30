"use client";

import { SessionProvider } from "next-auth/react";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider basePath="/astera-food-delivery-1536/api/auth">
      {children}
    </SessionProvider>
  );
}
