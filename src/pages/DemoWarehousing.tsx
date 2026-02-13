import { useState } from "react";
import {
  Warehouse,
  Package,
  Truck,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Mail,
  TrendingUp,
  BarChart3,
  Box,
  ShoppingCart,
  RefreshCw,
  Filter,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ── Dummy Data ──────────────────────────────────────────────────────────────

const warehouseLocations = [
  {
    id: "wh-1",
    name: "LA Fulfillment Center",
    address: "1200 Commerce Dr, Los Angeles, CA 90012",
    phone: "+1 (310) 555-0142",
    email: "ops-la@bulkware.com",
    totalSqft: 5000,
    usedSqft: 3250,
    suppliers: 8,
    skus: 24,
    units: 3850,
  },
  {
    id: "wh-2",
    name: "Dallas Distribution Hub",
    address: "8400 Logistics Blvd, Dallas, TX 75201",
    phone: "+1 (214) 555-0198",
    email: "ops-dallas@bulkware.com",
    totalSqft: 8000,
    usedSqft: 4800,
    suppliers: 12,
    skus: 38,
    units: 6120,
  },
];

const skuInventory = [
  { sku: "HW-VIT-C-500", name: "Vitamin C 500mg (60ct)", category: "Health & Wellness", warehouse: "LA Fulfillment Center", qty: 820, reorderPoint: 200, status: "in-stock", unitCost: 8.50, velocity: 42, daysOfStock: 19 },
  { sku: "HW-OMG-1000", name: "Omega-3 Fish Oil 1000mg", category: "Health & Wellness", warehouse: "LA Fulfillment Center", qty: 145, reorderPoint: 200, status: "low-stock", unitCost: 12.00, velocity: 28, daysOfStock: 5 },
  { sku: "OF-TRM-PWD", name: "Organic Turmeric Powder 200g", category: "Organic Foods", warehouse: "LA Fulfillment Center", qty: 560, reorderPoint: 150, status: "in-stock", unitCost: 6.75, velocity: 18, daysOfStock: 31 },
  { sku: "OF-MCHA-50", name: "Matcha Green Tea 50g Tin", category: "Organic Foods", warehouse: "Dallas Distribution Hub", qty: 930, reorderPoint: 250, status: "in-stock", unitCost: 14.20, velocity: 55, daysOfStock: 17 },
  { sku: "SP-PRO-CHC", name: "Protein Bar - Chocolate (12pk)", category: "Supplements", warehouse: "Dallas Distribution Hub", qty: 0, reorderPoint: 300, status: "out-of-stock", unitCost: 18.00, velocity: 65, daysOfStock: 0 },
  { sku: "SP-COL-PWD", name: "Collagen Peptides 300g", category: "Supplements", warehouse: "Dallas Distribution Hub", qty: 410, reorderPoint: 100, status: "in-stock", unitCost: 22.50, velocity: 12, daysOfStock: 34 },
  { sku: "HW-PRB-60", name: "Probiotic Complex 60ct", category: "Health & Wellness", warehouse: "LA Fulfillment Center", qty: 72, reorderPoint: 150, status: "low-stock", unitCost: 16.00, velocity: 22, daysOfStock: 3 },
  { sku: "OF-HNY-RAW", name: "Raw Manuka Honey 250g", category: "Organic Foods", warehouse: "Dallas Distribution Hub", qty: 340, reorderPoint: 100, status: "in-stock", unitCost: 28.00, velocity: 8, daysOfStock: 42 },
  { sku: "SP-BCA-PWD", name: "BCAA Powder - Berry 400g", category: "Supplements", warehouse: "LA Fulfillment Center", qty: 195, reorderPoint: 100, status: "in-stock", unitCost: 19.50, velocity: 15, daysOfStock: 13 },
  { sku: "HW-ZNC-30", name: "Zinc Citrate 30mg (90ct)", category: "Health & Wellness", warehouse: "Dallas Distribution Hub", qty: 1100, reorderPoint: 200, status: "in-stock", unitCost: 5.25, velocity: 35, daysOfStock: 31 },
];

const shipments = [
  { id: "SHP-2401", po: "PO-10042", carrier: "UPS Freight", status: "delivered", departed: "Jan 18, 2025", arrived: "Jan 22, 2025", items: 4, units: 1200, warehouse: "LA Fulfillment Center" },
  { id: "SHP-2402", po: "PO-10043", carrier: "FedEx Ground", status: "in_transit", departed: "Feb 02, 2025", arrived: null, items: 3, units: 800, warehouse: "Dallas Distribution Hub" },
  { id: "SHP-2403", po: "PO-10044", carrier: "DHL Express", status: "in_transit", departed: "Feb 05, 2025", arrived: null, items: 2, units: 500, warehouse: "LA Fulfillment Center" },
  { id: "SHP-2404", po: "PO-10045", carrier: "UPS Freight", status: "pending", departed: null, arrived: null, items: 5, units: 1500, warehouse: "Dallas Distribution Hub" },
  { id: "SHP-2405", po: "PO-10046", carrier: "FedEx Ground", status: "delivered", departed: "Jan 10, 2025", arrived: "Jan 14, 2025", items: 6, units: 2200, warehouse: "LA Fulfillment Center" },
  { id: "SHP-2406", po: "PO-10047", carrier: "Maersk", status: "delivered", departed: "Dec 28, 2024", arrived: "Jan 08, 2025", items: 8, units: 3400, warehouse: "Dallas Distribution Hub" },
];

const recentOrders = [
  { id: "ORD-8801", customer: "Sarah Mitchell", address: "Portland, OR", products: 2, units: 5, status: "shipped", source: "Shopify", date: "Feb 10, 2025" },
  { id: "ORD-8802", customer: "James Chen", address: "Austin, TX", products: 1, units: 3, status: "processing", source: "Shopify", date: "Feb 10, 2025" },
  { id: "ORD-8803", customer: "Lisa Park", address: "Denver, CO", products: 3, units: 8, status: "pending", source: "Manual", date: "Feb 09, 2025" },
  { id: "ORD-8804", customer: "Ryan O'Brien", address: "Miami, FL", products: 1, units: 2, status: "shipped", source: "Shopify", date: "Feb 09, 2025" },
  { id: "ORD-8805", customer: "Maria Garcia", address: "Phoenix, AZ", products: 2, units: 4, status: "delivered", source: "Amazon", date: "Feb 08, 2025" },
  { id: "ORD-8806", customer: "David Kim", address: "Seattle, WA", products: 4, units: 12, status: "delivered", source: "Shopify", date: "Feb 07, 2025" },
  { id: "ORD-8807", customer: "Emily Thompson", address: "Chicago, IL", products: 1, units: 1, status: "shipped", source: "Manual", date: "Feb 07, 2025" },
];

const inventoryTrendData = [
  { month: "Sep", unitsIn: 2200, unitsOut: 1800 },
  { month: "Oct", unitsIn: 3100, unitsOut: 2400 },
  { month: "Nov", unitsIn: 2800, unitsOut: 3200 },
  { month: "Dec", unitsIn: 4500, unitsOut: 3800 },
  { month: "Jan", unitsIn: 3600, unitsOut: 2900 },
  { month: "Feb", unitsIn: 1400, unitsOut: 1100 },
];

const categoryBreakdown = [
  { name: "Health & Wellness", value: 2137, color: "hsl(var(--primary))" },
  { name: "Organic Foods", value: 1830, color: "hsl(var(--warning))" },
  { name: "Supplements", value: 605, color: "hsl(220, 70%, 55%)" },
];

const topSkuVelocity = [
  { name: "Protein Bar 12pk", velocity: 65 },
  { name: "Matcha Tea 50g", velocity: 55 },
  { name: "Vitamin C 500mg", velocity: 42 },
  { name: "Zinc Citrate 30mg", velocity: 35 },
  { name: "Omega-3 Fish Oil", velocity: 28 },
];

const fulfillmentTimeline = [
  { month: "Sep", avgDays: 3.8, onTime: 89 },
  { month: "Oct", avgDays: 3.2, onTime: 91 },
  { month: "Nov", avgDays: 4.1, onTime: 85 },
  { month: "Dec", avgDays: 3.5, onTime: 92 },
  { month: "Jan", avgDays: 2.9, onTime: 94 },
  { month: "Feb", avgDays: 2.4, onTime: 96 },
];

// ── Helper components ───────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string }> = {
    "in-stock": { label: "In Stock", className: "bg-[hsl(var(--verified))]/10 text-[hsl(var(--verified))] border-[hsl(var(--verified))]/30" },
    "low-stock": { label: "Low Stock", className: "bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30" },
    "out-of-stock": { label: "Out of Stock", className: "bg-destructive/10 text-destructive border-destructive/30" },
    delivered: { label: "Delivered", className: "bg-[hsl(var(--verified))]/10 text-[hsl(var(--verified))] border-[hsl(var(--verified))]/30" },
    in_transit: { label: "In Transit", className: "bg-blue-500/10 text-blue-600 border-blue-500/30" },
    pending: { label: "Pending", className: "bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30" },
    shipped: { label: "Shipped", className: "bg-blue-500/10 text-blue-600 border-blue-500/30" },
    processing: { label: "Processing", className: "bg-primary/10 text-primary border-primary/30" },
  };
  const c = config[status] || { label: status, className: "bg-muted text-muted-foreground" };
  return <Badge variant="outline" className={`text-xs ${c.className}`}>{c.label}</Badge>;
}

function KpiCard({ title, value, subtitle, icon: Icon, trend, trendLabel }: {
  title: string; value: string; subtitle?: string; icon: any; trend?: "up" | "down" | "neutral"; trendLabel?: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold text-foreground">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="rounded-lg bg-primary/10 p-2.5">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
        {trend && trendLabel && (
          <div className="mt-3 flex items-center gap-1 text-xs">
            {trend === "up" && <ArrowUpRight className="h-3.5 w-3.5 text-[hsl(var(--verified))]" />}
            {trend === "down" && <ArrowDownRight className="h-3.5 w-3.5 text-destructive" />}
            <span className={trend === "up" ? "text-[hsl(var(--verified))]" : trend === "down" ? "text-destructive" : "text-muted-foreground"}>
              {trendLabel}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────

export default function DemoWarehousing() {
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("all");

  const totalUnits = skuInventory.reduce((s, i) => s + i.qty, 0);
  const totalSKUs = skuInventory.length;
  const lowStockCount = skuInventory.filter((i) => i.status === "low-stock").length;
  const outOfStockCount = skuInventory.filter((i) => i.status === "out-of-stock").length;
  const totalInventoryValue = skuInventory.reduce((s, i) => s + i.qty * i.unitCost, 0);
  const inTransitShipments = shipments.filter((s) => s.status === "in_transit").length;
  const pendingOrders = recentOrders.filter((o) => o.status === "pending" || o.status === "processing").length;

  const filteredSKUs = selectedWarehouse === "all"
    ? skuInventory
    : skuInventory.filter((s) => s.warehouse === (selectedWarehouse === "wh-1" ? "LA Fulfillment Center" : "Dallas Distribution Hub"));

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-primary px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-primary-foreground">Warehousing & Logistics</h1>
            <p className="text-sm text-primary-foreground/70">Operations overview for Acme Health Exports</p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
              <SelectTrigger className="w-[220px] bg-primary-foreground/10 border-primary-foreground/30 text-primary-foreground">
                <SelectValue placeholder="All Warehouses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Warehouses</SelectItem>
                <SelectItem value="wh-1">LA Fulfillment Center</SelectItem>
                <SelectItem value="wh-2">Dallas Distribution Hub</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <main className="p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <KpiCard title="Total SKUs" value={totalSKUs.toString()} icon={Box} trend="up" trendLabel="+3 this month" />
          <KpiCard title="Units in Stock" value={totalUnits.toLocaleString()} icon={Package} trend="up" trendLabel="+12% vs last month" />
          <KpiCard title="Inventory Value" value={`$${totalInventoryValue.toLocaleString()}`} icon={BarChart3} subtitle="at cost" />
          <KpiCard title="Low / OOS" value={`${lowStockCount} / ${outOfStockCount}`} icon={AlertTriangle} trend="down" trendLabel="1 new OOS" />
          <KpiCard title="In Transit" value={`${inTransitShipments} shipments`} icon={Truck} subtitle="1,300 units incoming" />
          <KpiCard title="Pending Orders" value={pendingOrders.toString()} icon={ShoppingCart} trend="neutral" trendLabel="avg 2.4 day fulfillment" />
        </div>

        {/* Warehouse Location Cards */}
        <div className="grid lg:grid-cols-2 gap-4">
          {warehouseLocations.map((wh) => {
            const usagePct = Math.round((wh.usedSqft / wh.totalSqft) * 100);
            return (
              <Card key={wh.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Warehouse className="h-5 w-5 text-primary" />
                    {wh.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" /> {wh.address}
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" /> {wh.phone}
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" /> {wh.email}
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Package className="h-3.5 w-3.5" /> {wh.suppliers} suppliers assigned
                    </div>
                  </div>
                  <Separator />
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className="text-lg font-semibold">{wh.skus}</p>
                      <p className="text-xs text-muted-foreground">SKUs</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className="text-lg font-semibold">{wh.units.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Units</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className={`text-lg font-semibold ${usagePct > 80 ? "text-[hsl(var(--warning))]" : ""}`}>{usagePct}%</p>
                      <p className="text-xs text-muted-foreground">Capacity</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{wh.usedSqft.toLocaleString()} sq ft used</span>
                      <span>{wh.totalSqft.toLocaleString()} sq ft total</span>
                    </div>
                    <Progress value={usagePct} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Tabbed Content */}
        <Tabs defaultValue="inventory" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4 max-w-xl">
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="shipments">Shipments</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
          </TabsList>

          {/* ── Inventory Tab ────────────────────────────────────────── */}
          <TabsContent value="inventory" className="space-y-4">
            {/* Alerts */}
            {(lowStockCount > 0 || outOfStockCount > 0) && (
              <Card className="border-[hsl(var(--warning))]/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-[hsl(var(--warning))] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-sm">Inventory Alerts</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {lowStockCount} SKU{lowStockCount !== 1 ? "s" : ""} running low
                        {outOfStockCount > 0 && <>, <span className="text-destructive font-medium">{outOfStockCount} out of stock</span></>}
                        . Consider creating a reorder shipment.
                      </p>
                    </div>
                    <Button size="sm" variant="outline" className="ml-auto shrink-0">
                      <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Reorder
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* SKU Table */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="h-5 w-5 text-primary" />
                    SKU Inventory ({filteredSKUs.length})
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline"><Filter className="h-3.5 w-3.5 mr-1.5" />Filter</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Warehouse</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Reorder Pt</TableHead>
                      <TableHead className="text-right">Unit Cost</TableHead>
                      <TableHead className="text-right">Velocity</TableHead>
                      <TableHead className="text-right">Days of Stock</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSKUs.map((item) => (
                      <TableRow key={item.sku}>
                        <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell><Badge variant="secondary" className="text-xs">{item.category}</Badge></TableCell>
                        <TableCell className="text-sm text-muted-foreground">{item.warehouse}</TableCell>
                        <TableCell className="text-right font-medium">{item.qty.toLocaleString()}</TableCell>
                        <TableCell className="text-right text-muted-foreground">{item.reorderPoint}</TableCell>
                        <TableCell className="text-right">${item.unitCost.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{item.velocity}/wk</TableCell>
                        <TableCell className="text-right">
                          <span className={item.daysOfStock <= 7 ? "text-destructive font-medium" : item.daysOfStock <= 14 ? "text-[hsl(var(--warning))] font-medium" : ""}>
                            {item.daysOfStock}d
                          </span>
                        </TableCell>
                        <TableCell><StatusBadge status={item.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Analytics Tab ────────────────────────────────────────── */}
          <TabsContent value="analytics" className="space-y-4">
            <div className="grid lg:grid-cols-2 gap-4">
              {/* Inventory Flow */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Inventory Flow (Units In vs Out)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={inventoryTrendData} barGap={4}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="unitsIn" name="Units Received" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="unitsOut" name="Units Shipped" fill="hsl(var(--primary) / 0.4)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Category Breakdown */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Inventory by Category
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-6">
                    <ResponsiveContainer width="50%" height={240}>
                      <PieChart>
                        <Pie data={categoryBreakdown} cx="50%" cy="50%" outerRadius={90} innerRadius={55} dataKey="value" stroke="none">
                          {categoryBreakdown.map((entry, index) => (
                            <Cell key={index} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-4 flex-1">
                      {categoryBreakdown.map((cat) => (
                        <div key={cat.name} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: cat.color }} />
                              <span className="text-foreground">{cat.name}</span>
                            </div>
                            <span className="font-medium">{cat.value.toLocaleString()} units</span>
                          </div>
                          <Progress value={(cat.value / totalUnits) * 100} className="h-1.5" />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Top SKU Velocity */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Top SKUs by Weekly Velocity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={topSkuVelocity} layout="vertical" margin={{ left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                      <Bar dataKey="velocity" name="Units / Week" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Fulfillment Performance Trend */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Truck className="h-5 w-5 text-primary" />
                    Fulfillment Performance Trend
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={fulfillmentTimeline}>
                      <defs>
                        <linearGradient id="colorOnTime" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" domain={[0, 6]} label={{ value: "Days", angle: -90, position: "insideLeft", style: { fontSize: 11 } }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" domain={[80, 100]} label={{ value: "On-Time %", angle: 90, position: "insideRight", style: { fontSize: 11 } }} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line yAxisId="left" type="monotone" dataKey="avgDays" name="Avg Fulfillment (days)" stroke="hsl(var(--warning))" strokeWidth={2} dot={{ r: 4 }} />
                      <Area yAxisId="right" type="monotone" dataKey="onTime" name="On-Time %" stroke="hsl(var(--primary))" fill="url(#colorOnTime)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ── Shipments Tab ────────────────────────────────────────── */}
          <TabsContent value="shipments" className="space-y-4">
            {/* Shipment KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">{shipments.length}</p>
                  <p className="text-xs text-muted-foreground">Total Shipments</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-blue-600">{inTransitShipments}</p>
                  <p className="text-xs text-muted-foreground">In Transit</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-[hsl(var(--verified))]">{shipments.filter((s) => s.status === "delivered").length}</p>
                  <p className="text-xs text-muted-foreground">Delivered</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">{shipments.reduce((s, sh) => s + sh.units, 0).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Total Units</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Truck className="h-5 w-5 text-primary" />
                  Inbound Shipments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Shipment ID</TableHead>
                      <TableHead>PO Number</TableHead>
                      <TableHead>Carrier</TableHead>
                      <TableHead>Warehouse</TableHead>
                      <TableHead className="text-right">Items</TableHead>
                      <TableHead className="text-right">Units</TableHead>
                      <TableHead>Departed</TableHead>
                      <TableHead>Arrived</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shipments.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs font-medium">{s.id}</TableCell>
                        <TableCell className="text-sm">{s.po}</TableCell>
                        <TableCell className="text-sm">{s.carrier}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{s.warehouse}</TableCell>
                        <TableCell className="text-right">{s.items}</TableCell>
                        <TableCell className="text-right font-medium">{s.units.toLocaleString()}</TableCell>
                        <TableCell className="text-sm">{s.departed || "—"}</TableCell>
                        <TableCell className="text-sm">{s.arrived || "—"}</TableCell>
                        <TableCell><StatusBadge status={s.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Orders Tab ───────────────────────────────────────────── */}
          <TabsContent value="orders" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">{recentOrders.length}</p>
                  <p className="text-xs text-muted-foreground">Recent Orders</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-[hsl(var(--warning))]">{recentOrders.filter((o) => o.status === "pending").length}</p>
                  <p className="text-xs text-muted-foreground">Pending</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-blue-600">{recentOrders.filter((o) => o.status === "shipped" || o.status === "processing").length}</p>
                  <p className="text-xs text-muted-foreground">In Progress</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-[hsl(var(--verified))]">{recentOrders.filter((o) => o.status === "delivered").length}</p>
                  <p className="text-xs text-muted-foreground">Delivered</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-primary" />
                  Recent Orders
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Destination</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead className="text-right">Products</TableHead>
                      <TableHead className="text-right">Units</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentOrders.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="font-mono text-xs font-medium">{o.id}</TableCell>
                        <TableCell className="font-medium">{o.customer}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{o.address}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {o.source}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{o.products}</TableCell>
                        <TableCell className="text-right font-medium">{o.units}</TableCell>
                        <TableCell className="text-sm">{o.date}</TableCell>
                        <TableCell><StatusBadge status={o.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
