import React, { useState, useRef } from 'react';
import { Upload, X, FileText, Eye, Check, Trash2 } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import { DocumentPreviewModal } from './document-preview-modal';

interface SupabaseFileUploadProps {
  label: string;
  description?: string;
  accept?: string;
  multiple?: boolean;
  value?: string[];
  onFilesChange: (filePaths: string[]) => void;
  className?: string;
  disabled?: boolean;
  supplierName?: string;
  documentCategory?: string;
}

export function SupabaseFileUpload({
  label,
  description,
  accept = ".pdf,.doc,.docx,.jpg,.jpeg,.png",
  multiple = true,
  value = [],
  onFilesChange,
  className = "",
  disabled = false,
  supplierName,
  documentCategory
}: SupabaseFileUploadProps) {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<{ file: File; preview: string | null }[]>([]);
  const [previewModal, setPreviewModal] = useState<{ isOpen: boolean; fileName: string; fileUrl: string; fileType: string }>({
    isOpen: false,
    fileName: '',
    fileUrl: '',
    fileType: ''
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = async (file: File, fileIndex: number = 0): Promise<string | null> => {
    if (!user) return null;

    const fileExt = file.name.split('.').pop();
    
    // Generate filename with supplier name and document category
    let fileName: string;
    if (supplierName && documentCategory) {
      // Clean supplier name and document category for filename
      const cleanSupplierName = supplierName.replace(/[^a-zA-Z0-9]/g, '_');
      const cleanDocCategory = documentCategory.replace(/[^a-zA-Z0-9]/g, '_');
      
      // Add number if multiple files or if fileIndex > 0
      const fileNumber = fileIndex > 0 ? `_${fileIndex + 1}` : (multiple && value.length > 0 ? `_${value.length + fileIndex + 1}` : '');
      fileName = `${cleanSupplierName}_${cleanDocCategory}${fileNumber}.${fileExt}`;
    } else {
      // Fallback to timestamp-based naming
      fileName = `${Date.now()}.${fileExt}`;
    }
    
    const filePath = `${user.id}/${fileName}`;

    const { error } = await supabase.storage
      .from('onboarding-documents')
      .upload(filePath, file);

    if (error) {
      console.error('Upload error:', error);
      showNotification(`Failed to upload ${file.name}: ${error.message}`, 'error');
      return null;
    }

    return filePath;
  };

  const handleFiles = async (files: File[]) => {
    if (!user) {
      showNotification('Please log in to upload files', 'error');
      return;
    }

    if (disabled) return;

    // Filter out files that are already pending (by name and size)
    const newFiles = Array.from(files).filter(file => 
      !pendingFiles.some(pending => 
        pending.file.name === file.name && pending.file.size === file.size
      )
    );

    // Add files to pending list for preview
    const filesWithPreview = await Promise.all(
      newFiles.map(async (file) => {
        let preview = null;
        
        // Create preview for images
        if (file.type.startsWith('image/')) {
          preview = URL.createObjectURL(file);
        }
        
        return { file, preview };
      })
    );

    setPendingFiles(prev => multiple ? [...prev, ...filesWithPreview] : filesWithPreview);
  };

  const finalizePendingUploads = async () => {
    if (!user || pendingFiles.length === 0) return;

    setIsUploading(true);
    const uploadPromises = pendingFiles.map(({ file }, index) => uploadFile(file, index));
    const uploadResults = await Promise.all(uploadPromises);
    
    const successfulUploads = uploadResults.filter(path => path !== null) as string[];
    
    if (successfulUploads.length > 0) {
      const newFiles = multiple ? [...value, ...successfulUploads] : successfulUploads;
      onFilesChange(newFiles);
      showNotification(`Successfully uploaded ${successfulUploads.length} file(s)`, 'success');
    }
    
    // Clean up pending files
    pendingFiles.forEach(({ preview }) => {
      if (preview) URL.revokeObjectURL(preview);
    });
    setPendingFiles([]);
    setIsUploading(false);
  };

  const discardPendingUploads = () => {
    pendingFiles.forEach(({ preview }) => {
      if (preview) URL.revokeObjectURL(preview);
    });
    setPendingFiles([]);
  };

  const removePendingFile = (index: number) => {
    const fileToRemove = pendingFiles[index];
    if (fileToRemove.preview) {
      URL.revokeObjectURL(fileToRemove.preview);
    }
    setPendingFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const removeFile = async (filePath: string) => {
    const newFiles = value.filter(path => path !== filePath);
    onFilesChange(newFiles);

    // Optional: Delete from storage
    const { error } = await supabase.storage
      .from('onboarding-documents')
      .remove([filePath]);

    if (error) {
      console.error('Delete error:', error);
    }
  };

  const previewUploadedFile = async (filePath: string) => {
    const { data } = await supabase.storage
      .from('onboarding-documents')
      .createSignedUrl(filePath, 3600); // 1 hour expiry

    if (data?.signedUrl) {
      setPreviewModal({
        isOpen: true,
        fileName: getFileName(filePath),
        fileUrl: data.signedUrl,
        fileType: filePath.split('.').pop() || ''
      });
    }
  };

  const previewPendingFile = (file: File, preview: string | null) => {
    const fileUrl = preview || URL.createObjectURL(file);
    setPreviewModal({
      isOpen: true,
      fileName: file.name,
      fileUrl,
      fileType: file.type
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileName = (filePath: string) => {
    return filePath.split('/').pop() || filePath;
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <Label htmlFor={label.replace(/\s+/g, '-').toLowerCase()}>{label}</Label>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          isDragOver 
            ? 'border-primary bg-primary/5' 
            : 'border-muted-foreground/25 hover:border-muted-foreground/50'
        } ${isUploading || disabled ? 'opacity-50 pointer-events-none' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleFileSelect}
          className="hidden"
          id={label.replace(/\s+/g, '-').toLowerCase()}
          disabled={isUploading || disabled}
        />
        
        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm text-muted-foreground mb-2">
          {disabled ? 'Files cannot be modified (section approved)' : isUploading ? 'Uploading...' : 'Drag and drop files here, or'}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading || disabled}
        >
          Browse Files
        </Button>
        <p className="text-xs text-muted-foreground mt-2">
          Accepted formats: {accept.replace(/\./g, '').toUpperCase()}
        </p>
      </div>

      {pendingFiles.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Files Ready for Upload:</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                onClick={finalizePendingUploads}
                disabled={isUploading}
                className="h-8"
              >
                <Check className="h-4 w-4 mr-1" />
                Upload All
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={discardPendingUploads}
                disabled={isUploading}
                className="h-8"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Discard All
              </Button>
            </div>
          </div>
          
          {pendingFiles.map(({ file, preview }, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <div className="flex items-center gap-3">
                <FileText className="h-4 w-4 text-blue-600" />
                <div>
                  <span className="text-sm font-medium">{file.name}</span>
                  <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => previewPendingFile(file, preview)}
                  className="h-8 w-8 p-0"
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removePendingFile(index)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {value.length > 0 && (
        <div className="space-y-2">
          <Label>Uploaded Files:</Label>
          {value.map((filePath, index) => (
            <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span className="text-sm">{getFileName(filePath)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => previewUploadedFile(filePath)}
                  className="h-8 w-8 p-0"
                >
                  <Eye className="h-4 w-4" />
                </Button>
                {!disabled && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(filePath)}
                    className="h-8 w-8 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <DocumentPreviewModal
        isOpen={previewModal.isOpen}
        onClose={() => setPreviewModal(prev => ({ ...prev, isOpen: false }))}
        fileName={previewModal.fileName}
        fileUrl={previewModal.fileUrl}
        fileType={previewModal.fileType}
      />
    </div>
  );
}