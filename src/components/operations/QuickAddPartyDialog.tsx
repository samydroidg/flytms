import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConsignorForm, ConsignorFormData } from '@/components/masters/ConsignorForm';
import { ConsigneeForm, ConsigneeFormData } from '@/components/masters/ConsigneeForm';

interface QuickAddPartyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partyType: 'consignor' | 'consignee';
  initialName: string;
  onSubmit: (data: ConsignorFormData | ConsigneeFormData) => Promise<void>;
  isLoading: boolean;
}

export function QuickAddPartyDialog({
  open,
  onOpenChange,
  partyType,
  initialName,
  onSubmit,
  isLoading,
}: QuickAddPartyDialogProps) {
  const partyLabel = partyType === 'consignor' ? 'Consignor' : 'Consignee';

  const handleSubmit = async (data: ConsignorFormData | ConsigneeFormData) => {
    await onSubmit(data);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New {partyLabel}</DialogTitle>
        </DialogHeader>
        
        {partyType === 'consignor' ? (
          <ConsignorForm
            initialData={{ consignor_name: initialName, is_active: true, also_add_as_consignee: true }}
            onSubmit={handleSubmit as (data: ConsignorFormData) => Promise<void>}
            isLoading={isLoading}
            submitLabel={`Add ${partyLabel}`}
          />
        ) : (
          <ConsigneeForm
            initialData={{ consignee_name: initialName, is_active: true, also_add_as_consignor: true }}
            onSubmit={handleSubmit as (data: ConsigneeFormData) => Promise<void>}
            isLoading={isLoading}
            submitLabel={`Add ${partyLabel}`}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
