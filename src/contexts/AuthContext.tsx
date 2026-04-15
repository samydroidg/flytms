import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface Company {
  id: string;
  company_code: string;
  company_name: string;
}

interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  username: string;
  must_reset_password?: boolean;
  is_first_login?: boolean;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: 'admin' | 'user' | null;
  companies: Company[];
  selectedCompany: Company | null;
  loading: boolean;
  companiesLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithUsername: (username: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, metadata: { first_name: string; last_name: string; username: string; dob: string }) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  selectCompany: (company: Company | null) => void;
  isAdmin: boolean;
  isGoogleUser: boolean;
  isSuperAdmin: boolean;
  mustResetPassword: boolean;
  clearPasswordResetFlag: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<'admin' | 'user' | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [mustResetPassword, setMustResetPassword] = useState(false);

  const sendWelcomeEmailForGoogleUser = async (userId: string, email: string, fullName: string) => {
    try {
      console.log('Sending welcome email for Google user:', { userId, email, fullName });
      const { error } = await supabase.functions.invoke('send-welcome-email', {
        body: { user_id: userId, email, full_name: fullName }
      });
      if (error) {
        console.error('Error sending welcome email:', error);
      }
    } catch (err) {
      console.error('Failed to send welcome email:', err);
    }
  };

  const fetchUserData = async (userId: string, currentUser: User) => {
    setCompaniesLoading(true);
    try {
      // Fetch profile with new columns
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileData) {
        setProfile(profileData);
        
        // Check if password reset is required
        if (profileData.must_reset_password) {
          setMustResetPassword(true);
        }

        // Check if this is a super admin via server-side function
        const { data: superAdminCheck } = await supabase
          .rpc('is_super_admin', { _user_id: userId });
        if (superAdminCheck) {
          setIsSuperAdmin(true);
        }
        
        // For Google users on first login, send welcome email
        const isGoogleProvider = currentUser?.app_metadata?.provider === 'google' || 
          currentUser?.identities?.some(identity => identity.provider === 'google');
        
        if (isGoogleProvider && profileData.is_first_login) {
          const fullName = currentUser?.user_metadata?.full_name || 
                          currentUser?.user_metadata?.name || 
                          currentUser?.email?.split('@')[0] || '';
          await sendWelcomeEmailForGoogleUser(userId, currentUser.email || '', fullName);
          setMustResetPassword(true);
        }
      }

      // Fetch role
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .single();

      if (roleData) {
        setRole(roleData.role as 'admin' | 'user');
      }

      // Check if super admin (gets all companies) - use the already-fetched result
      const { data: isSuperAdminUser } = await supabase
        .rpc('is_super_admin', { _user_id: userId });
      // Fetch accessible companies
      if (isSuperAdminUser || roleData?.role === 'admin') {
        // Super admin or admin can see all companies
        const { data: allCompanies } = await supabase
          .from('companies')
          .select('id, company_code, company_name')
          .eq('is_active', true);
        
        if (allCompanies) {
          setCompanies(allCompanies);
        }
      } else {
        const { data: userCompanies } = await supabase
          .from('user_companies')
          .select('company_id, companies(id, company_code, company_name, is_active)')
          .eq('user_id', userId);

        if (userCompanies && userCompanies.length > 0) {
          const companyList = userCompanies
            .map((uc: any) => uc.companies)
            .filter((c: any) => c && c.is_active !== false) as Company[];
          setCompanies(companyList);
        }
      }

      // Restore selected company from localStorage
      const savedCompanyId = localStorage.getItem('selectedCompanyId');
      if (savedCompanyId) {
        const { data: savedCompany } = await supabase
          .from('companies')
          .select('id, company_code, company_name')
          .eq('id', savedCompanyId)
          .single();
        
        if (savedCompany) {
          setSelectedCompany(savedCompany);
        }
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setCompaniesLoading(false);
    }
  };

  useEffect(() => {
    // Use sessionStorage flag to detect fresh page load (refresh / new tab / reopen)
    const isExistingTab = sessionStorage.getItem('fly_tms_active_session');
    // Flag to prevent onAuthStateChange from restoring session during forced signout
    let isForceSigningOut = !isExistingTab;

    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // If we're in the process of force-signing-out on refresh, ignore all events
        if (isForceSigningOut) {
          return;
        }

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Mark this tab as having an active session
          sessionStorage.setItem('fly_tms_active_session', 'true');
          // Use setTimeout to avoid potential race conditions
          setTimeout(() => fetchUserData(session.user.id, session.user), 0);
        } else {
          sessionStorage.removeItem('fly_tms_active_session');
          setProfile(null);
          setRole(null);
          setCompanies([]);
          setSelectedCompany(null);
          setIsSuperAdmin(false);
          setMustResetPassword(false);
        }

        setLoading(false);
      }
    );

    const initAuth = async () => {
      if (!isExistingTab) {
        // Fresh page load - sign out any persisted session so user must log in again
        try {
          await supabase.auth.signOut();
        } catch (e) {
          // ignore
        }
        localStorage.removeItem('selectedCompanyId');
        // Now allow the listener to work for future sign-ins
        isForceSigningOut = false;
        setLoading(false);
        return;
      }

      // Existing tab session - restore normally
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserData(session.user.id, session.user);
      }
      setLoading(false);
    };

    initAuth();

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signInWithUsername = async (username: string, password: string) => {
    try {
      // Look up email by username
      const { data: email, error: lookupError } = await supabase
        .rpc('get_user_email_by_username', { p_username: username });

      if (lookupError || !email) {
        // Generic error to prevent username enumeration
        return { error: new Error('Invalid credentials') };
      }

      // Sign in with the retrieved email
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        // Generic error regardless of actual cause
        return { error: new Error('Invalid credentials') };
      }
      return { error: null };
    } catch (err: any) {
      return { error: new Error('Invalid credentials') };
    }
  };

  const signUp = async (
    email: string, 
    password: string, 
    metadata: { first_name: string; last_name: string; username: string; dob: string }
  ) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    });
    return { error };
  };

  const signOut = async () => {
    // Clear all state BEFORE calling supabase signOut to prevent race conditions
    localStorage.clear();
    sessionStorage.clear();
    setUser(null);
    setSession(null);
    setSelectedCompany(null);
    setCompanies([]);
    setProfile(null);
    setRole(null);
    setIsSuperAdmin(false);
    setMustResetPassword(false);

    // Clear all service worker / PWA caches
    if ('caches' in window) {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
      } catch (e) {
        console.log('Cache clear completed');
      }
    }

    // Unregister service workers so stale cache isn't served
    if ('serviceWorker' in navigator) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(r => r.unregister()));
      } catch (e) {
        console.log('SW unregister completed');
      }
    }

    // Then sign out from Supabase (ignore errors as state is already cleared)
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.log('Sign out completed');
    }
  };

  const selectCompany = (company: Company | null) => {
    setSelectedCompany(company);
    if (company) {
      localStorage.setItem('selectedCompanyId', company.id);
    } else {
      localStorage.removeItem('selectedCompanyId');
    }
  };

  const clearPasswordResetFlag = async () => {
    if (user) {
      await supabase
        .from('profiles')
        .update({ must_reset_password: false })
        .eq('id', user.id);
      setMustResetPassword(false);
    }
  };

  // Check if user signed in via Google OAuth
  const isGoogleUser = user?.app_metadata?.provider === 'google' || 
    user?.identities?.some(identity => identity.provider === 'google') || false;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role,
        companies,
        selectedCompany,
        loading,
        companiesLoading,
        signIn,
        signInWithUsername,
        signUp,
        signOut,
        selectCompany,
        isAdmin: role === 'admin',
        isGoogleUser,
        isSuperAdmin,
        mustResetPassword,
        clearPasswordResetFlag,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
