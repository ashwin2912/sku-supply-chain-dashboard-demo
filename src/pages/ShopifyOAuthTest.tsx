import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ExternalLink, Loader2, Copy, Check } from "lucide-react";

const ShopifyOAuthTest = () => {
  const { user } = useAuth();
  const [shopDomain, setShopDomain] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authUrl, setAuthUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<"oauth" | "manual">("manual");
  const [success, setSuccess] = useState(false);

  const handleGetAuthUrl = async () => {
    if (!shopDomain.trim()) {
      setError("Please enter a shop domain");
      return;
    }

    setLoading(true);
    setError(null);
    setAuthUrl(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("shopify-oauth-init", {
        body: { shopDomain: shopDomain.trim() },
      });

      console.log("OAuth init response:", data);

      if (fnError) throw fnError;
      if (data.error) throw new Error(data.error);

      if (data.authUrl) {
        setAuthUrl(data.authUrl);
      } else {
        throw new Error("No authorization URL returned");
      }
    } catch (err: any) {
      console.error("Error:", err);
      setError(err.message || "Failed to get authorization URL");
    } finally {
      setLoading(false);
    }
  };

  const handleManualSave = async () => {
    if (!shopDomain.trim() || !accessToken.trim()) {
      setError("Please enter both shop domain and access token");
      return;
    }

    if (!user) {
      setError("You must be logged in");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Clean up shop domain
      let cleanDomain = shopDomain.trim().toLowerCase();
      if (!cleanDomain.includes('.myshopify.com')) {
        cleanDomain = `${cleanDomain}.myshopify.com`;
      }
      cleanDomain = cleanDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');

      // Save directly to supplier_shopify_tokens
      const { error: upsertError } = await supabase
        .from('supplier_shopify_tokens')
        .upsert({
          user_id: user.id,
          shop_domain: cleanDomain,
          access_token: accessToken.trim(),
          scope: 'read_orders,write_orders,read_fulfillments,write_fulfillments',
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      if (upsertError) throw upsertError;

      // Update profile
      await supabase
        .from('profiles')
        .update({ shopify_domain: cleanDomain })
        .eq('user_id', user.id);

      setSuccess(true);
      toast.success("Shopify store connected successfully!");
    } catch (err: any) {
      console.error("Error saving token:", err);
      setError(err.message || "Failed to save token");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (authUrl) {
      await navigator.clipboard.writeText(authUrl);
      setCopied(true);
      toast.success("URL copied! Paste it in your browser's address bar");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-2xl mx-auto">
          <Card className="border-green-500/50 bg-green-500/10">
            <CardContent className="pt-6 text-center">
              <h2 className="text-xl font-bold text-green-700 dark:text-green-300 mb-2">Connected!</h2>
              <p className="text-muted-foreground">Your Shopify store has been connected. You can now close this page.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Connect Shopify Store</CardTitle>
            <CardDescription>
              {user ? `Logged in as: ${user.email}` : "Not logged in - please log in first"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Mode Toggle */}
            <div className="flex gap-2">
              <Button 
                variant={mode === "manual" ? "default" : "outline"} 
                onClick={() => setMode("manual")}
                className="flex-1"
              >
                Manual Token Entry
              </Button>
              <Button 
                variant={mode === "oauth" ? "default" : "outline"} 
                onClick={() => setMode("oauth")}
                className="flex-1"
              >
                OAuth Flow
              </Button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Shop Domain</label>
              <Input
                placeholder="your-store.myshopify.com or just your-store"
                value={shopDomain}
                onChange={(e) => setShopDomain(e.target.value)}
              />
            </div>

            {mode === "manual" && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Admin API Access Token</label>
                  <Input
                    type="password"
                    placeholder="shpat_xxxxx..."
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Find this in Shopify Admin → Settings → Apps → Develop apps → Your App → API credentials
                  </p>
                </div>

                <Button onClick={handleManualSave} disabled={loading || !user} className="w-full">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Connection
                </Button>
              </>
            )}

            {mode === "oauth" && (
              <>
                <Card className="border-amber-500/50 bg-amber-500/10">
                  <CardContent className="pt-4">
                    <p className="text-sm text-amber-700 dark:text-amber-300">
                      <strong>Note:</strong> OAuth may not work if the app is already installed. 
                      Use "Manual Token Entry" instead.
                    </p>
                  </CardContent>
                </Card>

                <Button onClick={handleGetAuthUrl} disabled={loading || !user}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Get Authorization URL
                </Button>

                {authUrl && (
                  <div className="space-y-3">
                    <div className="p-4 bg-muted rounded-md">
                      <p className="text-sm font-medium mb-2">Authorization URL:</p>
                      <p className="text-xs break-all text-muted-foreground font-mono">{authUrl}</p>
                    </div>
                    <Button onClick={copyToClipboard} className="w-full" variant="default">
                      {copied ? (
                        <>
                          <Check className="mr-2 h-4 w-4" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="mr-2 h-4 w-4" />
                          Copy URL (then paste in browser)
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </>
            )}

            {error && (
              <div className="p-4 bg-destructive/10 text-destructive rounded-md">
                {error}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ShopifyOAuthTest;
