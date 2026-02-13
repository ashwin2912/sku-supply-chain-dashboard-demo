import { ArrowRight, Link2, LinkIcon, ShoppingBag, DollarSign, TrendingUp, ShoppingCart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

// Hardcoded placeholders for non-Shopify channels
const otherChannels = [
  { name: "Amazon", icon: "📦", status: "available" },
  { name: "TikTok Shop", icon: "🎵", status: "available" },
  { name: "Saleor", icon: "🛍️", status: "available" },
];

export function SalesChannelsCard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [shopifyConnected, setShopifyConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    revenue: 0,
    orders: 0,
    conversionRate: "—",
    pending: 0,
    processing: 0,
    shipped: 0,
    avgOrderValue: 0
  });

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        // 1. Check Shopify Connection
        const { data: tokenData } = await supabase
          .from("supplier_shopify_tokens")
          .select("shop_domain")
          .eq("user_id", user.id)
          .maybeSingle();

        if (tokenData) {
          setShopifyConnected(true);
          const shopDomain = tokenData.shop_domain;

          // 2. Fetch Orders for stats (Last 30 days)
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

          const { data: ordersData, error: ordersError } = await supabase
            .from("shopify_orders")
            .select("total_price, fulfillment_status, financial_status")
            .eq("shop_domain", shopDomain)
            .gte("shopify_created_at", thirtyDaysAgo.toISOString());

          if (ordersData && !ordersError) {
            const revenue = ordersData.reduce((sum, order) => sum + (order.total_price || 0), 0);
            const orderCount = ordersData.length;
            const avgOrder = orderCount > 0 ? revenue / orderCount : 0;

            // Fulfillment Stats
            // Shopify fulfillment_status: 'fulfilled', 'null', 'partial', 'restocked'
            const pending = ordersData.filter(o => !o.fulfillment_status || o.fulfillment_status === 'null').length;
            const shipped = ordersData.filter(o => o.fulfillment_status === 'fulfilled').length;
            const processing = ordersData.filter(o => o.fulfillment_status === 'partial' || (o.financial_status === 'paid' && !o.fulfillment_status)).length;

            setStats({
              revenue,
              orders: orderCount,
              conversionRate: "3.2%", // Keeping as hardcoded placeholder for now as we don't track traffic/sessions
              pending,
              processing,
              shipped,
              avgOrderValue: avgOrder
            });
          }
        }
      } catch (error) {
        console.error("Error checking sales channels:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  // Dynamic lists based on connection status
  const connectedChannels = shopifyConnected
    ? [{ name: "Shopify", icon: "🛒", status: "connected" }]
    : [];

  const availableChannels = shopifyConnected
    ? otherChannels
    : [{ name: "Shopify", icon: "🛒", status: "available" }, ...otherChannels];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-primary" />
          Sales Channels
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Connected Channels */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Connected</p>
          {connectedChannels.length > 0 ? (
            <div className="space-y-2">
              {connectedChannels.map((channel) => (
                <div
                  key={channel.name}
                  className="flex items-center justify-between rounded-lg border bg-card p-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{channel.icon}</span>
                    <span className="font-medium text-foreground">{channel.name}</span>
                  </div>
                  <Badge variant="default" className="bg-[hsl(var(--verified))] text-xs">
                    <Link2 className="mr-1 h-3 w-3" />
                    Connected
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">No channels connected yet.</p>
          )}
        </div>

        {/* Available Channels */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Available to Connect</p>
          <div className="flex flex-wrap gap-2">
            {availableChannels.map((channel) => (
              <div
                key={channel.name}
                className="flex items-center gap-2 rounded-lg border border-dashed bg-muted/30 px-3 py-2 text-sm text-muted-foreground"
              >
                <span>{channel.icon}</span>
                <span>{channel.name}</span>
                <LinkIcon className="h-3 w-3" />
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Performance Summary - Placeholder for now, could be made real later */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">Performance</p>
            <span className="text-xs text-muted-foreground">Last 30 days</span>
          </div>
          <div className="grid grid-cols-3 gap-4 rounded-lg bg-muted/50 p-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <p className="text-lg font-semibold text-foreground">
                  {shopifyConnected ? `$${stats.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"}
                </p>
              </div>
              <p className="text-xs text-muted-foreground">Revenue</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold text-foreground">{shopifyConnected ? stats.orders : "—"}</p>
              <p className="text-xs text-muted-foreground">Orders</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <p className="text-lg font-semibold text-foreground">{shopifyConnected ? stats.conversionRate : "—"}</p>
              </div>
              <p className="text-xs text-muted-foreground">Conversion</p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Order Stats - Placeholder */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Order Activity</p>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <div className="rounded-lg bg-muted/50 p-3 text-center">
              {/* Values reset to 0/placeholder if not connected */}
              <p className="text-lg font-semibold text-[hsl(var(--warning))]">{shopifyConnected ? stats.pending : "—"}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3 text-center">
              <p className="text-lg font-semibold text-primary">{shopifyConnected ? stats.processing : "—"}</p>
              <p className="text-xs text-muted-foreground">Processing</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3 text-center">
              <p className="text-lg font-semibold text-foreground">{shopifyConnected ? stats.shipped : "—"}</p>
              <p className="text-xs text-muted-foreground">Shipped</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3 text-center">
              <p className="text-lg font-semibold text-foreground">
                {shopifyConnected ? `$${stats.avgOrderValue.toFixed(2)}` : "—"}
              </p>
              <p className="text-xs text-muted-foreground">Avg Order</p>
            </div>
          </div>
        </div>

        {/* CTAs */}
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/orders")} className="flex-1 gap-2">
            View orders
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={() => navigate("/supplier-profile")} className="flex-1 gap-2">
            Manage channels
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
