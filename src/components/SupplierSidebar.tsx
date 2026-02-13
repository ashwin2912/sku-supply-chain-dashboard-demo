import {
  Building2,
  DollarSign,
  Users,
  Settings,
  Shield,
  Umbrella,
  Handshake,
  LogOut,
  User,
  Package,
  Plus,
  FileText,
  LayoutDashboard,
  TrendingUp,
  ShieldCheck,
  Warehouse,
  Truck,
} from "lucide-react";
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
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";

const onboardingSections = [
  { id: "company-profile", title: "Company Profile & Legal", icon: Building2 },
  { id: "financial-tax", title: "Financial & Tax Details", icon: DollarSign },
  {
    id: "ownership-disclosures",
    title: "Ownership & Disclosures",
    icon: Users,
  },
  {
    id: "quality-operations",
    title: "Quality, Operations & Trade",
    icon: Settings,
  },
  { id: "compliance-esg", title: "Compliance, ESG & Safety", icon: Shield },
  { id: "insurance", title: "Insurance", icon: Umbrella },
  { id: "agreements-pricing", title: "Agreements & Pricing", icon: Handshake },
];

export function SupplierSidebar() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { state } = useSidebar();

  const getNavCls = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground";

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const handleCreateShipment = () => {
    navigate("/create-shipment");
  };

  const isCollapsed = state === "collapsed";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex flex-row items-center justify-between p-2 border-b">
        {!isCollapsed && (
          <span className="font-semibold text-sm px-2">Supplier Portal</span>
        )}
        <SidebarTrigger className={isCollapsed ? "mx-auto" : ""} />
      </SidebarHeader>
      <SidebarContent>
        {/* Dashboard Section */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/supplier-dashboard" className={getNavCls}>
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Dashboard</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Profile Section */}
        <SidebarGroup>
          <SidebarGroupLabel>Profile</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/supplier-profile" className={getNavCls}>
                    <User className="h-4 w-4" />
                    <span>My Profile</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Onboarding Sections */}
        <SidebarGroup>
          <SidebarGroupLabel>Onboarding</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {onboardingSections.map((section) => (
                <SidebarMenuItem key={section.id}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={`/onboarding/${section.id}`}
                      className={getNavCls}
                    >
                      <section.icon className="h-4 w-4" />
                      <span>{section.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Intelligence Section */}
        <SidebarGroup>
          <SidebarGroupLabel>Intelligence</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/market-intelligence" className={getNavCls}>
                    <TrendingUp className="h-4 w-4" />
                    <span>Market Intelligence</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/compliance-intelligence" className={getNavCls}>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Compliance Intelligence</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Shipment Section */}
        <SidebarGroup>
          <SidebarGroupLabel>Shipments</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/shipments" className={getNavCls}>
                    <FileText className="h-4 w-4" />
                    <span>View Shipments</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={handleCreateShipment}
                  className="text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Shipment</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Supply Chain Section */}
        <SidebarGroup>
          <SidebarGroupLabel>Supply Chain</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/warehouses" className={getNavCls}>
                    <Warehouse className="h-4 w-4" />
                    <span>Warehouses</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/inventory" className={getNavCls}>
                    <Package className="h-4 w-4" />
                    <span>Inventory</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/orders" className={getNavCls}>
                    <FileText className="h-4 w-4" />
                    <span>Orders</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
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
