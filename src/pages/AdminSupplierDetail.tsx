import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Building2, DollarSign, Users, Cog, Leaf, Shield, FileText, CheckCircle, XCircle, Eye, Download, Package, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/ui/status-badge";
import { OnboardingCard } from "@/components/onboarding-card";
import { DocumentPreviewModal } from "@/components/ui/document-preview-modal";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNotification } from "@/hooks/useNotification";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SectionData {
  section_id: string;
  status: "pending" | "verified" | "recheck" | "submitted" | "under-verification";
  data?: any;
  files?: string[];
  feedback?: string;
  approved_by?: string;
  approver_name?: string;
}

interface Warehouse {
  id: string;
  name: string;
  address: string;
  contact_number: string;
  email: string;
  storage_size_sqft?: number | null;
}

export default function AdminSupplierDetail() {
  const { supplierId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showNotification } = useNotification();
  
  const [supplierData, setSupplierData] = useState<any>(null);
  const [sections, setSections] = useState<SectionData[]>([]);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedWarehouseIds, setSelectedWarehouseIds] = useState<string[]>([]);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [assignedWarehouses, setAssignedWarehouses] = useState<Warehouse[]>([]);
  const [allocatedStorage, setAllocatedStorage] = useState<Record<string, string>>({});
  const [previewModal, setPreviewModal] = useState<{
    isOpen: boolean;
    fileName: string;
    fileUrl: string;
    fileType: string;
  }>({
    isOpen: false,
    fileName: "",
    fileUrl: "",
    fileType: ""
  });

  const onboardingSections = [
    {
      id: "company-profile-legal",
      title: "Company Profile & Legal",
      icon: Building2,
      subtitle: "Basic company information and legal documentation"
    },
    {
      id: "financial-tax-details",
      title: "Financial & Tax Details",
      icon: DollarSign,
      subtitle: "Financial statements and tax information"
    },
    {
      id: "ownership-disclosures",
      title: "Ownership & Disclosures",
      icon: Users,
      subtitle: "Ultimate beneficial ownership and legal disclosures"
    },
    {
      id: "quality-operations",
      title: "Quality & Operations",
      icon: Cog,
      subtitle: "Quality certifications and operational capabilities"
    },
    {
      id: "compliance-esg",
      title: "Compliance & ESG",
      icon: Leaf,
      subtitle: "Environmental, social, and governance compliance"
    },
    {
      id: "insurance",
      title: "Insurance",
      icon: Shield,
      subtitle: "Insurance coverage and liability protection"
    },
    {
      id: "agreements-pricing",
      title: "Agreements & Pricing",
      icon: FileText,
      subtitle: "Commercial agreements and pricing frameworks"
    }
  ];

  useEffect(() => {
    if (!user) {
      navigate("/admin/login");
      return;
    }
    fetchSupplierData();
    fetchWarehouses();
  }, [user, supplierId, navigate]);

  const fetchWarehouses = async () => {
    try {
      const { data, error } = await supabase
        .from("warehouses")
        .select("id, name, address, contact_number, email, storage_size_sqft")
        .order("name", { ascending: true});

      if (error) throw error;
      setWarehouses((data || []) as unknown as Warehouse[]);
    } catch (error) {
      console.error("Error fetching warehouses:", error);
    }
  };

  const fetchSupplierData = async () => {
    if (!supplierId) return;

    try {
      // Fetch supplier profile
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", supplierId)
        .maybeSingle();

      if (profileError) throw profileError;

      // Fetch assigned warehouses from junction table.
      // If the migration hasn't been applied yet (or RLS blocks it), gracefully fall back
      // to the legacy single-warehouse field on profiles.
      let warehousesList: Warehouse[] = [];
      try {
        const { data: assignedWarehousesData, error: warehousesError } = await (supabase as any)
          .from("supplier_warehouses")
          .select(
            `
            warehouse_id,
            allocated_storage_sqft,
            warehouses:warehouse_id (
              id,
              name,
              address,
              contact_number,
              email,
              storage_size_sqft
            )
          `,
          )
          .eq("user_id", supplierId);

        if (warehousesError) throw warehousesError;

        warehousesList = (assignedWarehousesData || [])
          .map((item: any) => ({
            ...item.warehouses,
            allocated_storage_sqft: item.allocated_storage_sqft
          }))
          .filter((w: any) => w.id) as Warehouse[];
        
        // Initialize allocated storage state
        const storageMap: Record<string, string> = {};
        assignedWarehousesData?.forEach((item: any) => {
          if (item.warehouses?.id) {
            storageMap[item.warehouses.id] = item.allocated_storage_sqft?.toString() || "";
          }
        });
        setAllocatedStorage(storageMap);
      } catch (e) {
        // Legacy fallback (single warehouse)
        const { data: legacyProfile, error: legacyError } = await supabase
          .from("profiles")
          .select(
            `
            assigned_warehouse_id,
            warehouses:assigned_warehouse_id (
              id,
              name,
              address,
              contact_number,
              email,
              storage_size_sqft
            )
          `,
          )
          .eq("user_id", supplierId)
          .maybeSingle();

        if (legacyError) throw legacyError;

        const legacyWarehouse = (legacyProfile as any)?.warehouses;
        if (legacyWarehouse && legacyWarehouse.id) {
          warehousesList = [legacyWarehouse as Warehouse];
        } else {
          warehousesList = [];
        }
      }

      setSupplierData(profile);
      setAssignedWarehouses(warehousesList);
      setSelectedWarehouseIds(warehousesList.map((w) => w.id));

      // Fetch onboarding sections status with approver info
      const { data: sectionsData, error: sectionsError } = await supabase
        .from('onboarding_sections')
        .select('*')
        .eq('user_id', supplierId);

      if (sectionsError) throw sectionsError;

      // Fetch approver names for verified sections
      const approverIds = sectionsData
        ?.filter(s => s.approved_by)
        .map(s => s.approved_by)
        .filter((id, index, self) => self.indexOf(id) === index) || [];

      let approverNames: Record<string, string> = {};
      if (approverIds.length > 0) {
        const { data: staffData } = await supabase
          .from('staff_members')
          .select('user_id, first_name, last_name')
          .in('user_id', approverIds);

        if (staffData) {
          approverNames = staffData.reduce((acc, staff) => {
            acc[staff.user_id] = staff.first_name;
            return acc;
          }, {} as Record<string, string>);
        }

        // Check if admin approved (admin email check)
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        if (currentUser && approverIds.includes(currentUser.id)) {
          approverNames[currentUser.id] = 'Admin';
        }
      }

      // Fetch actual data from each table
      const sectionPromises = onboardingSections.map(async (section) => {
        const tableName = section.id.replace(/-/g, '_') as any;
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .eq('user_id', supplierId)
          .maybeSingle();

        const sectionStatus = sectionsData?.find(s => s.section_id === section.id);
        
        return {
          section_id: section.id,
          status: (sectionStatus?.status || "pending") as "pending" | "verified" | "recheck" | "submitted" | "under-verification",
          data: data || null,
          feedback: sectionStatus?.error_message || "",
          approved_by: sectionStatus?.approved_by || undefined,
          approver_name: sectionStatus?.approved_by ? (approverNames[sectionStatus.approved_by] || 'Unknown') : undefined
        };
      });

      const sectionsWithData = await Promise.all(sectionPromises);

      setSupplierData(profile);
      setSections(sectionsWithData);
    } catch (error) {
      console.error("Failed to fetch supplier data:", error);
      showNotification("Failed to fetch supplier data", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssignWarehouses = async () => {
    if (!supplierId) return;

    try {
      // Get current assignments
      const { data: currentAssignments, error: fetchError } = await (supabase as any)
        .from('supplier_warehouses')
        .select('warehouse_id')
        .eq('user_id', supplierId);

      if (fetchError) throw fetchError;

      const currentWarehouseIds = (currentAssignments || []).map(a => a.warehouse_id);
      
      // Find warehouses to add and remove
      const toAdd = selectedWarehouseIds.filter(id => !currentWarehouseIds.includes(id));
      const toRemove = currentWarehouseIds.filter(id => !selectedWarehouseIds.includes(id));

      // Remove warehouses
      if (toRemove.length > 0) {
        const { error: deleteError } = await (supabase as any)
          .from('supplier_warehouses')
          .delete()
          .eq('user_id', supplierId)
          .in('warehouse_id', toRemove);

        if (deleteError) throw deleteError;
      }

      // Add new warehouses
      if (toAdd.length > 0) {
        const newAssignments = toAdd.map(warehouseId => {
          const allocation = allocatedStorage[warehouseId];
          return {
            user_id: supplierId,
            warehouse_id: warehouseId,
            allocated_storage_sqft: allocation ? parseFloat(allocation) : null
          };
        });

        const { error: insertError } = await (supabase as any)
          .from('supplier_warehouses')
          .insert(newAssignments);

        if (insertError) {
          // Check if error is about storage capacity
          if (insertError.message?.includes('exceeds warehouse capacity')) {
            showNotification(insertError.message, "error");
          } else {
            throw insertError;
          }
          return;
        }
      }

      // Update existing allocations
      for (const warehouseId of selectedWarehouseIds) {
        const allocation = allocatedStorage[warehouseId];
        const { error: updateError } = await (supabase as any)
          .from('supplier_warehouses')
          .update({ allocated_storage_sqft: allocation ? parseFloat(allocation) : null })
          .eq('user_id', supplierId)
          .eq('warehouse_id', warehouseId);

        if (updateError) {
          if (updateError.message?.includes('exceeds warehouse capacity')) {
            showNotification(updateError.message, "error");
          } else {
            throw updateError;
          }
          return;
        }
      }

      showNotification(
        "Warehouses assigned successfully",
        "success"
      );
      setAssignDialogOpen(false);
      setConfirmDialogOpen(false);
      fetchSupplierData();
    } catch (error) {
      console.error("Error assigning warehouses:", error);
      showNotification("Failed to assign warehouses", "error");
    }
  };

  const handleConfirmAssignment = () => {
    setAssignDialogOpen(false);
    setConfirmDialogOpen(true);
  };

  const handleWarehouseToggle = (warehouseId: string) => {
    setSelectedWarehouseIds(prev => 
      prev.includes(warehouseId)
        ? prev.filter(id => id !== warehouseId)
        : [...prev, warehouseId]
    );
    // Clear allocation when unselecting
    if (selectedWarehouseIds.includes(warehouseId)) {
      setAllocatedStorage(prev => {
        const updated = { ...prev };
        delete updated[warehouseId];
        return updated;
      });
    }
  };

  const handleStorageAllocationChange = (warehouseId: string, value: string) => {
    setAllocatedStorage(prev => ({
      ...prev,
      [warehouseId]: value
    }));
  };

  const getAvailableStorage = (warehouseId: string): number | null => {
    const warehouse = warehouses.find(w => w.id === warehouseId);
    if (!warehouse || !warehouse.storage_size_sqft) return null;
    
    // Calculate total allocated storage for this warehouse
    let totalAllocated = 0;
    selectedWarehouseIds.forEach(id => {
      if (id === warehouseId) {
        const allocation = allocatedStorage[id];
        if (allocation) {
          const val = parseFloat(allocation);
          if (!isNaN(val)) totalAllocated += val;
        }
      } else {
        // Check existing allocations for other selected warehouses
        const existingAllocation = allocatedStorage[id];
        if (existingAllocation) {
          const val = parseFloat(existingAllocation);
          if (!isNaN(val)) totalAllocated += val;
        }
      }
    });
    
    // Get current allocations from database (excluding this supplier)
    // For now, we'll rely on the database trigger to prevent over-allocation
    
    return warehouse.storage_size_sqft;
  };

  const handleSectionAction = async (sectionId: string, action: "approve" | "reject") => {
    if (!supplierId) return;

    try {
      const newStatus = action === "approve" ? "verified" : "recheck";
      const errorMessage = action === "reject" ? feedback : null;

      // Update section with approver info
      const updateData: any = {
        status: newStatus,
        error_message: errorMessage,
        updated_at: new Date().toISOString()
      };

      if (action === "approve") {
        updateData.approved_by = user?.id;
      }

      const { error } = await supabase
        .from('onboarding_sections')
        .update(updateData)
        .eq('user_id', supplierId)
        .eq('section_id', sectionId);

      if (error) throw error;

      // Send email notification
      try {
        await fetch('https://frmkrbjdreaghhkkffrz.supabase.co/functions/v1/send-status-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZybWtyYmpkcmVhZ2hoa2tmZnJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczNjMwNzIsImV4cCI6MjA3MjkzOTA3Mn0.ITNCnrpEiM0Lg1obO0j_0tG4FrtvMJGJaV7ryV-Fpp0`,
          },
          body: JSON.stringify({
            user_id: supplierId,
            section_id: sectionId,
            status: newStatus,
            feedback: errorMessage
          })
        });
      } catch (emailError) {
        console.error('Failed to send email notification:', emailError);
        // Don't fail the main action if email fails
      }

      // Update local state
      setSections(prev => prev.map(section => 
        section.section_id === sectionId 
          ? { ...section, status: newStatus as any, feedback: errorMessage || "" }
          : section
      ));

      setExpandedSection(null);
      setFeedback("");
      
      showNotification(
        `Section ${action === "approve" ? "approved" : "rejected"} successfully`,
        "success"
      );
    } catch (error) {
      showNotification(`Failed to ${action} section`, "error");
    }
  };

  const handleOverallAction = async (action: "approve" | "reject") => {
    if (!supplierId) return;

    try {
      // Update all sections to the same status
      const newStatus = action === "approve" ? "verified" : "recheck";
      const errorMessage = action === "reject" ? "Overall supplier rejection" : null;
      
      // Update all sections using the database function for consistency
      for (const section of onboardingSections) {
        await supabase.rpc('update_onboarding_status', {
          p_user_id: supplierId,
          p_section_id: section.id,
          p_status: newStatus,
          p_error_message: errorMessage
        });

        // Send email notification for each section
        try {
          await fetch('https://frmkrbjdreaghhkkffrz.supabase.co/functions/v1/send-status-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZybWtyYmpkcmVhZ2hoa2tmZnJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczNjMwNzIsImV4cCI6MjA3MjkzOTA3Mn0.ITNCnrpEiM0Lg1obO0j_0tG4FrtvMJGJaV7ryV-Fpp0`,
            },
            body: JSON.stringify({
              user_id: supplierId,
              section_id: section.id,
              status: newStatus,
              feedback: errorMessage
            })
          });
        } catch (emailError) {
          console.error(`Failed to send email for section ${section.id}:`, emailError);
        }
      }

      showNotification(
        `Supplier ${action === "approve" ? "approved" : "rejected"} successfully`,
        "success"
      );
      
      navigate("/admin/dashboard");
    } catch (error) {
      showNotification(`Failed to ${action} supplier`, "error");
    }
  };

  const handlePreviewDocument = async (filePath: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('onboarding-documents')
        .createSignedUrl(filePath, 60 * 60); // 1 hour expiry

      if (error) throw error;

      const fileName = filePath.split('/').pop() || 'Document';
      const fileExtension = fileName.split('.').pop()?.toLowerCase() || '';
      
      setPreviewModal({
        isOpen: true,
        fileName,
        fileUrl: data.signedUrl,
        fileType: fileExtension
      });
    } catch (error) {
      showNotification("Failed to load document preview", "error");
    }
  };

  const handleDownloadAllDocuments = async () => {
    if (!supplierId) return;

    setIsDownloading(true);
    try {
      const response = await fetch('https://frmkrbjdreaghhkkffrz.supabase.co/functions/v1/download-supplier-documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZybWtyYmpkcmVhZ2hoa2tmZnJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczNjMwNzIsImV4cCI6MjA3MjkzOTA3Mn0.ITNCnrpEiM0Lg1obO0j_0tG4FrtvMJGJaV7ryV-Fpp0`,
        },
        body: JSON.stringify({ supplierId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Download failed');
      }

      // Convert response to blob
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${supplierData?.company_name || 'Supplier'}_Documents.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      showNotification("Documents downloaded successfully", "success");
    } catch (error) {
      console.error("Download error:", error);
      showNotification("Failed to download documents", "error");
    } finally {
      setIsDownloading(false);
    }
  };

  // Define expected fields for each section
  const getExpectedFields = (sectionId: string) => {
    const fieldsMap: Record<string, string[]> = {
      'company-profile-legal': [
        'company_name', 'registration_number', 'business_address', 'city', 'country', 
        'phone_number', 'email', 'industry', 'website', 'incorporation_docs', 
        'articles_docs', 'licenses_docs'
      ],
      'financial-tax-details': [
        'tax_id', 'bank_info', 'tax_residency_docs', 'withholding_tax_docs', 
        'financial_statements_docs', 'creditworthiness_docs'
      ],
      'ownership-disclosures': ['ubo_docs', 'litigation_docs'],
      'quality-operations': [
        'quality_manual_docs', 'quality_certs_docs', 'test_reports_docs', 'ppap_docs', 
        'calibration_docs', 'certificates_origin_docs', 'industry_certs_docs', 'export_license_docs'
      ],
      'compliance-esg': [
        'environmental_permits_docs', 'carbon_footprint_docs', 'safety_data_docs', 
        'worker_safety_docs', 'human_rights_docs', 'anti_bribery_docs', 'conflict_minerals_docs', 
        'csr_policies_docs', 'data_protection_docs'
      ],
      'insurance': ['general_liability_docs', 'professional_indemnity_docs', 'cyber_liability_docs'],
      'agreements-pricing': ['delivery_terms', 'pricing_docs', 'sla_docs', 'framework_docs', 'nda_docs']
    };
    return fieldsMap[sectionId] || [];
  };

  const renderSectionData = (section: SectionData) => {
    const expectedFields = getExpectedFields(section.section_id);
    const data = section.data || {};
    
    if (expectedFields.length === 0) {
      return <p className="text-muted-foreground">No field definition available</p>;
    }

    return (
      <div className="space-y-4">
        {expectedFields.map((key) => {
          const value = data[key];
          
          if (key === 'id' || key === 'user_id' || key === 'created_at' || key === 'updated_at') {
            return null;
          }

          // Handle array fields (documents)
          if (key.endsWith('_docs')) {
            return (
              <div key={key} className="space-y-2">
                <p className="font-medium capitalize">{key.replace(/_/g, ' ')}:</p>
                 {Array.isArray(value) && value.length > 0 ? (
                   <div className="space-y-1">
                     {value.map((file, index) => (
                       <div key={index} className="flex items-center justify-between text-sm p-2 bg-muted/30 rounded">
                         <div className="flex items-center gap-2">
                           <span>📄</span>
                           <span className="font-medium">{file.split('/').pop()}</span>
                         </div>
                         <Button
                           size="sm"
                           variant="outline"
                           onClick={() => handlePreviewDocument(file)}
                           className="h-7"
                         >
                           <Eye className="h-3 w-3 mr-1" />
                           Preview
                         </Button>
                       </div>
                     ))}
                   </div>
                ) : (
                  <p className="text-muted-foreground text-sm italic">No documents uploaded</p>
                )}
              </div>
            );
          }

          // Handle text fields
          return (
            <div key={key} className="space-y-1">
              <p className="font-medium capitalize">{key.replace(/_/g, ' ')}:</p>
              {value && typeof value === 'string' && value.trim() ? (
                <p className="text-muted-foreground">{value}</p>
              ) : (
                <p className="text-muted-foreground text-sm italic">Not provided</p>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading supplier details...</p>
        </div>
      </div>
    );
  }

  // Check if all sections are approved
  const allSectionsApproved = sections.length > 0 && sections.every(s => s.status === "verified");

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/admin/dashboard")}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  {supplierData?.company_name || "Supplier Details"}
                </h1>
                <p className="text-muted-foreground">Review supplier submission</p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleDownloadAllDocuments}
                disabled={isDownloading}
              >
                <Download className="h-4 w-4 mr-2" />
                {isDownloading ? "Downloading..." : "Download All Documents"}
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleOverallAction("reject")}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject Supplier
              </Button>
              <Button
                onClick={() => handleOverallAction("approve")}
                disabled={allSectionsApproved}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve Supplier
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">
        <div className="space-y-4">
          {onboardingSections.map((sectionConfig) => {
            const sectionData = sections.find(s => s.section_id === sectionConfig.id);
            const isExpanded = expandedSection === sectionConfig.id;

            return (
              <div key={sectionConfig.id}>
                <OnboardingCard
                  title={sectionConfig.title}
                  icon={sectionConfig.icon}
                  status={sectionData?.status || "pending"}
                  subtitle={sectionConfig.subtitle}
                  onClick={() => setExpandedSection(isExpanded ? null : sectionConfig.id)}
                />

                {isExpanded && (
                  <Card className="mt-2 ml-4">
                    <CardHeader>
                      <CardTitle className="text-lg">Section Details</CardTitle>
                      <CardDescription>Review submitted data and documents</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Section Data */}
                      <div>
                        <h4 className="font-semibold mb-3">Submitted Information:</h4>
                        {renderSectionData(sectionData!)}
                      </div>

                      {/* Approved By Info */}
                      {sectionData?.status === 'verified' && sectionData?.approver_name && (
                        <div className="p-3 bg-primary/10 rounded-lg">
                          <p className="text-sm font-medium text-primary">Approved by:</p>
                          <p className="text-sm text-muted-foreground mt-1">{sectionData.approver_name}</p>
                        </div>
                      )}

                      {/* Feedback */}
                      {sectionData?.feedback && (
                        <div className="p-3 bg-destructive/10 rounded-lg">
                          <p className="text-sm font-medium text-destructive">Previous Feedback:</p>
                          <p className="text-sm text-muted-foreground mt-1">{sectionData.feedback}</p>
                        </div>
                      )}

                      {/* Admin Actions */}
                      <div className="border-t pt-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Button
                            size="sm"
                            onClick={() => handleSectionAction(sectionConfig.id, "approve")}
                            disabled={sectionData?.status === 'verified'}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            {sectionData?.status === 'verified' ? 'Already Approved' : 'Approve Section'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (feedback.trim()) {
                                handleSectionAction(sectionConfig.id, "reject");
                              } else {
                                showNotification("Please provide feedback for rejection", "error");
                              }
                            }}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Request Revision
                          </Button>
                        </div>
                        
                        <Textarea
                          placeholder="Reason for revision (supplier will see this)"
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                          className="w-full"
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            );
          })}
        </div>

        {/* Assign Warehouse Section */}
        <Card className="mt-6 overflow-hidden border-2 border-primary/10">
          <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10 border-b">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              <CardTitle>Warehouse Assignment</CardTitle>
            </div>
            <CardDescription>
              Manage warehouse responsible for this supplier's inventory
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {assignedWarehouses.length > 0 ? (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        <Package className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-foreground">
                          Assigned Warehouses ({assignedWarehouses.length})
                        </h3>
                        <p className="text-sm text-muted-foreground">Multiple warehouses can be assigned</p>
                      </div>
                    </div>
                    
                    <div className="grid gap-4">
                      {assignedWarehouses.map((warehouse) => {
                        const allocation = allocatedStorage[warehouse.id];
                        return (
                          <div key={warehouse.id} className="rounded-lg bg-muted/30 p-4 border">
                            <h4 className="font-semibold mb-3">{warehouse.name}</h4>
                            <div className="grid gap-2">
                              <div className="flex items-center gap-2 text-sm">
                                <div className="flex h-8 w-8 items-center justify-center rounded bg-background">
                                  <span className="text-base">📍</span>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">Address</p>
                                  <p className="font-medium">{warehouse.address}</p>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-2 text-sm">
                                <div className="flex h-8 w-8 items-center justify-center rounded bg-background">
                                  <span className="text-base">📞</span>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">Contact Number</p>
                                  <p className="font-medium">{warehouse.contact_number}</p>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-2 text-sm">
                                <div className="flex h-8 w-8 items-center justify-center rounded bg-background">
                                  <span className="text-base">📧</span>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">Email Address</p>
                                  <p className="font-medium">{warehouse.email}</p>
                                </div>
                              </div>

                              {warehouse.storage_size_sqft && (
                                <div className="flex items-center gap-2 text-sm">
                                  <div className="flex h-8 w-8 items-center justify-center rounded bg-background">
                                    <span className="text-base">📦</span>
                                  </div>
                                  <div>
                                    <p className="text-xs text-muted-foreground">Total Capacity</p>
                                    <p className="font-medium">{warehouse.storage_size_sqft.toLocaleString()} sq ft</p>
                                  </div>
                                </div>
                              )}

                              {allocation && parseFloat(allocation) > 0 && (
                                <div className="flex items-center gap-2 text-sm">
                                  <div className="flex h-8 w-8 items-center justify-center rounded bg-background">
                                    <span className="text-base">✓</span>
                                  </div>
                                  <div>
                                    <p className="text-xs text-muted-foreground">Allocated Storage</p>
                                    <p className="font-medium">{parseFloat(allocation).toLocaleString()} sq ft</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedWarehouseIds(assignedWarehouses.map(w => w.id));
                      // Initialize allocated storage from current assignments
                      const storageMap: Record<string, string> = {};
                      assignedWarehouses.forEach(w => {
                        const allocation = allocatedStorage[w.id];
                        if (allocation) {
                          storageMap[w.id] = allocation;
                        }
                      });
                      setAllocatedStorage(storageMap);
                      setAssignDialogOpen(true);
                    }}
                    disabled={!allSectionsApproved}
                    className="shrink-0 hover-scale"
                  >
                    Modify
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 animate-fade-in">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                  <Package className="h-10 w-10 text-muted-foreground" />
                </div>
                <p className="mb-4 text-center text-muted-foreground">
                  No warehouses assigned yet
                </p>
                <Button
                  onClick={() => {
                    setSelectedWarehouseIds([]);
                    setAssignDialogOpen(true);
                  }}
                  disabled={!allSectionsApproved}
                  className="hover-scale"
                >
                  <Package className="h-4 w-4 mr-2" />
                  Assign Warehouses
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assign Warehouses Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Assign Warehouses
            </DialogTitle>
            <DialogDescription>
              Select warehouses and allocate storage capacity for this supplier
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {warehouses.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  No warehouses available. Add warehouses in the Warehouses page first.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">
                      <span className="truncate">
                        {selectedWarehouseIds.length === 0
                          ? "Select warehouses"
                          : `${selectedWarehouseIds.length} warehouse${selectedWarehouseIds.length > 1 ? "s" : ""} selected`}
                      </span>
                      <span className="text-muted-foreground text-sm">▼</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[var(--radix-dropdown-menu-trigger-width)] max-h-72 overflow-y-auto">
                    <DropdownMenuCheckboxItem
                      checked={selectedWarehouseIds.length === warehouses.length}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedWarehouseIds(warehouses.map((w) => w.id));
                        } else {
                          setSelectedWarehouseIds([]);
                          setAllocatedStorage({});
                        }
                      }}
                    >
                      Select all
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuSeparator />
                    {warehouses.map((warehouse) => (
                      <DropdownMenuCheckboxItem
                        key={warehouse.id}
                        checked={selectedWarehouseIds.includes(warehouse.id)}
                        onCheckedChange={() => handleWarehouseToggle(warehouse.id)}
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="font-medium truncate">{warehouse.name}</span>
                          <span className="text-xs text-muted-foreground truncate">{warehouse.address}</span>
                          {warehouse.storage_size_sqft && (
                            <span className="text-xs text-muted-foreground">
                              Capacity: {warehouse.storage_size_sqft.toLocaleString()} sq ft
                            </span>
                          )}
                        </div>
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                {selectedWarehouseIds.length > 0 && (
                  <div className="space-y-4">
                    <div className="rounded-lg border bg-muted/30 p-3">
                      <p className="text-sm font-medium mb-2">Selected Warehouses:</p>
                      <div className="flex flex-wrap gap-2">
                        {warehouses
                          .filter((w) => selectedWarehouseIds.includes(w.id))
                          .map((w) => (
                            <span
                              key={w.id}
                              className="group relative inline-flex items-center gap-1 text-xs rounded-full bg-background border px-2 py-1 pr-1 hover:pr-1 transition-all"
                            >
                              <span>{w.name}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleWarehouseToggle(w.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 transition-opacity ml-1 rounded-full hover:bg-destructive/10 p-0.5 hover:text-destructive"
                                aria-label={`Remove ${w.name}`}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <p className="text-sm font-medium">Storage Allocation (sq ft):</p>
                      {selectedWarehouseIds.map((warehouseId) => {
                        const warehouse = warehouses.find(w => w.id === warehouseId);
                        if (!warehouse) return null;
                        
                        return (
                          <div key={warehouseId} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label htmlFor={`storage-${warehouseId}`} className="text-sm">
                                {warehouse.name}
                              </Label>
                              {warehouse.storage_size_sqft && (
                                <span className="text-xs text-muted-foreground">
                                  Capacity: {warehouse.storage_size_sqft.toLocaleString()} sq ft
                                </span>
                              )}
                            </div>
                            <Input
                              id={`storage-${warehouseId}`}
                              type="number"
                              step="0.01"
                              min="0"
                              max={warehouse.storage_size_sqft || undefined}
                              value={allocatedStorage[warehouseId] || ""}
                              onChange={(e) => handleStorageAllocationChange(warehouseId, e.target.value)}
                              placeholder="Enter allocated storage (optional)"
                            />
                            {warehouse.storage_size_sqft && (
                              <p className="text-xs text-muted-foreground">
                                Leave empty to allocate entire capacity
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setAssignDialogOpen(false);
                setSelectedWarehouseIds(assignedWarehouses.map(w => w.id));
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleConfirmAssignment}
              disabled={warehouses.length === 0}
            >
              Confirm ({selectedWarehouseIds.length} selected)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Confirm Assignment
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedWarehouseIds.length > 0
                ? `Are you sure you want to assign ${selectedWarehouseIds.length} warehouse${selectedWarehouseIds.length > 1 ? 's' : ''} to this supplier?`
                : `Are you sure you want to remove all warehouse assignments?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedWarehouseIds(assignedWarehouses.map(w => w.id))}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleAssignWarehouses}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        isOpen={previewModal.isOpen}
        onClose={() => setPreviewModal({ ...previewModal, isOpen: false })}
        fileName={previewModal.fileName}
        fileUrl={previewModal.fileUrl}
        fileType={previewModal.fileType}
      />
    </div>
  );
}