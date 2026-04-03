import { Link, useLocation } from "wouter";
import { Activity, FileText, LogOut, NotebookPen, Calculator, Stethoscope } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarFooter,
} from "./ui/sidebar";
import { Button } from "./ui/button";

interface LayoutProps {
  children: React.ReactNode;
  onLogout?: () => void;
}

export function Layout({ children, onLogout }: LayoutProps) {
  const [location] = useLocation();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar className="border-r border-border bg-sidebar" collapsible="none">
          <SidebarHeader className="p-6">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-semibold text-sm tracking-tight text-foreground">SmartLeda</h2>
                <p className="text-xs text-muted-foreground">Dr. Khaleda</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 pb-2">
                Menu
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="px-3 gap-1">
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/notes"}
                      className="px-3 py-2.5 h-auto"
                    >
                      <Link href="/notes">
                        <NotebookPen className="w-4 h-4 mr-2" />
                        <span>Konsultationsnoter</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/"}
                      className="px-3 py-2.5 h-auto"
                    >
                      <Link href="/">
                        <FileText className="w-4 h-4 mr-2" />
                        <span>Attester</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/differentialdiagnose"}
                      className="px-3 py-2.5 h-auto"
                    >
                      <Link href="/differentialdiagnose">
                        <Stethoscope className="w-4 h-4 mr-2" />
                        <span>Differentialdiagnose</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/dosisberegner"}
                      className="px-3 py-2.5 h-auto"
                    >
                      <Link href="/dosisberegner">
                        <Calculator className="w-4 h-4 mr-2" />
                        <span>Dosisberegner</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-4">
            {onLogout && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onLogout}
                className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4" />
                Log ud
              </Button>
            )}
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <main className="flex-1 w-full overflow-y-auto">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
