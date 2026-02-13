import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { WarehouseSidebar } from "@/components/WarehouseSidebar";

interface WarehouseLayoutProps {
  children: React.ReactNode;
}

export function WarehouseLayout({ children }: WarehouseLayoutProps) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <WarehouseSidebar />
        <SidebarInset className="flex-1">
          <main className="flex-1">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
