import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Filter, ChevronRight, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNotification } from "@/hooks/useNotification";
import { adminSearchSchema } from '@/lib/validation-schemas';

interface SupplierSubmission {
  id: string;
  company_name: string;
  contact_person: string;
  created_at: string;
  overall_status: "pending" | "approved" | "changes-requested";
  completed_sections: number;
  total_sections: number;
}

export default function AdminDashboard() {
  const [suppliers, setSuppliers] = useState<SupplierSubmission[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [searchError, setSearchError] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showNotification } = useNotification();

  useEffect(() => {
    if (!user) {
      navigate("/admin/login");
      return;
    }
    fetchSuppliers();

    // Set up real-time subscription for onboarding_sections changes
    const channel = supabase
      .channel('onboarding-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'onboarding_sections'
        },
        () => {
          // Refresh data when onboarding sections change
          fetchSuppliers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, navigate]);

  const fetchSuppliers = async (showSync = false) => {
    if (showSync) {
      setIsSyncing(true);
    }
    
    try {
      // Fetch profiles
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch all onboarding sections
      const { data: allSections, error: sectionsError } = await supabase
        .from('onboarding_sections')
        .select('user_id, section_id, status');

      if (sectionsError) throw sectionsError;

      // Group sections by user_id
      const sectionsByUser = new Map<string, any[]>();
      allSections?.forEach(section => {
        if (!sectionsByUser.has(section.user_id)) {
          sectionsByUser.set(section.user_id, []);
        }
        sectionsByUser.get(section.user_id)!.push(section);
      });

      // Calculate real completion data
      const suppliers: SupplierSubmission[] = profiles?.map((profile) => {
        const sections = sectionsByUser.get(profile.user_id) || [];
        
        // Define the expected 7 sections
        const expectedSections = [
          'company-profile-legal',
          'financial-tax-details', 
          'ownership-disclosures',
          'quality-operations',
          'compliance-esg',
          'insurance',
          'agreements-pricing'
        ];
        
        // Only count expected sections that are submitted, under verification, verified, or need recheck
        const completedSections = sections.filter((s: any) => 
          expectedSections.includes(s.section_id) &&
          (s.status === 'submitted' || s.status === 'verified' || s.status === 'under-verification' || s.status === 'recheck')
        ).length;
        
        // Determine overall status based on section statuses
        let overall_status: "pending" | "approved" | "changes-requested" = "pending";
        
        // Filter to only the expected 7 sections for status determination
        const expectedSectionsData = sections.filter((s: any) => 
          expectedSections.includes(s.section_id)
        );
        
        if (expectedSectionsData.some((s: any) => s.status === 'recheck')) {
          overall_status = "changes-requested";
        } else if (expectedSectionsData.length >= 7 && expectedSectionsData.every((s: any) => s.status === 'verified')) {
          overall_status = "approved";
        } else if (expectedSectionsData.some((s: any) => s.status === 'submitted' || s.status === 'under-verification')) {
          overall_status = "pending";
        }

        return {
          id: profile.user_id,
          company_name: profile.company_name || 'New Company',
          contact_person: profile.contact_person || profile.user_id,
          created_at: profile.created_at,
          overall_status,
          completed_sections: completedSections,
          total_sections: 7
        };
      }) || [];

      setSuppliers(suppliers);
      
      if (showSync) {
        showNotification("Data synchronized successfully", "success");
      }
    } catch (error) {
      showNotification("Failed to fetch suppliers", "error");
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  };

  const handleSync = () => {
    fetchSuppliers(true);
  };

  const filteredSuppliers = suppliers
    .filter(supplier => 
      statusFilter === "all" || supplier.overall_status === statusFilter
    )
    .filter(supplier =>
      supplier.company_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      } else {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
    });

  const getOverallStatusVariant = (status: string) => {
    switch (status) {
      case "approved": return "verified";
      case "changes-requested": return "recheck";
      case "pending": return "submitted";
      default: return "pending";
    }
  };

  const getOverallStatusLabel = (status: string) => {
    switch (status) {
      case "approved": return "Approved";
      case "changes-requested": return "Changes Requested";
      case "pending": return "Pending Review";
      default: return "Pending Review";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading suppliers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Supplier Submissions</h1>
              <p className="text-muted-foreground">Review and manage supplier onboarding</p>
            </div>
            <Button 
              variant="outline" 
              size="icon"
              onClick={handleSync}
              disabled={isLoading || isSyncing}
              title="Sync data"
            >
              <RefreshCw className={`h-4 w-4 ${(isLoading || isSyncing) ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="container mx-auto px-4 py-6">
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by company name..."
                  value={searchTerm}
                  onChange={(e) => {
                    const value = e.target.value;
                    const validation = adminSearchSchema.safeParse({ searchTerm: value });
                    if (!validation.success) {
                      setSearchError(validation.error.flatten().fieldErrors.searchTerm?.[0] || '');
                    } else {
                      setSearchError('');
                    }
                    setSearchTerm(value);
                  }}
                  className={`pl-10 ${searchError ? "border-destructive" : ""}`}
                />
                {searchError && <p className="absolute top-full left-0 mt-1 text-sm font-medium text-destructive">{searchError}</p>}
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending Review</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="changes-requested">Changes Requested</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Supplier List */}
            <div className="space-y-4">
              {filteredSuppliers.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center">
                    <p className="text-muted-foreground">No suppliers found matching your criteria.</p>
                  </CardContent>
                </Card>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <Card 
                    key={supplier.id}
                    className="cursor-pointer hover:bg-accent/50 transition-colors"
                    onClick={() => navigate(`/admin/supplier/${supplier.id}`)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-4 mb-2">
                            <h3 className="text-lg font-semibold text-foreground">
                              {supplier.company_name}
                            </h3>
                            <StatusBadge variant={getOverallStatusVariant(supplier.overall_status)} />
                          </div>
                          
                          <div className="flex items-center gap-6 text-sm text-muted-foreground">
                            <span>Submitted: {new Date(supplier.created_at).toLocaleDateString()}</span>
                            <span>{supplier.completed_sections} of {supplier.total_sections} Sections Submitted</span>
                            <span>Contact: {supplier.contact_person}</span>
                          </div>
                        </div>
                        
                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
        </div>
      </div>
    </div>
  );
}