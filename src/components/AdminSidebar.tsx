import { Users, Package, UserPlus, LogOut, Warehouse, ShoppingCart, Truck } from "lucide-react";
import { NavLink } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useRole } from "@/hooks/useRole";
import { useStaffRole } from "@/hooks/useStaffRole";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";

export function AdminSidebar() {
  const { isAdmin } = useRole();
  const { canManageStaff } = useStaffRole();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { state } = useSidebar();

  const getNavCls = ({ isActive }: { isActive: boolean }) =>
    isActive 
      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground";

  // Show "Add Staff Members" only to admin and full_access staff
  const showAddStaff = isAdmin || canManageStaff;

  const handleSignOut = async () => {
    await signOut();
    navigate("/admin/login");
  };

  const isCollapsed = state === "collapsed";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex flex-row items-center justify-between p-2 border-b">
        {!isCollapsed && <span className="font-semibold text-sm px-2">Admin Panel</span>}
        <SidebarTrigger className={isCollapsed ? "mx-auto" : ""} />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/admin/dashboard" end className={getNavCls}>
                    <Users className="h-4 w-4" />
                    <span>Suppliers</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/admin/warehouses" className={getNavCls}>
                    <Warehouse className="h-4 w-4" />
                    <span>Warehouses</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/admin/shopify-orders" className={getNavCls}>
                    <ShoppingCart className="h-4 w-4" />
                    <span>Shopify Orders</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/admin/shopify-fulfillments" className={getNavCls}>
                    <Truck className="h-4 w-4" />
                    <span>Fulfillments</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {showAddStaff && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink to="/admin/staff-members" className={getNavCls}>
                      <UserPlus className="h-4 w-4" />
                      <span>Staff Members</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2 border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
