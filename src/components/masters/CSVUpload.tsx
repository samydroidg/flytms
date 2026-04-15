import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Download, Upload, FileText, X, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { UploadProgressBar } from '@/components/ui/upload-progress-bar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

export type ProgressCallback = (current: number, total: number) => void;

export interface ValidationResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  errors: { row: number; field: string; message: string }[];
  warnings: { row: number; field: string; message: string }[];
}

interface CSVUploadProps {
  templateHeaders: string[];
  templateFileName: string;
  onUpload: (data: Record<string, string>[], onProgress?: ProgressCallback) => Promise<{ success: number; errors: string[] }>;
  onValidate?: (data: Record<string, string>[]) => Promise<ValidationResult>;
  sampleData?: Record<string, string>[];
}

export function CSVUpload({ templateHeaders, templateFileName, onUpload, onValidate, sampleData }: CSVUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: string[] } | null>(null);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [parsedData, setParsedData] = useState<Record<string, string>[] | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const downloadTemplate = () => {
    let csvContent = templateHeaders.join(',') + '\n';
    
    if (sampleData && sampleData.length > 0) {
      sampleData.forEach((row) => {
        const values = templateHeaders.map((header) => {
          const value = row[header] || '';
          if (value.includes(',') || value.includes('"')) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        });
        csvContent += values.join(',') + '\n';
      });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = templateFileName;
    link.click();
    URL.revokeObjectURL(link.href);

    toast({
      title: 'Template Downloaded',
      description: 'Fill in the template and upload to import data.',
    });
  };

  const parseCSV = (text: string): Record<string, string>[] => {
    const lines = text.split('\n').filter((line) => line.trim());
    if (lines.length < 2) return [];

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

    return data;
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        toast({
          title: 'Invalid File',
          description: 'Please select a CSV file.',
          variant: 'destructive',
        });
        return;
      }
      setFile(selectedFile);
      setResult(null);
      setValidationResult(null);
      setParsedData(null);
    }
  };

  const handleValidate = async () => {
    if (!file || !onValidate) return;
    setValidating(true);
    try {
      const text = await file.text();
      const data = parseCSV(text);
      if (data.length === 0) {
        toast({
          title: 'Empty File',
          description: 'The CSV file is empty or has no data rows.',
          variant: 'destructive',
        });
        setValidating(false);
        return;
      }
      setParsedData(data);
      const vResult = await onValidate(data);
      setValidationResult(vResult);
    } catch {
      toast({
        title: 'Validation Failed',
        description: 'Failed to validate the CSV file.',
        variant: 'destructive',
      });
    } finally {
      setValidating(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setProgress(null);
    try {
      let data: Record<string, string>[];
      if (parsedData) {
        data = parsedData;
      } else {
        const text = await file.text();
        data = parseCSV(text);
      }

      if (data.length === 0) {
        toast({
          title: 'Empty File',
          description: 'The CSV file is empty or has no data rows.',
          variant: 'destructive',
        });
        return;
      }

      setProgress({ current: 0, total: data.length });
      
      const progressCallback: ProgressCallback = (current, total) => {
        setProgress({ current, total });
      };

      const uploadResult = await onUpload(data, progressCallback);
      setResult(uploadResult);
      setProgress(null);
      setValidationResult(null);

      if (uploadResult.success > 0) {
        toast({
          title: 'Import Complete',
          description: `Successfully imported ${uploadResult.success} records.`,
        });
      }

      if (uploadResult.errors.length > 0) {
        toast({
          title: 'Import Warnings',
          description: `${uploadResult.errors.length} records had errors.`,
          variant: 'destructive',
        });
      }
    } catch {
      toast({
        title: 'Import Failed',
        description: 'Failed to process the CSV file.',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setResult(null);
    setValidationResult(null);
    setParsedData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const hasValidationErrors = validationResult && validationResult.invalidRows > 0;
  const isValidationClean = validationResult && validationResult.invalidRows === 0;

  return (
    <div className="space-y-6">
      {/* Download Template */}
      <div className="form-section">
        <h3 className="form-section-title">Step 1: Download Template</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Download the CSV template, fill in your data, and upload it back.
        </p>
        <Button variant="outline" onClick={downloadTemplate} className="gap-2">
          <Download className="h-4 w-4" />
          Download CSV Template
        </Button>
      </div>

      {/* Upload File */}
      <div className="form-section">
        <h3 className="form-section-title">Step 2: Upload Filled CSV</h3>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          className="hidden"
        />

        {!file ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer",
              "hover:border-primary hover:bg-primary/5 transition-all duration-200"
            )}
          >
            <Upload className="h-10 w-10 mx-auto mb-4 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground mb-1">Click to upload CSV file</p>
            <p className="text-xs text-muted-foreground">or drag and drop</p>
          </div>
        ) : (
          <div className="border border-border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(2)} KB
                    {parsedData && ` • ${parsedData.length} rows`}
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={clearFile}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Validating spinner */}
            {validating && (
              <div className="mt-4 flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Validating data...</span>
              </div>
            )}

            {/* Upload button - show only after validation passes or if no validator */}
            {!validating && !result && (
              <div className="mt-4 flex gap-3 flex-wrap">
                {onValidate && (
                  <Button onClick={handleValidate} variant="outline" className="gap-2">
                    <ShieldCheck className="h-4 w-4" />
                    Validate Data
                  </Button>
                )}
                <Button onClick={handleUpload} disabled={uploading} className="gap-2">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploading ? 'Importing...' : `Import Data${parsedData ? ` (${validationResult ? validationResult.validRows : parsedData.length} rows)` : ''}`}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Validation Results */}
      {validationResult && !result && (
        <div className="form-section">
          <h3 className="form-section-title flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Data Validation Report
          </h3>

          {/* Summary */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="rounded-lg border border-border p-3 text-center">
              <div className="text-2xl font-bold text-foreground">{validationResult.totalRows}</div>
              <div className="text-xs text-muted-foreground">Total Rows</div>
            </div>
            <div className={cn(
              "rounded-lg border p-3 text-center",
              validationResult.validRows > 0 ? "border-green-500/30 bg-green-500/5" : "border-border"
            )}>
              <div className="text-2xl font-bold text-green-600">{validationResult.validRows}</div>
              <div className="text-xs text-muted-foreground">Valid</div>
            </div>
            <div className={cn(
              "rounded-lg border p-3 text-center",
              validationResult.invalidRows > 0 ? "border-destructive/30 bg-destructive/5" : "border-border"
            )}>
              <div className="text-2xl font-bold text-destructive">{validationResult.invalidRows}</div>
              <div className="text-xs text-muted-foreground">Invalid</div>
            </div>
          </div>

          {/* Clean validation */}
          {isValidationClean && validationResult.warnings.length === 0 && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-950/20 p-3 rounded-lg">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-medium">All rows passed validation! Ready to import.</span>
            </div>
          )}

          {/* Warnings */}
          {validationResult.warnings.length > 0 && isValidationClean && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-amber-600">
                <AlertCircle className="h-5 w-5" />
                <span className="font-medium">{validationResult.warnings.length} warning(s) — will still import</span>
              </div>
              <ScrollArea className="h-32">
                <div className="bg-amber-50 dark:bg-amber-950/20 rounded-lg p-3 space-y-1">
                  {validationResult.warnings.map((w, i) => (
                    <p key={i} className="text-xs text-amber-700 dark:text-amber-400">
                      <Badge variant="outline" className="mr-1 text-[10px] px-1 py-0">Row {w.row}</Badge>
                      <span className="font-medium">{w.field}:</span> {w.message}
                    </p>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          {/* Errors */}
          {validationResult.errors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <span className="font-medium">{validationResult.errors.length} error(s) found — please fix and re-upload</span>
              </div>
              <ScrollArea className="h-48">
                <div className="bg-destructive/5 rounded-lg p-3 space-y-1">
                  {validationResult.errors.map((err, i) => (
                    <p key={i} className="text-xs text-destructive">
                      <Badge variant="outline" className="mr-1 text-[10px] px-1 py-0 border-destructive/30">Row {err.row}</Badge>
                      <span className="font-medium">{err.field}:</span> {err.message}
                    </p>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      )}

      {/* Progress Bar */}
      {uploading && progress && (
        <div className="mt-4">
          <UploadProgressBar current={progress.current} total={progress.total} />
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="form-section">
          <h3 className="form-section-title">Import Results</h3>
          
          {result.success > 0 && (
            <div className="flex items-center gap-2 text-green-600 mb-3">
              <CheckCircle2 className="h-5 w-5" />
              <span>{result.success} records imported successfully</span>
            </div>
          )}

          {result.errors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <span>{result.errors.length} errors occurred</span>
              </div>
              <div className="max-h-40 overflow-y-auto bg-destructive/5 rounded-lg p-3">
                {result.errors.map((error, index) => (
                  <p key={index} className="text-xs text-destructive mb-1">
                    {error}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
