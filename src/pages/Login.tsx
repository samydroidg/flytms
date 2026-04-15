import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Plane, Eye, EyeOff, User, Building2, Check, ChevronsUpDown, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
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
import { cn } from '@/lib/utils';

interface LoginCompany {
  id: string;
  company_code: string;
  company_name: string;
}

export default function Login() {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signInWithUsername, selectCompany } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Post-login company selection state
  const [loginPhase, setLoginPhase] = useState<'credentials' | 'selecting_company'>('credentials');
  const [userCompanies, setUserCompanies] = useState<LoginCompany[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [companySearchOpen, setCompanySearchOpen] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await signInWithUsername(userId, password);

    if (error) {
      toast({
        title: 'Login Failed',
        description: error.message,
        variant: 'destructive',
      });
      setLoading(false);
      return;
    }

    // After successful login, check user's companies
    setLoadingCompanies(true);
    try {
      // Get the current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/select-company'); return; }

      // Check if super admin or admin
      const [superAdminRes, roleRes] = await Promise.all([
        supabase.rpc('is_super_admin', { _user_id: user.id }),
        supabase.from('user_roles').select('role').eq('user_id', user.id).single(),
      ]);

      const isSuperAdmin = superAdminRes.data === true;
      const isAdmin = roleRes.data?.role === 'admin';

      let activeCompanies: LoginCompany[] = [];

      if (isSuperAdmin || isAdmin) {
        // Admin/Super admin see all active companies
        const { data: allCompanies } = await supabase
          .from('companies')
          .select('id, company_code, company_name')
          .eq('is_active', true);
        activeCompanies = (allCompanies || []) as LoginCompany[];
      } else {
        // Regular user - check assigned companies
        const { data: ucData } = await supabase
          .from('user_companies')
          .select('company_id, companies(id, company_code, company_name, is_active)')
          .eq('user_id', user.id);

        activeCompanies = (ucData || [])
          .map((uc: any) => uc.companies)
          .filter((c: any) => c && c.is_active !== false) as LoginCompany[];
      }

      if (activeCompanies.length === 0) {
        toast({ title: 'Login Successful', description: 'Welcome to FLY TMS!' });
        navigate('/select-company');
      } else if (activeCompanies.length === 1) {
        // Single company - auto select and go to dashboard
        selectCompany(activeCompanies[0]);
        toast({ title: 'Login Successful', description: 'Welcome to FLY TMS!' });
        navigate('/dashboard');
      } else {
        // Multiple companies - show inline company selection
        setUserCompanies(activeCompanies);
        setLoginPhase('selecting_company');
      }
    } catch {
      navigate('/select-company');
    } finally {
      setLoadingCompanies(false);
      setLoading(false);
    }
  };

  const handleCompanyProceed = () => {
    const company = userCompanies.find(c => c.id === selectedCompanyId);
    if (company) {
      selectCompany(company);
      toast({ title: 'Login Successful', description: 'Welcome to FLY TMS!' });
      navigate('/dashboard');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <Plane className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">FLY TMS</h1>
          <p className="text-sm text-muted-foreground mt-1">Keep Things Moving</p>
        </div>

        {loginPhase === 'credentials' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userId" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                User ID
              </Label>
              <Input
                id="userId"
                type="text"
                placeholder="Enter your User ID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full h-11 font-semibold" disabled={loading}>
              {loading ? (loadingCompanies ? 'Loading...' : 'Signing in...') : 'Sign In'}
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Select Company
              </Label>
              <Popover open={companySearchOpen} onOpenChange={setCompanySearchOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className="w-full h-12 justify-between font-normal"
                  >
                    {selectedCompanyId ? (
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center border border-primary/20">
                          <Building2 className="h-4 w-4 text-primary" />
                        </div>
                        <p className="font-medium">{userCompanies.find(c => c.id === selectedCompanyId)?.company_name}</p>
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
                        {userCompanies.map((company) => (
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
              className="w-full h-11 font-semibold"
              onClick={handleCompanyProceed}
              disabled={!selectedCompanyId}
            >
              Continue to Dashboard
            </Button>
          </div>
        )}

        <div className="mt-4">
          <button
            type="button"
            onClick={() => navigate('/forgot-password')}
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            Forgot Password?
          </button>
        </div>

        <div className="mt-6 pt-6 border-t border-border text-center">
          <p className="text-xs text-muted-foreground">
            Contact your administrator for account access
          </p>
        </div>
      </div>
    </div>
  );
}
