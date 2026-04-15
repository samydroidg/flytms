import React, { useRef, useState, useMemo, useCallback } from 'react';
import { UploadProgressBar } from '@/components/ui/upload-progress-bar';
import type { ProgressCallback } from '@/components/masters/CSVUpload';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { 
  Upload, FileText, X, CheckCircle2, AlertCircle, Loader2, 
  ArrowRight, Save, RefreshCw, ChevronDown, ChevronUp 
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Target LR fields that can be mapped
// Note: Either code OR name is acceptable for consignor/consignee
// LR Number and LR Date are auto-generated (not from CSV)
export const TARGET_LR_FIELDS = [
  { value: 'lr_date', label: 'LR Date (DD/MM/YYYY)', required: false, group: 'lr' },
  { value: 'private_marka', label: 'Private Marka (CN No from CSV)', required: false, group: 'lr' },
  { value: 'lr_type', label: 'LR Type (to_pay/paid/tbb)', required: false, group: 'lr' },
  { value: 'mode', label: 'Mode (Product Type)', required: false, group: 'lr' },
  { value: 'load_type', label: 'Load Type (FTL/PTL)', required: false, group: 'lr' },
  { value: 'consignor_code', label: 'Consignor Code', required: false, group: 'consignor' },
  { value: 'consignor_name', label: 'Consignor Name', required: false, group: 'consignor' },
  { value: 'consignee_code', label: 'Consignee Code', required: false, group: 'consignee' },
  { value: 'consignee_name', label: 'Consignee Name', required: false, group: 'consignee' },
  { value: 'material_description', label: 'Material Description', required: false, group: 'item' },
  { value: 'quantity', label: 'Quantity/Packages', required: false, group: 'item' },
  { value: 'weight', label: 'Weight (Kg)', required: false, group: 'item' },
  { value: 'rate', label: 'Rate', required: false, group: 'item' },
  { value: 'invoice_no', label: 'Invoice Number', required: false, group: 'invoice' },
  { value: 'invoice_amount', label: 'Invoice Amount', required: false, group: 'invoice' },
  { value: 'eway_bill_no', label: 'E-Way Bill No', required: false, group: 'invoice' },
  { value: 'vendor_name', label: 'Vendor Name', required: false, group: 'other' },
  { value: 'local_carting_agent_name', label: 'Local Carting Agent', required: false, group: 'other' },
  { value: 'vehicle_number', label: 'Vehicle Number', required: false, group: 'other' },
  { value: 'remarks', label: 'Remarks', required: false, group: 'other' },
] as const;

export type TargetField = typeof TARGET_LR_FIELDS[number]['value'];

interface ColumnMapping {
  sourceColumn: string;
  targetField: TargetField | '';
}

interface SmartCSVImportProps {
  onImport: (data: Record<string, string>[], mappings: Record<string, string>, onProgress?: ProgressCallback) => Promise<{ success: number; errors: string[]; skipped: number }>;
  savedMappings?: { mapping_name: string; source_column: string; target_field: string }[];
  onSaveMappings?: (mappingName: string, mappings: ColumnMapping[]) => Promise<void>;
  existingMappingNames?: string[];
  autoImportAfterMapping?: boolean;
}

export function SmartCSVImport({ 
  onImport, 
  savedMappings = [], 
  onSaveMappings,
  existingMappingNames = [],
  autoImportAfterMapping = true // Default to auto-import
}: SmartCSVImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<Record<string, string>[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [step, setStep] = useState<'upload' | 'map' | 'preview' | 'result'>('upload');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: string[]; skipped: number } | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [newTemplateName, setNewTemplateName] = useState<string>('');
  const [showAllColumns, setShowAllColumns] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parse CSV text into rows
  const parseCSV = useCallback((text: string): { headers: string[]; data: Record<string, string>[] } => {
    const lines = text.split('\n').filter((line) => line.trim());
    if (lines.length < 2) return { headers: [], data: [] };

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const data: Record<string, string>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values: string[] = [];
      let current = '';
      let inQuotes = false;

      for (const char of lines[i]) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(current.trim().replace(/^"|"$/g, ''));
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim().replace(/^"|"$/g, ''));

      const row: Record<string, string> = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      data.push(row);
    }

    return { headers, data };
  }, []);

  // Auto-detect mappings based on header names
  // Configured for specific company CSV format
  const autoDetectMappings = useCallback((headers: string[]): ColumnMapping[] => {
    // Specific column name mappings for the company format
    const exactColumnMatches: Record<string, TargetField> = {
      'consignment note no': 'private_marka',
      'cn booking date': 'lr_date',
      'consignor name': 'consignor_name',
      'consignee code': 'consignee_code',
      'consignee name': 'consignee_name',
      'total no of qty': 'quantity',
      'chargeable weight': 'weight',
      'invoice reference no': 'invoice_no',
      'invoice value': 'invoice_amount',
      'products description': 'mode',
    };

    // Keywords to match for fallback
    const keywordMatches: Record<TargetField, string[]> = {
      'lr_date': ['booking date', 'lr date', 'date', 'lr_date'],
      'private_marka': ['consignment note', 'cn no', 'cnno', 'lr number', 'lrno'],
      'lr_type': ['type', 'pay', 'paid', 'tbb'],
      'mode': ['products description', 'product description', 'mode', 'product type'],
      'load_type': ['load type', 'ftl', 'ptl'],
      'consignor_code': ['consignor code', 'sender code', 'from code'],
      'consignor_name': ['consignor name', 'consignor', 'sender', 'shipper'],
      'consignee_code': ['consignee code', 'receiver code', 'to code'],
      'consignee_name': ['consignee name', 'consignee', 'receiver', 'party'],
      'material_description': ['material', 'description', 'product', 'goods', 'article'],
      'quantity': ['total no of qty', 'qty', 'quantity', 'packages', 'pcs', 'pieces'],
      'weight': ['chargeable weight', 'weight', 'wt', 'kg', 'kgs'],
      'rate': ['rate', 'freight', 'charge'],
      'invoice_no': ['invoice reference', 'invoice no', 'inv no', 'bill no'],
      'invoice_amount': ['invoice value', 'invoice amount', 'inv amount', 'value'],
      'eway_bill_no': ['eway', 'e-way', 'ewb'],
      'vendor_name': ['vendor', 'transporter', 'carrier'],
      'local_carting_agent_name': ['carting agent', 'local agent', 'local carting'],
      'vehicle_number': ['vehicle number', 'vehicle no', 'truck no', 'truck number', 'vehicle'],
      'remarks': ['remarks', 'notes', 'comment'],
    };

    return headers.map((header) => {
      const headerLower = header.toLowerCase().trim();
      
      // Check exact column name matches first (for specific format)
      if (exactColumnMatches[headerLower]) {
        return { sourceColumn: header, targetField: exactColumnMatches[headerLower] };
      }

      // Check keyword matches as fallback
      for (const [field, keywords] of Object.entries(keywordMatches)) {
        for (const keyword of keywords) {
          if (headerLower.includes(keyword.toLowerCase())) {
            return { sourceColumn: header, targetField: field as TargetField };
          }
        }
      }

      return { sourceColumn: header, targetField: '' as const };
    });
  }, []);

  // Apply saved template
  const applyTemplate = useCallback((templateName: string) => {
    const templateMappings = savedMappings.filter(m => m.mapping_name === templateName);
    if (templateMappings.length === 0) return;

    setMappings(prev => 
      prev.map(mapping => {
        const saved = templateMappings.find(t => t.source_column === mapping.sourceColumn);
        return saved ? { ...mapping, targetField: saved.target_field as TargetField } : mapping;
      })
    );
    setSelectedTemplate(templateName);
    toast.success(`Template "${templateName}" applied`);
  }, [savedMappings]);

  // Handle file selection
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.csv')) {
      toast.error('Please select a CSV file');
      return;
    }

    setFile(selectedFile);
    setResult(null);

    try {
      const text = await selectedFile.text();
      const { headers, data } = parseCSV(text);

      if (headers.length === 0 || data.length === 0) {
        toast.error('The CSV file is empty or has no data rows');
        return;
      }

      setCsvHeaders(headers);
      setCsvData(data);
      
      // Auto-detect mappings
      const detectedMappings = autoDetectMappings(headers);
      setMappings(detectedMappings);
      
      setStep('map');
    } catch (error) {
      toast.error('Failed to parse CSV file');
    }
  };

  // Update a mapping
  const updateMapping = (sourceColumn: string, targetField: TargetField | '') => {
    setMappings(prev =>
      prev.map(m =>
        m.sourceColumn === sourceColumn ? { ...m, targetField } : m
      )
    );
    setSelectedTemplate(''); // Clear template selection when manually editing
  };

  // Get mapped data for preview
  const mappedData = useMemo(() => {
    const activeMappings = mappings.filter(m => m.targetField);
    return csvData.slice(0, 5).map(row => {
      const mapped: Record<string, string> = {};
      activeMappings.forEach(({ sourceColumn, targetField }) => {
        if (targetField) {
          mapped[targetField] = row[sourceColumn] || '';
        }
      });
      return mapped;
    });
  }, [csvData, mappings]);

  // Validate mappings - need at least one consignor field and one consignee field
  const validationErrors = useMemo(() => {
    const errors: string[] = [];
    const mappedFields = mappings.filter(m => m.targetField).map(m => m.targetField);
    
    // Check for consignor (either code or name)
    const hasConsignor = mappedFields.includes('consignor_code') || mappedFields.includes('consignor_name');
    if (!hasConsignor) {
      errors.push('Map at least one Consignor field (Code or Name)');
    }
    
    // Check for consignee (either code or name)
    const hasConsignee = mappedFields.includes('consignee_code') || mappedFields.includes('consignee_name');
    if (!hasConsignee) {
      errors.push('Map at least one Consignee field (Code or Name)');
    }

    return errors;
  }, [mappings]);

  // Handle import
  const handleImport = async () => {
    if (validationErrors.length > 0) {
      toast.error('Please map all required fields before importing');
      return;
    }

    setUploading(true);
    setProgress({ current: 0, total: csvData.length });
    try {
      const mappingRecord: Record<string, string> = {};
      mappings.forEach(m => {
        if (m.targetField) {
          mappingRecord[m.sourceColumn] = m.targetField;
        }
      });

      const progressCallback: ProgressCallback = (current, total) => {
        setProgress({ current, total });
      };

      const importResult = await onImport(csvData, mappingRecord, progressCallback);
      setResult(importResult);
      setStep('result');
      setProgress(null);

      if (importResult.success > 0) {
        toast.success(`Successfully imported ${importResult.success} records`);
      }
    } catch (error) {
      toast.error('Import failed');
    } finally {
      setUploading(false);
    }
  };

  // Save current mappings as template
  const handleSaveTemplate = async () => {
    if (!newTemplateName.trim()) {
      toast.error('Please enter a template name');
      return;
    }

    if (existingMappingNames.includes(newTemplateName.trim())) {
      toast.error('A template with this name already exists');
      return;
    }

    const activeMappings = mappings.filter(m => m.targetField);
    if (activeMappings.length === 0) {
      toast.error('No mappings to save');
      return;
    }

    if (onSaveMappings) {
      await onSaveMappings(newTemplateName.trim(), activeMappings);
      setNewTemplateName('');
      toast.success('Template saved successfully');
    }
  };

  // Reset everything
  const reset = () => {
    setFile(null);
    setCsvData([]);
    setCsvHeaders([]);
    setMappings([]);
    setStep('upload');
    setResult(null);
    setSelectedTemplate('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Columns to display (limited or all)
  const displayedMappings = showAllColumns ? mappings : mappings.slice(0, 15);
  const hasMoreColumns = mappings.length > 15;

  return (
    <div className="space-y-6">
      {/* Step 1: Upload */}
      {step === 'upload' && (
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Upload Company Report</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Upload any company CSV report. You'll map the columns in the next step.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer",
              "hover:border-primary hover:bg-primary/5 transition-all duration-200"
            )}
          >
            <Upload className="h-10 w-10 mx-auto mb-4 text-muted-foreground" />
            <p className="text-sm font-medium mb-1">Click to upload CSV file</p>
            <p className="text-xs text-muted-foreground">Any company report format supported</p>
          </div>
        </div>
      )}

      {/* Step 2: Map Columns */}
      {step === 'map' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Map Columns</h3>
              <p className="text-sm text-muted-foreground">
                {file?.name} • {csvData.length} rows • {csvHeaders.length} columns
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={reset}>
              <X className="h-4 w-4 mr-1" /> Cancel
            </Button>
          </div>

          {/* Template Selection */}
          {existingMappingNames.length > 0 && (
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm">Saved Templates</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex gap-2 flex-wrap">
                  {existingMappingNames.map(name => (
                    <Button
                      key={name}
                      variant={selectedTemplate === name ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => applyTemplate(name)}
                    >
                      {name}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Validation Errors */}
          {validationErrors.length > 0 && (
            <div className="bg-destructive/10 text-destructive rounded-lg p-3 text-sm">
              <div className="flex items-center gap-2 font-medium mb-1">
                <AlertCircle className="h-4 w-4" />
                Required Fields Missing
              </div>
              <ul className="list-disc list-inside space-y-0.5">
                {validationErrors.map((error, i) => (
                  <li key={i}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Column Mappings Table */}
          <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-sm">Column Mappings</CardTitle>
              <CardDescription className="text-xs">
                Map source columns from the CSV to LR fields
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-1/3">Source Column</TableHead>
                      <TableHead className="w-16 text-center">
                        <ArrowRight className="h-4 w-4 mx-auto" />
                      </TableHead>
                      <TableHead className="w-1/3">Target LR Field</TableHead>
                      <TableHead className="w-1/3">Sample Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayedMappings.map(({ sourceColumn, targetField }) => (
                      <TableRow key={sourceColumn}>
                        <TableCell className="font-mono text-xs">
                          {sourceColumn}
                        </TableCell>
                        <TableCell className="text-center">
                          <ArrowRight className="h-4 w-4 mx-auto text-muted-foreground" />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={targetField || 'skip'}
                            onValueChange={(value) => updateMapping(sourceColumn, value === 'skip' ? '' : value as TargetField)}
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue placeholder="Skip" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="skip">
                                <span className="text-muted-foreground">-- Skip --</span>
                              </SelectItem>
                              {TARGET_LR_FIELDS.map(field => (
                                <SelectItem key={field.value} value={field.value}>
                                  {field.label}
                                  {field.required && <span className="text-destructive ml-1">*</span>}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground truncate max-w-[150px]">
                          {csvData[0]?.[sourceColumn] || '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
              
              {hasMoreColumns && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => setShowAllColumns(!showAllColumns)}
                >
                  {showAllColumns ? (
                    <>
                      <ChevronUp className="h-4 w-4 mr-1" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4 mr-1" />
                      Show All {mappings.length} Columns
                    </>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Save Template */}
          {onSaveMappings && (
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm">Save as Template</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex gap-2">
                  <Input
                    placeholder="Template name (e.g., Company ABC)"
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                    className="flex-1"
                  />
                  <Button variant="outline" onClick={handleSaveTemplate}>
                    <Save className="h-4 w-4 mr-1" />
                    Save
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            {autoImportAfterMapping ? (
              <Button
                onClick={handleImport}
                disabled={validationErrors.length > 0 || uploading}
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4 mr-1" />
                )}
                {uploading ? 'Importing...' : `Import ${csvData.length} Records`}
              </Button>
            ) : (
              <Button
                onClick={() => setStep('preview')}
                disabled={validationErrors.length > 0}
              >
                Preview Import
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
          {/* Progress Bar */}
          {uploading && progress && (
            <UploadProgressBar current={progress.current} total={progress.total} />
          )}
        </div>
      )}

      {/* Step 3: Preview */}
      {step === 'preview' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Preview Import</h3>
              <p className="text-sm text-muted-foreground">
                Review the first 5 rows before importing all {csvData.length} records
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setStep('map')}>
              <ArrowRight className="h-4 w-4 mr-1 rotate-180" /> Back
            </Button>
          </div>

          <Card>
            <CardContent className="pt-4">
              <ScrollArea className="w-full">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {TARGET_LR_FIELDS.filter(f => mappings.some(m => m.targetField === f.value)).map(field => (
                        <TableHead key={field.value} className="whitespace-nowrap">
                          {field.label}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mappedData.map((row, i) => (
                      <TableRow key={i}>
                        {TARGET_LR_FIELDS.filter(f => mappings.some(m => m.targetField === f.value)).map(field => (
                          <TableCell key={field.value} className="text-xs">
                            {row[field.value] || '-'}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button onClick={handleImport} disabled={uploading}>
              {uploading ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Upload className="h-4 w-4 mr-1" />
              )}
              {uploading ? 'Importing...' : `Import ${csvData.length} Records`}
            </Button>
          </div>
          {/* Progress Bar */}
          {uploading && progress && (
            <UploadProgressBar current={progress.current} total={progress.total} />
          )}
        </div>
      )}

      {/* Step 4: Results */}
      {step === 'result' && result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Import Results</h3>
            <Button variant="outline" size="sm" onClick={reset}>
              <RefreshCw className="h-4 w-4 mr-1" /> Import Another
            </Button>
          </div>

          {result.success > 0 && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
              <CheckCircle2 className="h-5 w-5" />
              <span>{result.success} records imported successfully</span>
            </div>
          )}

          {result.skipped > 0 && (
            <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-3 rounded-lg">
              <AlertCircle className="h-5 w-5" />
              <span>{result.skipped} records skipped (duplicate Private Marka)</span>
            </div>
          )}

          {result.errors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <span>{result.errors.length} errors occurred</span>
              </div>
              <ScrollArea className="h-40">
                <div className="bg-destructive/5 rounded-lg p-3 space-y-1">
                  {result.errors.map((error, index) => (
                    <p key={index} className="text-xs text-destructive">
                      {error}
                    </p>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
