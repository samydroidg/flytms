import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  FileText,
  Truck,
  Package,
  Upload,
  BarChart3,
  Building2,
  Users,
  UserCircle,
  MapPin,
  Box,
  IndianRupee,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Plane } from 'lucide-react';

interface NavItem {
  label: string;
  icon: React.ElementType;
  path?: string;
  adminOnly?: boolean;
  requiresCompany?: boolean; // Items that require company access
  children?: NavItem[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  {
    label: 'Operations',
    icon: Truck,
    requiresCompany: true,
    children: [
      { label: 'LR Entry', icon: FileText, path: '/operations/lr-entry', requiresCompany: true },
      { label: 'Manifest', icon: Package, path: '/operations/manifest', requiresCompany: true },
      { label: 'Delivery Update', icon: Truck, path: '/operations/delivery', requiresCompany: true },
      { label: 'Invoicing', icon: FileText, path: '/operations/tbb-invoice', requiresCompany: true },
    ],
  },
  {
    label: 'Reports',
    icon: BarChart3,
    requiresCompany: true,
    children: [
      { label: 'LR Register', icon: FileText, path: '/reports/lr-register', requiresCompany: true },
      { label: 'Manifest Register', icon: Package, path: '/reports/manifest-register', requiresCompany: true },
      { label: 'Trip Cost Report', icon: IndianRupee, path: '/reports/trip-cost', requiresCompany: true },
      { label: 'Pending Delivery', icon: Truck, path: '/reports/pending-delivery', requiresCompany: true },
      { label: 'POD Pending', icon: Upload, path: '/reports/pod-pending', requiresCompany: true },
      { label: 'Customer Report', icon: UserCircle, path: '/reports/customer', requiresCompany: true },
      { label: 'Company Report', icon: Building2, path: '/reports/company', adminOnly: true },
      { label: 'Town Report', icon: MapPin, path: '/reports/town', requiresCompany: true },
      { label: 'Product Report', icon: Box, path: '/reports/product', requiresCompany: true },
      { label: 'Rate Report', icon: IndianRupee, path: '/reports/rate', requiresCompany: true },
      { label: 'Vendor Report', icon: Truck, path: '/reports/vendor', requiresCompany: true },
    ],
  },
  {
    label: 'Masters',
    icon: Building2,
    children: [
      { label: 'Company Master', icon: Building2, path: '/masters/company', adminOnly: true },
      { label: 'Customer Master', icon: UserCircle, path: '/masters/customer', requiresCompany: true },
      { label: 'Town Master', icon: MapPin, path: '/masters/towns', requiresCompany: true },
      { label: 'Product Master', icon: Box, path: '/masters/product', requiresCompany: true },
      { label: 'Rate Master', icon: IndianRupee, path: '/masters/rate', requiresCompany: true },
      { label: 'Vendor Master', icon: Truck, path: '/masters/vendor', requiresCompany: true },
      { label: 'TAT Master', icon: MapPin, path: '/masters/tat', requiresCompany: true },
      { label: 'User Master', icon: Users, path: '/masters/users', adminOnly: true },
    ],
  },
];

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (value: boolean) => void;
}

export function Sidebar({ isCollapsed, setIsCollapsed }: SidebarProps) {
  const { signOut, isAdmin, isGoogleUser, selectedCompany } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['Operations', 'Masters']);

  const toggleGroup = (label: string) => {
    if (isCollapsed) return;
    setExpandedGroups((prev) =>
      prev.includes(label)
        ? prev.filter((g) => g !== label)
        : [...prev, label]
    );
  };

  const handleNavClick = (path?: string) => {
    if (path) {
      navigate(path);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const renderNavItem = (item: NavItem, level = 0) => {
    // Hide admin-only items from non-admins
    if (item.adminOnly && !isAdmin) {
      return null;
    }

    // Hide company-required items from Google users (they have no company)
    if (item.requiresCompany && isGoogleUser) {
      return null;
    }

    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedGroups.includes(item.label);
    const isActive = item.path === location.pathname;
    const Icon = item.icon;

    if (hasChildren) {
      const visibleChildren = item.children?.filter((child) => {
        if (child.adminOnly && !isAdmin) return false;
        if (child.requiresCompany && isGoogleUser) return false;
        return true;
      });

      if (!visibleChildren || visibleChildren.length === 0) {
        return null;
      }

      if (isCollapsed) {
        return (
          <Tooltip key={item.label}>
            <TooltipTrigger asChild>
              <button
                onClick={() => {
                  setIsCollapsed(false);
                  if (!expandedGroups.includes(item.label)) {
                    setExpandedGroups([...expandedGroups, item.label]);
                  }
                }}
                className="sidebar-nav-item w-full collapsed"
              >
                <Icon className="h-5 w-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="font-medium">
              {item.label}
            </TooltipContent>
          </Tooltip>
        );
      }

      return (
        <div key={item.label} className="mb-1">
          <button
            onClick={() => toggleGroup(item.label)}
            className="sidebar-nav-item w-full justify-between"
          >
            <div className="flex items-center gap-3">
              <Icon className="h-5 w-5" />
              <span className="text-sm font-medium">{item.label}</span>
            </div>
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
          {isExpanded && (
            <div className="ml-4 mt-1 space-y-1 border-l border-sidebar-border pl-4">
              {visibleChildren.map((child) => renderNavItem(child, level + 1))}
            </div>
          )}
        </div>
      );
    }

    if (isCollapsed) {
      return (
        <Tooltip key={item.label}>
          <TooltipTrigger asChild>
            <button
              onClick={() => handleNavClick(item.path)}
              className={cn('sidebar-nav-item w-full collapsed', isActive && 'active')}
            >
              <Icon className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="font-medium">
            {item.label}
          </TooltipContent>
        </Tooltip>
      );
    }

    return (
      <button
        key={item.label}
        onClick={() => handleNavClick(item.path)}
        className={cn('sidebar-nav-item w-full', isActive && 'active')}
      >
        <Icon className="h-5 w-5" />
        <span className="text-sm">{item.label}</span>
      </button>
    );
  };

  return (
    <aside 
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-sidebar flex flex-col transition-all duration-300",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className={cn(
        "flex items-center gap-2 px-4 py-4 border-b border-sidebar-border",
        isCollapsed && "justify-center px-2"
      )}>
        <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-primary">
          <Plane className="h-5 w-5 text-primary-foreground" />
        </div>
        {!isCollapsed && (
          <div>
            <h1 className="text-lg font-bold text-sidebar-foreground leading-none">FLY TMS</h1>
            <p className="text-[10px] text-sidebar-foreground/60">Keep Things Moving</p>
          </div>
        )}
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={toggleCollapse}
        className="absolute -right-3 top-20 z-50 flex h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
      >
        {isCollapsed ? (
          <ChevronRight className="h-3 w-3" />
        ) : (
          <ChevronLeft className="h-3 w-3" />
        )}
      </button>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto custom-scrollbar px-3 py-4 space-y-1">
        {navItems.map((item) => renderNavItem(item))}
      </nav>

      {/* Bottom Section */}
      <div className="border-t border-sidebar-border p-3 space-y-1">
        {isCollapsed ? (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => navigate('/settings')}
                  className="sidebar-nav-item w-full collapsed"
                >
                  <Settings className="h-5 w-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="font-medium">
                Settings
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={handleLogout}
                  className="sidebar-nav-item w-full collapsed text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="font-medium">
                Logout
              </TooltipContent>
            </Tooltip>
          </>
        ) : (
          <>
            <button
              onClick={() => navigate('/settings')}
              className="sidebar-nav-item w-full"
            >
              <Settings className="h-5 w-5" />
              <span className="text-sm">Settings</span>
            </button>
            <button
              onClick={handleLogout}
              className="sidebar-nav-item w-full text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-5 w-5" />
              <span className="text-sm">Logout</span>
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
