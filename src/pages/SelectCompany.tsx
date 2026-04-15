import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Building2, Plane, Plus, LogOut, Loader2, Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export default function SelectCompany() {
  const { companies, selectCompany, isAdmin, isGoogleUser, signOut, companiesLoading, user, loading, isSuperAdmin, mustResetPassword } = useAuth();
  const navigate = useNavigate();
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [companySearchOpen, setCompanySearchOpen] = useState(false);
  // Redirect to login if no user (after logout)
  useEffect(() => {
    if (!loading && !user) {
      navigate('/login', { replace: true });
    }
  }, [loading, user, navigate]);

  // Redirect to reset password if required
  useEffect(() => {
    if (user && mustResetPassword) {
      navigate('/reset-password', { replace: true });
    }
  }, [user, mustResetPassword, navigate]);

  // Super admin (nmurjhani) bypasses company selection - goes directly to dashboard
  // They can switch companies from the header dropdown
  useEffect(() => {
    if (user && !loading && isSuperAdmin) {
      // If no company selected, auto-select first one for super admin
      if (!companiesLoading && companies.length > 0) {
        const savedCompanyId = localStorage.getItem('selectedCompanyId');
        if (!savedCompanyId) {
          selectCompany(companies[0]);
        }
      }
      navigate('/dashboard', { replace: true });
    }
  }, [user, loading, isSuperAdmin, companiesLoading, companies, navigate, selectCompany]);

  // Redirect Google users to dashboard - they bypass company selection
  useEffect(() => {
    if (user && isGoogleUser && !isSuperAdmin) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, isGoogleUser, isSuperAdmin, navigate]);

  // Show loading while checking auth state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Don't render if no user (will redirect to login)
  if (!user) {
    return null;
  }

  // Don't render for super admin (will redirect to dashboard)
  if (isSuperAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const handleProceed = () => {
    const company = companies.find(c => c.id === selectedCompanyId);
    if (company) {
      selectCompany(company);
      navigate('/dashboard');
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="auth-container">
      <div className="auth-card max-w-md">
        <div className="auth-header">
          <div className="auth-logo">
            <Plane className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Select Company</h1>
          <p className="text-sm text-muted-foreground mt-1">Choose the company you want to work with</p>
        </div>

        <div className="space-y-6">
          {companiesLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Loading companies...</p>
            </div>
          ) : companies.length === 0 ? (
            <div className="text-center py-8 px-4 bg-muted/50 rounded-lg border border-border">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-4">
                No companies available. {isAdmin ? 'Create a company to get started.' : 'Contact your administrator.'}
              </p>
              {isAdmin && (
                <Button onClick={() => navigate('/masters/company')} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Company
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Select Company</label>
                <Popover open={companySearchOpen} onOpenChange={setCompanySearchOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={companySearchOpen}
                      className="w-full h-12 justify-between font-normal"
                    >
                      {selectedCompanyId ? (
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center border border-primary/20">
                            <Building2 className="h-4 w-4 text-primary" />
                          </div>
                          <p className="font-medium">{companies.find(c => c.id === selectedCompanyId)?.company_name}</p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Choose a company...</span>
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[350px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search company..." />
                      <CommandList>
                        <CommandEmpty>No company found.</CommandEmpty>
                        <CommandGroup>
                          {companies.map((company) => (
                            <CommandItem
                              key={company.id}
                              value={company.company_name}
                              onSelect={() => {
                                setSelectedCompanyId(company.id);
                                setCompanySearchOpen(false);
                              }}
                            >
                              <Check className={cn("mr-2 h-4 w-4", selectedCompanyId === company.id ? "opacity-100" : "opacity-0")} />
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center border border-primary/20">
                                  <Building2 className="h-4 w-4 text-primary" />
                                </div>
                                <p className="font-medium">{company.company_name}</p>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <Button 
                className="w-full h-11" 
                onClick={handleProceed}
                disabled={!selectedCompanyId}
              >
                Continue to Dashboard
              </Button>
            </div>
          )}

          <div className="pt-4 border-t border-border">
            <Button 
              variant="outline" 
              className="w-full gap-2" 
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
