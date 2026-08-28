import type { ReactNode } from "react";

import AppHeader from "@/components/app/AppHeader";
import LandscapeGuard from "@/components/app/LandscapeGuard";
import { TeamProvider } from "@/components/app/TeamContext";
import AuthGuard from "@/components/auth/AuthGuard";
import AppShell from "@/components/ui/AppShell";

type AppLayoutProps = {
  children: ReactNode;
};

export default function AppLayout({
  children,
}: AppLayoutProps) {
  return (
    <AuthGuard>
      <TeamProvider>
        <LandscapeGuard>
          <AppShell>
            <div className="space-y-4">
              <AppHeader />
              {children}
            </div>
          </AppShell>
        </LandscapeGuard>
      </TeamProvider>
    </AuthGuard>
  );
}
