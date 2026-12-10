// App chrome shared by every signed-in business route group: org context,
// sidebar (desktop), header + bottom nav (mobile). Navigation is filtered by
// the org's enabled modules and the user's auth role.
import OwnerSidebar from "@/components/owner-sidebar";
import MobileHeader from "@/components/mobile-header";
import MobileBottomNav from "@/components/mobile-bottom-nav";
import { OrgProvider } from "@/components/org-provider";
import { businessTheme } from "@/lib/color";
import WelcomeTour from "@/components/help/welcome-tour";
import OfflineProvider from "@/components/offline/offline-provider";
import ConnectionStatus from "@/components/offline/connection-status";
import type { CurrencyCode, ModuleId, UserRole, VerticalType } from "@/types/database";

interface Props {
  children:     React.ReactNode;
  userName:     string;
  orgId:        string | null;
  orgName:      string;
  orgLogo?:     string | null;
  /** The business's own color: the app takes it (buttons, side menu); null keeps ventti's palette. */
  brandColor?:  string | null;
  currency:     CurrencyCode;
  exchangeRate: number;
  vertical:     VerticalType;
  modules:      ModuleId[];
  role:         UserRole;
  topBar?:      React.ReactNode; // e.g. the active staff member bar
  banner?:      React.ReactNode; // e.g. trial days left (owner)
}

export default function AppShell({
  children, userName, orgId, orgName, orgLogo, brandColor, currency, exchangeRate, vertical, modules, role, topBar, banner,
}: Props) {
  const theme = businessTheme(brandColor);
  return (
    <OrgProvider
      orgId={orgId}
      currency={currency}
      exchangeRate={exchangeRate}
      orgName={orgName}
      vertical={vertical}
      modules={modules}
    >
      {/* The business's color for the whole page (portals included). Values come from businessTheme: validated hex. */}
      {theme && (
        <style>{`:root{--primary:${theme.primary};--ring:${theme.primary};--sidebar-primary:${theme.primary};--app-sidebar:${theme.sidebar};--app-highlight:${theme.highlight}}.dark{--primary:${theme.primaryDark};--ring:${theme.primaryDark};--sidebar-primary:${theme.primaryDark}}`}</style>
      )}
      <OfflineProvider orgId={role === "owner" ? orgId : null}>
      <div className="min-h-screen bg-background">
        <OwnerSidebar userName={userName} orgName={orgName} orgLogo={orgLogo} modules={modules} role={role} />
        <div className="lg:pl-56">
          <MobileHeader userName={userName} orgName={orgName} orgLogo={orgLogo} modules={modules} role={role} />
          {banner}
          {topBar}
          {role === "owner" && <ConnectionStatus />}
          <main className="p-4 sm:p-6 pb-24 lg:pb-8 min-h-screen">
            {children}
          </main>
        </div>
        <MobileBottomNav modules={modules} role={role} />
        {role === "owner" && <WelcomeTour auto audience="owner" vertical={vertical === "restaurante" ? "restaurante" : vertical === "retail" ? "retail" : "colectivo"} />}
      </div>
      </OfflineProvider>
    </OrgProvider>
  );
}
