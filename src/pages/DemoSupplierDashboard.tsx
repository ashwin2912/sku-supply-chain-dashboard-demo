import { useState } from "react";
import { MessageSquare, ArrowRight, User, Package, MapPin, Store, Clock, Warehouse, Link2, LinkIcon, ShoppingBag, DollarSign, TrendingUp, ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CopilotChat } from "@/components/CopilotChat";
import { MarketIntelligenceCard } from "@/components/dashboard/MarketIntelligenceCard";
import { ComplianceSnapshotCard } from "@/components/dashboard/ComplianceSnapshotCard";
import { FulfillmentCard } from "@/components/dashboard/FulfillmentCard";

// ── Static Profile Overview (no auth / no API) ──────────────────────────────
function DemoProfileOverviewCard() {
  const brandDetails = {
    product_categories: ["Health & Wellness", "Organic Foods", "Supplements"],
    country_founded: "India",
    target_sales_channels: ["Amazon", "Shopify", "Wholesale"],
    us_entry_timeline: "Q3 2025",
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Profile Overview
          </CardTitle>
          <Button variant="outline" size="sm" className="gap-2">
            View Profile
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Package className="h-4 w-4" />
              <span>Product Categories</span>
            </div>
            <div className="flex flex-wrap justify-end gap-1">
              {brandDetails.product_categories.slice(0, 2).map((cat) => (
                <Badge key={cat} variant="secondary" className="text-xs">{cat}</Badge>
              ))}
              <Badge variant="outline" className="text-xs">+{brandDetails.product_categories.length - 2}</Badge>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>Origin Country</span>
            </div>
            <span className="font-medium text-foreground">{brandDetails.country_founded}</span>
          </div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Store className="h-4 w-4" />
              <span>Target Channels</span>
            </div>
            <div className="flex flex-wrap justify-end gap-1">
              {brandDetails.target_sales_channels.slice(0, 2).map((ch) => (
                <Badge key={ch} variant="outline" className="text-xs">{ch}</Badge>
              ))}
              <Badge variant="outline" className="text-xs">+{brandDetails.target_sales_channels.length - 2}</Badge>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>US Market Timeline</span>
            </div>
            <span className="font-medium text-foreground">{brandDetails.us_entry_timeline}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Static Warehousing Overview (no auth / no API) ───────────────────────────
function DemoWarehousingOverviewCard() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Warehouse className="h-5 w-5 text-primary" />
          Warehousing Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Warehouse Locations</p>
          <div className="space-y-2">
            {[
              { name: "LA Fulfillment Center", address: "1200 Commerce Dr, Los Angeles, CA 90012", delivery: "1-2 day(s) average" },
              { name: "Dallas Distribution Hub", address: "8400 Logistics Blvd, Dallas, TX 75201", delivery: "2-3 day(s) average" },
            ].map((loc) => (
              <div key={loc.name} className="flex items-center justify-between rounded-lg border bg-card p-3">
                <div className="flex items-center gap-2">
                  <Warehouse className="h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col">
                    <span className="font-medium text-foreground text-sm">{loc.name}</span>
                    <span className="text-xs text-muted-foreground">{loc.address}</span>
                  </div>
                </div>
                <Badge variant="secondary" className="text-xs">{loc.delivery}</Badge>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Package className="h-4 w-4 text-muted-foreground" />
            Inventory Summary
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: "24", label: "SKUs Onboarded" },
              { value: "3,850", label: "Units in Storage" },
              { value: "3", label: "Low Stock Items", warn: true },
              { value: "2", label: "Reorder Pending" },
            ].map((s) => (
              <div key={s.label} className="rounded-lg bg-muted/50 p-3 text-center">
                <p className={`text-lg font-semibold ${s.warn ? "text-[hsl(var(--warning))]" : "text-foreground"}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Storage Capacity</span>
            <span className="font-medium">65% used</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: "65%" }} />
          </div>
          <p className="text-xs text-muted-foreground text-right">2,500 sq ft total</p>
        </div>
        <div className="space-y-2">
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 gap-2">View inventory <ArrowRight className="h-4 w-4" /></Button>
            <Button variant="outline" className="flex-1 gap-2">View shipments <ArrowRight className="h-4 w-4" /></Button>
          </div>
          <Button className="w-full gap-2 h-11">Create shipment <ArrowRight className="h-4 w-4" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Static Sales Channels (no auth / no API) ────────────────────────────────
function DemoSalesChannelsCard() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-primary" />
          Sales Channels
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Connected</p>
          <div className="flex items-center justify-between rounded-lg border bg-card p-3">
            <div className="flex items-center gap-3">
              <span className="text-lg">🛒</span>
              <span className="font-medium text-foreground">Shopify</span>
            </div>
            <Badge variant="default" className="bg-[hsl(var(--verified))] text-xs">
              <Link2 className="mr-1 h-3 w-3" />Connected
            </Badge>
          </div>
        </div>
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Available to Connect</p>
          <div className="flex flex-wrap gap-2">
            {[
              { name: "Amazon", icon: "📦" },
              { name: "TikTok Shop", icon: "🎵" },
              { name: "Saleor", icon: "🛍️" },
            ].map((ch) => (
              <div key={ch.name} className="flex items-center gap-2 rounded-lg border border-dashed bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                <span>{ch.icon}</span><span>{ch.name}</span><LinkIcon className="h-3 w-3" />
              </div>
            ))}
          </div>
        </div>
        <Separator />
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">Performance</p>
            <span className="text-xs text-muted-foreground">Last 30 days</span>
          </div>
          <div className="grid grid-cols-3 gap-4 rounded-lg bg-muted/50 p-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <p className="text-lg font-semibold text-foreground">$18,420.00</p>
              </div>
              <p className="text-xs text-muted-foreground">Revenue</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold text-foreground">142</p>
              <p className="text-xs text-muted-foreground">Orders</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <p className="text-lg font-semibold text-foreground">3.2%</p>
              </div>
              <p className="text-xs text-muted-foreground">Conversion</p>
            </div>
          </div>
        </div>
        <Separator />
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Order Activity</p>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {[
              { value: "8", label: "Pending", color: "text-[hsl(var(--warning))]" },
              { value: "12", label: "Processing", color: "text-primary" },
              { value: "122", label: "Shipped", color: "text-foreground" },
              { value: "$129.72", label: "Avg Order", color: "text-foreground" },
            ].map((s) => (
              <div key={s.label} className="rounded-lg bg-muted/50 p-3 text-center">
                <p className={`text-lg font-semibold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 gap-2">View orders <ArrowRight className="h-4 w-4" /></Button>
          <Button variant="outline" className="flex-1 gap-2">Manage channels <ArrowRight className="h-4 w-4" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Demo Dashboard ─────────────────────────────────────────────────────
export default function DemoSupplierDashboard() {
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-primary px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-semibold text-primary-foreground">
              Acme Health Exports
            </h1>
            <Badge
              variant="outline"
              className="bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30"
            >
              US Market Entry – In Progress
            </Badge>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setChatOpen(true)}
            aria-label="Open Copilot Chat"
            className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
          >
            <MessageSquare className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <main className="p-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <DemoProfileOverviewCard />
          </div>
          <MarketIntelligenceCard loading={false} data={null} />
          <ComplianceSnapshotCard loading={false} data={null} />
          <DemoWarehousingOverviewCard />
          <FulfillmentCard />
          <div className="lg:col-span-2">
            <DemoSalesChannelsCard />
          </div>
        </div>
      </main>

      <CopilotChat open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  );
}
