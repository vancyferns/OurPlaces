/**
 * AppShell — client-side wrapper that provides:
 * - AuthProvider (user session context)
 * - Navigation bar (hidden on auth pages)
 *
 * Lives in the root layout so it wraps every route.
 */
"use client";

import { AuthProvider } from "@/contexts/auth-context";
import { SoundProvider } from "@/contexts/sound-context";
import { Nav } from "@/components/nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SoundProvider>
      <AuthProvider>
        <Nav />
        <div className="flex-1">{children}</div>
      </AuthProvider>
    </SoundProvider>
  );
}
