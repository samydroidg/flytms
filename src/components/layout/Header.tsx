import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Building2, Clock, User, ChevronDown, Check } from 'lucide-react';
import { format } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from '@/components/ui/dropdown-menu';
import { useNavigate } from 'react-router-dom';
import { ScrollArea } from '@/components/ui/scroll-area';

interface HeaderProps {
  isCollapsed: boolean;
}

export function Header({ isCollapsed }: HeaderProps) {
  const { profile, selectedCompany, signOut, isAdmin, isGoogleUser, user, isSuperAdmin, companies, selectCompany } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const handleCompanySelect = (company: typeof selectedCompany) => {
    if (company) {
      selectCompany(company);
    }
  };

  // Get display name - for Google users use email/metadata, otherwise use profile
  const getDisplayName = () => {
    if (isGoogleUser && user) {
      return user.user_metadata?.full_name?.split(' ')[0] || 
             user.user_metadata?.name?.split(' ')[0] || 
             user.email?.split('@')[0] || 
             'User';
    }
    return profile?.first_name || 'User';
  };

  const getFullName = () => {
    if (isGoogleUser && user) {
      return user.user_metadata?.full_name || 
             user.user_metadata?.name || 
             user.email || 
             'User';
    }
    return `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'User';
  };

  // Company switching removed - handled exclusively at login
  const canSwitchCompanies = false;

  return (
    <header 
      className={`fixed top-0 right-0 z-30 bg-card border-b border-border h-16 flex items-center justify-between px-6 transition-all duration-300 ${
        isCollapsed ? 'left-16' : 'left-64'
      }`}
    >
      <div className="flex items-center gap-3">
        <span className="text-lg font-medium text-foreground">
          {getGreeting()}, <span className="text-primary">{getDisplayName()}</span>!
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Date & Time */}
        <div className="hidden md:flex items-center gap-2 text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-lg border border-border">
          <Clock className="h-4 w-4" />
          <span className="text-sm font-medium">
            {format(currentTime, 'dd MMM yyyy')} • {format(currentTime, 'HH:mm')}
          </span>
        </div>

        {/* Selected Company - show for admins and regular users with selected company */}
        {selectedCompany && (
          <div className="flex items-center gap-2 bg-primary/10 text-primary px-3 py-1.5 rounded-lg border border-primary/20">
            <Building2 className="h-4 w-4" />
            <span className="text-sm font-semibold">{selectedCompany.company_name}</span>
          </div>
        )}

        {/* User Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 hover:bg-muted/50 px-2 py-1.5 rounded-lg transition-colors border border-transparent hover:border-border">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <User className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-foreground">
                  {getFullName()}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isSuperAdmin ? 'Super Admin' : isAdmin ? 'Admin' : 'User'}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {/* Company Switcher as Sub-menu */}
            {canSwitchCompanies && companies.length > 0 && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Building2 className="h-4 w-4 mr-2" />
                  {selectedCompany ? 'Switch Company' : 'Select Company'}
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent className="w-56">
                    <ScrollArea className="max-h-[300px]">
                      {companies.map((company) => (
                        <DropdownMenuItem
                          key={company.id}
                          onClick={() => handleCompanySelect(company)}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            <span className="truncate">{company.company_name}</span>
                          </div>
                          {selectedCompany?.id === company.id && (
                            <Check className="h-4 w-4 text-primary" />
                          )}
                        </DropdownMenuItem>
                      ))}
                    </ScrollArea>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            )}
            
            <DropdownMenuItem onClick={() => navigate('/settings')}>
              <User className="h-4 w-4 mr-2" />
              Profile Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive">
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
