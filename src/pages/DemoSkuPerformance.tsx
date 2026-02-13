import { useState } from "react";
import {
  Package,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Clock,
  AlertTriangle,
  Box,
  Layers,
  CalendarDays,
  Activity,
  Target,
  Zap,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ComposedChart,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

// Weekly SKU performance (daily for last 7 days)
const skuWeeklyData = [
  { day: "Mon", "Vitamin C": 8, "Matcha Tea": 12, "Protein Bar": 14, "Omega-3": 5, "Collagen": 3 },
  { day: "Tue", "Vitamin C": 6, "Matcha Tea": 9, "Protein Bar": 11, "Omega-3": 7, "Collagen": 2 },
  { day: "Wed", "Vitamin C": 10, "Matcha Tea": 8, "Protein Bar": 16, "Omega-3": 4, "Collagen": 4 },
  { day: "Thu", "Vitamin C": 5, "Matcha Tea": 11, "Protein Bar": 9, "Omega-3": 6, "Collagen": 1 },
  { day: "Fri", "Vitamin C": 7, "Matcha Tea": 10, "Protein Bar": 13, "Omega-3": 3, "Collagen": 3 },
  { day: "Sat", "Vitamin C": 3, "Matcha Tea": 4, "Protein Bar": 2, "Omega-3": 2, "Collagen": 1 },
  { day: "Sun", "Vitamin C": 3, "Matcha Tea": 1, "Protein Bar": 0, "Omega-3": 1, "Collagen": 1 },
];

// Monthly SKU performance (weekly totals for last 4 weeks)
const skuMonthlyData = [
  { week: "Wk 1 (Jan 13)", "Vitamin C": 38, "Matcha Tea": 48, "Protein Bar": 58, "Omega-3": 24, "Collagen": 10 },
  { week: "Wk 2 (Jan 20)", "Vitamin C": 42, "Matcha Tea": 55, "Protein Bar": 65, "Omega-3": 28, "Collagen": 12 },
  { week: "Wk 3 (Jan 27)", "Vitamin C": 35, "Matcha Tea": 51, "Protein Bar": 62, "Omega-3": 22, "Collagen": 14 },
  { week: "Wk 4 (Feb 03)", "Vitamin C": 42, "Matcha Tea": 55, "Protein Bar": 0, "Omega-3": 28, "Collagen": 12 },
];

// Days in stock by product category
const daysInStockByCategory = [
  { category: "Health & Wellness", avgDays: 14.5, minDays: 3, maxDays: 31, skuCount: 4, color: "hsl(var(--primary))" },
  { category: "Organic Foods", avgDays: 30.0, minDays: 17, maxDays: 42, skuCount: 3, color: "hsl(var(--warning))" },
  { category: "Supplements", avgDays: 15.7, minDays: 0, maxDays: 34, skuCount: 3, color: "hsl(220, 70%, 55%)" },
];

// Days in stock per individual SKU (for the grouped bar chart)
const daysInStockBySku = [
  { name: "Vitamin C 500mg", days: 19, category: "Health & Wellness", color: "hsl(var(--primary))" },
  { name: "Omega-3 Fish Oil", days: 5, category: "Health & Wellness", color: "hsl(var(--primary))" },
  { name: "Probiotic 60ct", days: 3, category: "Health & Wellness", color: "hsl(var(--primary))" },
  { name: "Zinc Citrate 30mg", days: 31, category: "Health & Wellness", color: "hsl(var(--primary))" },
  { name: "Turmeric Powder", days: 31, category: "Organic Foods", color: "hsl(var(--warning))" },
  { name: "Matcha Tea 50g", days: 17, category: "Organic Foods", color: "hsl(var(--warning))" },
  { name: "Manuka Honey", days: 42, category: "Organic Foods", color: "hsl(var(--warning))" },
  { name: "Protein Bar 12pk", days: 0, category: "Supplements", color: "hsl(220, 70%, 55%)" },
  { name: "Collagen 300g", days: 34, category: "Supplements", color: "hsl(220, 70%, 55%)" },
  { name: "BCAA Powder", days: 13, category: "Supplements", color: "hsl(220, 70%, 55%)" },
];

// SKU sell-through rate over time
const sellThroughMonthly = [
  { month: "Sep", "Health & Wellness": 72, "Organic Foods": 58, "Supplements": 81 },
  { month: "Oct", "Health & Wellness": 78, "Organic Foods": 62, "Supplements": 85 },
  { month: "Nov", "Health & Wellness": 85, "Organic Foods": 71, "Supplements": 92 },
  { month: "Dec", "Health & Wellness": 82, "Organic Foods": 68, "Supplements": 88 },
  { month: "Jan", "Health & Wellness": 76, "Organic Foods": 65, "Supplements": 79 },
  { month: "Feb", "Health & Wellness": 80, "Organic Foods": 70, "Supplements": 84 },
];

// SKU performance scorecard
const skuScorecard = [
  { sku: "HW-VIT-C-500", name: "Vitamin C 500mg (60ct)", category: "Health & Wellness", weekUnits: 42, monthUnits: 157, revenue: "$1,334.50", margin: "38%", sellThrough: "80%", turnover: 2.7, trend: "up" as const, daysOfStock: 19 },
  { sku: "HW-OMG-1000", name: "Omega-3 Fish Oil 1000mg", category: "Health & Wellness", weekUnits: 28, monthUnits: 102, revenue: "$1,224.00", margin: "35%", sellThrough: "76%", turnover: 2.1, trend: "down" as const, daysOfStock: 5 },
  { sku: "OF-TRM-PWD", name: "Organic Turmeric Powder 200g", category: "Organic Foods", weekUnits: 18, monthUnits: 68, revenue: "$459.00", margin: "42%", sellThrough: "70%", turnover: 1.5, trend: "up" as const, daysOfStock: 31 },
  { sku: "OF-MCHA-50", name: "Matcha Green Tea 50g Tin", category: "Organic Foods", weekUnits: 55, monthUnits: 209, revenue: "$2,967.80", margin: "40%", sellThrough: "85%", turnover: 3.2, trend: "up" as const, daysOfStock: 17 },
  { sku: "SP-PRO-CHC", name: "Protein Bar - Chocolate (12pk)", category: "Supplements", weekUnits: 0, monthUnits: 185, revenue: "$3,330.00", margin: "32%", sellThrough: "100%", turnover: 4.1, trend: "down" as const, daysOfStock: 0 },
  { sku: "SP-COL-PWD", name: "Collagen Peptides 300g", category: "Supplements", weekUnits: 12, monthUnits: 48, revenue: "$1,080.00", margin: "36%", sellThrough: "65%", turnover: 1.2, trend: "neutral" as const, daysOfStock: 34 },
  { sku: "HW-PRB-60", name: "Probiotic Complex 60ct", category: "Health & Wellness", weekUnits: 22, monthUnits: 84, revenue: "$1,344.00", margin: "34%", sellThrough: "78%", turnover: 2.4, trend: "down" as const, daysOfStock: 3 },
  { sku: "OF-HNY-RAW", name: "Raw Manuka Honey 250g", category: "Organic Foods", weekUnits: 8, monthUnits: 30, revenue: "$840.00", margin: "45%", sellThrough: "58%", turnover: 0.9, trend: "neutral" as const, daysOfStock: 42 },
  { sku: "SP-BCA-PWD", name: "BCAA Powder - Berry 400g", category: "Supplements", weekUnits: 15, monthUnits: 56, revenue: "$1,092.00", margin: "33%", sellThrough: "72%", turnover: 1.8, trend: "up" as const, daysOfStock: 13 },
  { sku: "HW-ZNC-30", name: "Zinc Citrate 30mg (90ct)", category: "Health & Wellness", weekUnits: 35, monthUnits: 138, revenue: "$724.50", margin: "41%", sellThrough: "82%", turnover: 2.9, trend: "up" as const, daysOfStock: 31 },
];

// Radar chart: category health scores
const categoryHealth = [
  { metric: "Sell-Through", "Health & Wellness": 80, "Organic Foods": 70, "Supplements": 84 },
  { metric: "Margin", "Health & Wellness": 37, "Organic Foods": 42, "Supplements": 34 },
  { metric: "Turnover", "Health & Wellness": 68, "Organic Foods": 45, "Supplements": 72 },
  { metric: "Stock Coverage", "Health & Wellness": 58, "Organic Foods": 85, "Supplements": 47 },
  { metric: "Velocity", "Health & Wellness": 75, "Organic Foods": 52, "Supplements": 80 },
];

// Inventory aging
const inventoryAging = [
  { range: "0-7 days", units: 217, pct: 5 },
  { range: "8-14 days", units: 195, pct: 4 },
  { range: "15-30 days", units: 2680, pct: 59 },
  { range: "31-60 days", units: 1340, pct: 29 },
  { range: "60+ days", units: 140, pct: 3 },
];

const agingColors = [
  "hsl(var(--primary))",
  "hsl(var(--primary) / 0.7)",
  "hsl(var(--warning))",
  "hsl(var(--warning) / 0.7)",
  "hsl(var(--destructive))",
];

// ── Tooltip Styles ──────────────────────────────────────────────────────────

const tooltipStyle = {
  background: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  fontSize: 12,
};

// ── Main Component ──────────────────────────────────────────────────────────

export default function DemoSkuPerformance() {
  const [timeRange, setTimeRange] = useState<"week" | "month">("week");

  const chartData = timeRange === "week" ? skuWeeklyData : skuMonthlyData;
  const xKey = timeRange === "week" ? "day" : "week";

  const totalWeekUnits = skuScorecard.reduce((s, r) => s + r.weekUnits, 0);
  const totalMonthUnits = skuScorecard.reduce((s, r) => s + r.monthUnits, 0);
  const avgDaysOfStock = Math.round(skuScorecard.reduce((s, r) => s + r.daysOfStock, 0) / skuScorecard.length);
  const criticalSkus = skuScorecard.filter((r) => r.daysOfStock <= 7).length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-primary px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-primary-foreground">SKU Performance & Stock Analytics</h1>
            <p className="text-sm text-primary-foreground/70">Acme Health Exports - Detailed product performance</p>
          </div>
        </div>
      </header>

      <main className="p-6 space-y-6">
        {/* Top KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Units Sold (Week)</p>
                  <p className="text-2xl font-bold">{totalWeekUnits}</p>
                </div>
                <div className="rounded-lg bg-primary/10 p-2.5"><Zap className="h-5 w-5 text-primary" /></div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-[hsl(var(--verified))]">
                <ArrowUpRight className="h-3.5 w-3.5" /> +8% vs last week
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Units Sold (Month)</p>
                  <p className="text-2xl font-bold">{totalMonthUnits.toLocaleString()}</p>
                </div>
                <div className="rounded-lg bg-primary/10 p-2.5"><CalendarDays className="h-5 w-5 text-primary" /></div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-[hsl(var(--verified))]">
                <ArrowUpRight className="h-3.5 w-3.5" /> +12% vs last month
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Days of Stock</p>
                  <p className="text-2xl font-bold">{avgDaysOfStock}d</p>
                </div>
                <div className="rounded-lg bg-primary/10 p-2.5"><Clock className="h-5 w-5 text-primary" /></div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">across all SKUs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Critical Stock (&le;7d)</p>
                  <p className="text-2xl font-bold text-destructive">{criticalSkus}</p>
                </div>
                <div className="rounded-lg bg-destructive/10 p-2.5"><AlertTriangle className="h-5 w-5 text-destructive" /></div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">SKUs needing reorder</p>
            </CardContent>
          </Card>
        </div>

        {/* ── SKU Sales Performance (Week / Month toggle) ──────────── */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                SKU Sales Performance
              </CardTitle>
              <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as "week" | "month")}>
                <TabsList className="h-8">
                  <TabsTrigger value="week" className="text-xs px-3 h-7">This Week</TabsTrigger>
                  <TabsTrigger value="month" className="text-xs px-3 h-7">This Month</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey={xKey} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" label={{ value: "Units Sold", angle: -90, position: "insideLeft", style: { fontSize: 11 } }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Protein Bar" stroke="hsl(220, 70%, 55%)" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Matcha Tea" stroke="hsl(var(--warning))" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Vitamin C" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Omega-3" stroke="hsl(150, 60%, 45%)" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Collagen" stroke="hsl(280, 60%, 55%)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-2 gap-4">
          {/* ── Days in Stock by SKU (grouped by category color) ───── */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Days of Stock Remaining per SKU
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={daysInStockBySku} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" label={{ value: "Days", position: "insideBottom", offset: -2, style: { fontSize: 11 } }} />
                  <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [`${value} days`, "Stock Remaining"]} />
                  <Bar dataKey="days" radius={[0, 4, 4, 0]}>
                    {daysInStockBySku.map((entry, i) => (
                      <Cell key={i} fill={entry.days === 0 ? "hsl(var(--destructive))" : entry.days <= 7 ? "hsl(var(--destructive) / 0.7)" : entry.days <= 14 ? "hsl(var(--warning))" : entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-4 mt-2">
                <div className="flex items-center gap-1.5"><div className="h-2.5 w-2.5 rounded-sm bg-destructive" /><span className="text-xs text-muted-foreground">Out / Critical (&le;7d)</span></div>
                <div className="flex items-center gap-1.5"><div className="h-2.5 w-2.5 rounded-sm bg-[hsl(var(--warning))]" /><span className="text-xs text-muted-foreground">Low (8-14d)</span></div>
                <div className="flex items-center gap-1.5"><div className="h-2.5 w-2.5 rounded-sm bg-primary" /><span className="text-xs text-muted-foreground">Healthy (15d+)</span></div>
              </div>
            </CardContent>
          </Card>

          {/* ── Days in Stock by Category (summary cards) ────────── */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Layers className="h-5 w-5 text-primary" />
                Avg Days in Stock by Category
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {daysInStockByCategory.map((cat) => (
                <div key={cat.category} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: cat.color }} />
                      <span className="text-sm font-medium">{cat.category}</span>
                      <Badge variant="secondary" className="text-xs">{cat.skuCount} SKUs</Badge>
                    </div>
                    <span className="text-lg font-bold">{cat.avgDays}d</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Progress value={Math.min((cat.avgDays / 45) * 100, 100)} className="h-2 flex-1" />
                    <span className="text-xs text-muted-foreground w-24 text-right">range: {cat.minDays}d - {cat.maxDays}d</span>
                  </div>
                </div>
              ))}

              <Separator />

              {/* Inventory Aging Breakdown */}
              <div>
                <p className="text-sm font-medium mb-3 flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  Inventory Aging Breakdown
                </p>
                <div className="space-y-2.5">
                  {inventoryAging.map((bucket, i) => (
                    <div key={bucket.range} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-16">{bucket.range}</span>
                      <div className="flex-1 h-5 bg-muted/50 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${bucket.pct}%`, backgroundColor: agingColors[i] }} />
                      </div>
                      <span className="text-xs font-medium w-16 text-right">{bucket.units.toLocaleString()} u</span>
                      <span className="text-xs text-muted-foreground w-8 text-right">{bucket.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          {/* ── Sell-Through Rate Over Time ──────────────────────── */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Sell-Through Rate by Category (6 months)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={sellThroughMonthly}>
                  <defs>
                    <linearGradient id="gradHW" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradOF" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--warning))" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="hsl(var(--warning))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradSP" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(220, 70%, 55%)" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="hsl(220, 70%, 55%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" domain={[40, 100]} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [`${value}%`, ""]} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="Health & Wellness" stroke="hsl(var(--primary))" fill="url(#gradHW)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Organic Foods" stroke="hsl(var(--warning))" fill="url(#gradOF)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Supplements" stroke="hsl(220, 70%, 55%)" fill="url(#gradSP)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* ── Category Health Radar ──────────────────────────────── */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Category Health Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <RadarChart data={categoryHealth} cx="50%" cy="50%" outerRadius="72%">
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <PolarRadiusAxis tick={{ fontSize: 9 }} stroke="hsl(var(--muted-foreground))" domain={[0, 100]} />
                  <Radar name="Health & Wellness" dataKey="Health & Wellness" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.15} strokeWidth={2} />
                  <Radar name="Organic Foods" dataKey="Organic Foods" stroke="hsl(var(--warning))" fill="hsl(var(--warning))" fillOpacity={0.1} strokeWidth={2} />
                  <Radar name="Supplements" dataKey="Supplements" stroke="hsl(220, 70%, 55%)" fill="hsl(220, 70%, 55%)" fillOpacity={0.1} strokeWidth={2} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* ── Full SKU Scorecard Table ─────────────────────────────── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Box className="h-5 w-5 text-primary" />
              SKU Performance Scorecard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Week Units</TableHead>
                  <TableHead className="text-right">Month Units</TableHead>
                  <TableHead className="text-right">Revenue (Mo)</TableHead>
                  <TableHead className="text-right">Margin</TableHead>
                  <TableHead className="text-right">Sell-Through</TableHead>
                  <TableHead className="text-right">Turnover</TableHead>
                  <TableHead className="text-right">Days of Stock</TableHead>
                  <TableHead>Trend</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {skuScorecard.map((row) => (
                  <TableRow key={row.sku}>
                    <TableCell className="font-mono text-xs">{row.sku}</TableCell>
                    <TableCell className="font-medium text-sm">{row.name}</TableCell>
                    <TableCell><Badge variant="secondary" className="text-xs">{row.category}</Badge></TableCell>
                    <TableCell className="text-right font-medium">{row.weekUnits}</TableCell>
                    <TableCell className="text-right font-medium">{row.monthUnits}</TableCell>
                    <TableCell className="text-right">{row.revenue}</TableCell>
                    <TableCell className="text-right">{row.margin}</TableCell>
                    <TableCell className="text-right">{row.sellThrough}</TableCell>
                    <TableCell className="text-right">{row.turnover}x</TableCell>
                    <TableCell className="text-right">
                      <span className={row.daysOfStock <= 7 ? "text-destructive font-medium" : row.daysOfStock <= 14 ? "text-[hsl(var(--warning))] font-medium" : ""}>
                        {row.daysOfStock}d
                      </span>
                    </TableCell>
                    <TableCell>
                      {row.trend === "up" && <ArrowUpRight className="h-4 w-4 text-[hsl(var(--verified))]" />}
                      {row.trend === "down" && <ArrowDownRight className="h-4 w-4 text-destructive" />}
                      {row.trend === "neutral" && <span className="text-xs text-muted-foreground">--</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
