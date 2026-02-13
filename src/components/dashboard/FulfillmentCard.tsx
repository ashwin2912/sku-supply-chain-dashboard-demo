import { ArrowRight, Truck, MapPin, Clock, Package, CheckCircle2, Timer } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// Hardcoded fulfillment data
const fulfillmentData = {
  deliveryTimes: [
    { region: "West Coast", states: "CA, WA, OR", avgDays: "1.5", status: "fast" },
    { region: "Southwest", states: "TX, AZ, NM", avgDays: "2.2", status: "fast" },
    { region: "Midwest", states: "IL, OH, MI", avgDays: "3.1", status: "normal" },
    { region: "Northeast", states: "NY, PA, MA", avgDays: "3.8", status: "normal" },
    { region: "Southeast", states: "FL, GA, NC", avgDays: "4.2", status: "slow" },
  ],
  metrics: {
    avgShipTime: "1.8 days",
    onTimeRate: "94.2%",
    avgTransitTime: "2.9 days",
    shipmentsThisMonth: 187,
  },
  carriers: [
    { name: "UPS", usage: "45%" },
    { name: "FedEx", usage: "32%" },
    { name: "USPS", usage: "23%" },
  ],
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "fast":
      return "bg-[hsl(var(--verified))]";
    case "normal":
      return "bg-[hsl(var(--warning))]";
    case "slow":
      return "bg-destructive";
    default:
      return "bg-muted";
  }
};

export function FulfillmentCard() {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Truck className="h-5 w-5 text-primary" />
          Fulfillment Performance
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-4 gap-3">
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1">
              <Timer className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-1 text-lg font-semibold text-foreground">{fulfillmentData.metrics.avgShipTime}</p>
            <p className="text-xs text-muted-foreground">Avg Ship Time</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1">
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-1 text-lg font-semibold text-foreground">{fulfillmentData.metrics.onTimeRate}</p>
            <p className="text-xs text-muted-foreground">On-Time Rate</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1">
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-1 text-lg font-semibold text-foreground">{fulfillmentData.metrics.avgTransitTime}</p>
            <p className="text-xs text-muted-foreground">Avg Transit</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1">
              <Package className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-1 text-lg font-semibold text-foreground">{fulfillmentData.metrics.shipmentsThisMonth}</p>
            <p className="text-xs text-muted-foreground">This Month</p>
          </div>
        </div>

        <Separator />

        {/* Delivery Times by Region */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Avg. Delivery Time by Region</p>
          </div>
          <div className="space-y-2">
            {fulfillmentData.deliveryTimes.map((region) => (
              <div
                key={region.region}
                className="flex items-center justify-between rounded-lg border bg-card px-3 py-2"
              >
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">{region.region}</span>
                  <span className="text-xs text-muted-foreground">{region.states}</span>
                </div>
                <Badge className={`${getStatusColor(region.status)} text-xs`}>
                  {region.avgDays} days
                </Badge>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Carrier Distribution */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Carrier Usage</p>
          <div className="flex gap-3">
            {fulfillmentData.carriers.map((carrier) => (
              <div
                key={carrier.name}
                className="flex-1 rounded-lg border bg-muted/30 p-3 text-center"
              >
                <p className="text-sm font-medium text-foreground">{carrier.name}</p>
                <p className="text-lg font-semibold text-primary">{carrier.usage}</p>
              </div>
            ))}
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
