import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, RefreshCw, Package, ExternalLink, Truck, Send, Store, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Database } from "@/integrations/supabase/types";

type Fulfillment = Database['public']['Tables']['shopify_fulfillments']['Row'];

interface LineItem {
  id: string;
  quantity: number;
  title: string;
  sku: string;
}

interface TrackingUpdateResult {
  fulfillment: {
    id: string;
    status: string;
    trackingInfo: Array<{
      company: string;
      number: string;
      url: string;
    }>;
  } | null;
  userErrors?: Array<{ field: string; message: string }>;
}

interface SupplierConnection {
  user_id: string;
  shop_domain: string;
  company_name: string | null;
}

const ShopifyFulfillments = () => {
  const [fulfillments, setFulfillments] = useState<Fulfillment[]>([]);
  const [supplierConnections, setSupplierConnections] = useState<SupplierConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [days, setDays] = useState(7);
  const [selectedFulfillment, setSelectedFulfillment] = useState<Fulfillment | null>(null);

  // Tracking update state
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>("");
  const [trackingFulfillmentId, setTrackingFulfillmentId] = useState("");
  const [trackingCompany, setTrackingCompany] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [updatingTracking, setUpdatingTracking] = useState(false);
  const [trackingResult, setTrackingResult] = useState<TrackingUpdateResult | null>(null);

  const fetchFulfillments = async () => {
    const { data, error } = await supabase
      .from('shopify_fulfillments')
      .select('*')
      .order('fetched_at', { ascending: false });

    if (error) {
      console.error('Error fetching fulfillments:', error);
      toast.error('Failed to load fulfillments');
    } else {
      setFulfillments(data || []);
    }
    setLoading(false);
  };

  const fetchSupplierConnections = async () => {
    // Fetch suppliers with Shopify OAuth connections
    const { data, error } = await supabase
      .from('supplier_shopify_tokens')
      .select('user_id, shop_domain');

    if (error) {
      console.error('Error fetching supplier connections:', error);
      return;
    }

    // Get company names from profiles
    if (data && data.length > 0) {
      const userIds = data.map(d => d.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, company_name')
        .in('user_id', userIds);

      const connections: SupplierConnection[] = data.map(token => ({
        user_id: token.user_id,
        shop_domain: token.shop_domain,
        company_name: profiles?.find(p => p.user_id === token.user_id)?.company_name || null
      }));

      setSupplierConnections(connections);
    }
  };

  useEffect(() => {
    Promise.all([fetchFulfillments(), fetchSupplierConnections()]);
  }, []);

  const handleFetchFromShopify = async () => {
    if (days < 1 || days > 365) {
      toast.error('Days must be between 1 and 365');
      return;
    }

    setFetching(true);
    try {
      const { data, error } = await supabase.functions.invoke('fetch-shopify-fulfillments', {
        body: { days },
      });

      if (error) throw error;

      toast.success(data.message);
      fetchFulfillments();
    } catch (error: any) {
      console.error('Error fetching from Shopify:', error);
      toast.error(error.message || 'Failed to fetch fulfillments from Shopify');
    } finally {
      setFetching(false);
    }
  };

  const handleUpdateTracking = async () => {
    if (!trackingFulfillmentId) {
      toast.error('Fulfillment ID is required');
      return;
    }
    if (!trackingNumber) {
      toast.error('Tracking number is required');
      return;
    }
    if (!selectedSupplierId && supplierConnections.length > 0) {
      toast.error('Please select a supplier store');
      return;
    }

    setUpdatingTracking(true);
    setTrackingResult(null);

    try {
      const body: Record<string, any> = {
        fulfillmentId: trackingFulfillmentId,
        trackingCompany,
        trackingNumber,
        trackingUrl,
        notifyCustomer,
      };

      // Use supplier-specific OAuth token if selected
      if (selectedSupplierId) {
        body.supplierId = selectedSupplierId;
      }

      const { data, error } = await supabase.functions.invoke('update-shopify-tracking', {
        body,
      });

      if (error) throw error;

      if (data.error) {
        toast.error(data.error);
        if (data.userErrors) {
          setTrackingResult({ fulfillment: null, userErrors: data.userErrors });
        }
        return;
      }

      toast.success(data.message || 'Tracking updated successfully');
      setTrackingResult({ fulfillment: data.fulfillment });
      
      // Refresh fulfillments list
      fetchFulfillments();
    } catch (error: any) {
      console.error('Error updating tracking:', error);
      toast.error(error.message || 'Failed to update tracking');
    } finally {
      setUpdatingTracking(false);
    }
  };

  const handleSelectFulfillmentForTracking = (fulfillment: Fulfillment) => {
    setTrackingFulfillmentId(fulfillment.shopify_fulfillment_id);
    setTrackingCompany(fulfillment.tracking_company || "");
    setTrackingNumber(fulfillment.tracking_number || "");
    setTrackingUrl(fulfillment.tracking_url || "");
    
    // Auto-select supplier based on shop_domain
    const matchingConnection = supplierConnections.find(
      c => c.shop_domain === fulfillment.shop_domain
    );
    if (matchingConnection) {
      setSelectedSupplierId(matchingConnection.user_id);
    }
  };

  const getStatusColor = (status: string | null) => {
    switch (status?.toLowerCase()) {
      case 'success':
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'in_transit':
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failure':
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getLineItems = (fulfillment: Fulfillment): LineItem[] => {
    if (!fulfillment.line_items || !Array.isArray(fulfillment.line_items)) return [];
    return fulfillment.line_items as unknown as LineItem[];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shopify Fulfillments</h1>
          <p className="text-muted-foreground">View and manage fulfillment data from Shopify</p>
        </div>
      </div>

      {/* Update Tracking Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Update Tracking Information
          </CardTitle>
          <CardDescription>
            Update tracking info using supplier's connected Shopify store (OAuth)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {supplierConnections.length === 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No suppliers have connected their Shopify stores yet. Suppliers can connect their stores from their profile page.
                The system will fall back to using global credentials if configured.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label>Supplier Store *</Label>
              <Select value={selectedSupplierId} onValueChange={setSelectedSupplierId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select supplier store" />
                </SelectTrigger>
                <SelectContent>
                  {supplierConnections.map((conn) => (
                    <SelectItem key={conn.user_id} value={conn.user_id}>
                      <div className="flex items-center gap-2">
                        <Store className="h-4 w-4" />
                        <span>{conn.company_name || 'Unknown'}</span>
                        <span className="text-muted-foreground text-xs">({conn.shop_domain})</span>
                      </div>
                    </SelectItem>
                  ))}
                  {supplierConnections.length === 0 && (
                    <SelectItem value="none" disabled>
                      No connected stores
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fulfillmentId">Fulfillment ID *</Label>
              <Input
                id="fulfillmentId"
                placeholder="e.g., 5816334483672"
                value={trackingFulfillmentId}
                onChange={(e) => setTrackingFulfillmentId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="trackingCompany">Carrier Company</Label>
              <Input
                id="trackingCompany"
                placeholder="e.g., UPS, FedEx"
                value={trackingCompany}
                onChange={(e) => setTrackingCompany(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="trackingNumber">Tracking Number *</Label>
              <Input
                id="trackingNumber"
                placeholder="e.g., 1Z001985YW99744790"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="trackingUrl">Tracking URL</Label>
              <Input
                id="trackingUrl"
                placeholder="https://..."
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="notifyCustomer"
                checked={notifyCustomer}
                onCheckedChange={(checked) => setNotifyCustomer(checked as boolean)}
              />
              <Label htmlFor="notifyCustomer" className="text-sm">
                Notify customer about this update
              </Label>
            </div>
            
            <Button onClick={handleUpdateTracking} disabled={updatingTracking}>
              {updatingTracking ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Update Tracking
                </>
              )}
            </Button>
          </div>

          {/* Result Display */}
          {trackingResult && (
            <div className="mt-4 p-4 rounded-lg border bg-muted/50">
              <h4 className="font-semibold mb-2">Update Result</h4>
              {trackingResult.userErrors && trackingResult.userErrors.length > 0 ? (
                <div className="text-destructive">
                  <p className="font-medium">Errors:</p>
                  <ul className="list-disc list-inside">
                    {trackingResult.userErrors.map((err, idx) => (
                      <li key={idx}>{err.field}: {err.message}</li>
                    ))}
                  </ul>
                </div>
              ) : trackingResult.fulfillment ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Fulfillment ID</p>
                      <p className="font-mono text-sm">{trackingResult.fulfillment.id}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <Badge className={getStatusColor(trackingResult.fulfillment.status)}>
                        {trackingResult.fulfillment.status}
                      </Badge>
                    </div>
                  </div>
                  {trackingResult.fulfillment.trackingInfo && trackingResult.fulfillment.trackingInfo.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm text-muted-foreground mb-1">Tracking Info</p>
                      {trackingResult.fulfillment.trackingInfo.map((info, idx) => (
                        <div key={idx} className="flex items-center gap-4 text-sm">
                          <span><strong>Company:</strong> {info.company || '-'}</span>
                          <span><strong>Number:</strong> {info.number}</span>
                          {info.url && (
                            <a 
                              href={info.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-primary hover:underline flex items-center gap-1"
                            >
                              Track <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">No data returned</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fetch Fulfillments Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Fetch Fulfillments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="days">Past X Days</Label>
              <Input
                id="days"
                type="number"
                min={1}
                max={365}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-32"
              />
            </div>
            <Button onClick={handleFetchFromShopify} disabled={fetching}>
              {fetching ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Fetching...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Fetch from Shopify
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Fulfillments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Fulfillments ({fulfillments.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {fulfillments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No fulfillments found. Click "Fetch from Shopify" to load data.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Fulfillment ID</TableHead>
                  <TableHead>Shop</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tracking</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fulfillments.map((fulfillment) => (
                  <TableRow key={fulfillment.id}>
                    <TableCell className="font-medium">{fulfillment.order_number || '-'}</TableCell>
                    <TableCell className="font-mono text-sm">{fulfillment.shopify_fulfillment_id}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{fulfillment.shop_domain}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(fulfillment.status)}>
                        {fulfillment.status || 'Unknown'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {fulfillment.tracking_number ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{fulfillment.tracking_number}</span>
                          {fulfillment.tracking_url && (
                            <a
                              href={fulfillment.tracking_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <ExternalLink className="h-4 w-4 text-primary" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {fulfillment.created_at_shopify
                        ? format(new Date(fulfillment.created_at_shopify), 'MMM d, yyyy')
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedFulfillment(fulfillment)}
                        >
                          View
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleSelectFulfillmentForTracking(fulfillment)}
                        >
                          <Truck className="h-3 w-3 mr-1" />
                          Update
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Fulfillment Details Dialog */}
      <Dialog open={!!selectedFulfillment} onOpenChange={() => setSelectedFulfillment(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Fulfillment Details</DialogTitle>
          </DialogHeader>
          {selectedFulfillment && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Order Number</p>
                  <p className="font-medium">{selectedFulfillment.order_number || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedFulfillment.status)}>
                    {selectedFulfillment.status || 'Unknown'}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Shop Domain</p>
                  <p className="font-medium">{selectedFulfillment.shop_domain}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Shopify Fulfillment ID</p>
                  <p className="font-mono text-sm">{selectedFulfillment.shopify_fulfillment_id}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Tracking Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Tracking Number</p>
                    <p className="font-medium">{selectedFulfillment.tracking_number || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Carrier</p>
                    <p className="font-medium">{selectedFulfillment.tracking_company || '-'}</p>
                  </div>
                  {selectedFulfillment.tracking_url && (
                    <div className="col-span-2">
                      <p className="text-sm text-muted-foreground">Tracking URL</p>
                      <a
                        href={selectedFulfillment.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline flex items-center gap-1"
                      >
                        Track Package <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Dates</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Created</p>
                    <p className="font-medium">
                      {selectedFulfillment.created_at_shopify
                        ? format(new Date(selectedFulfillment.created_at_shopify), 'MMM d, yyyy HH:mm')
                        : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Delivered</p>
                    <p className="font-medium">
                      {selectedFulfillment.delivered_at
                        ? format(new Date(selectedFulfillment.delivered_at), 'MMM d, yyyy HH:mm')
                        : '-'}
                    </p>
                  </div>
                  {selectedFulfillment.estimated_delivery_at && (
                    <div>
                      <p className="text-sm text-muted-foreground">Est. Delivery</p>
                      <p className="font-medium">
                        {format(new Date(selectedFulfillment.estimated_delivery_at), 'MMM d, yyyy')}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {getLineItems(selectedFulfillment).length > 0 && (
                <div className="border-t pt-4">
                  <h4 className="font-semibold mb-2">Line Items</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getLineItems(selectedFulfillment).map((item, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{item.title || '-'}</TableCell>
                          <TableCell className="font-mono text-sm">{item.sku || '-'}</TableCell>
                          <TableCell className="text-right">{item.quantity}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ShopifyFulfillments;
