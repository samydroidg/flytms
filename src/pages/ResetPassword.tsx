import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Plane, Eye, EyeOff, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isFirstLoginReset, setIsFirstLoginReset] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, mustResetPassword, clearPasswordResetFlag, loading: authLoading } = useAuth();

  useEffect(() => {
    // Check if this is a first-login password reset (user is logged in but must reset)
    if (user && mustResetPassword) {
      setIsFirstLoginReset(true);
      return;
    }

    // If user is logged in but doesn't need reset, redirect to dashboard
    if (user && !mustResetPassword && !authLoading) {
      navigate('/dashboard', { replace: true });
      return;
    }

    // If not logged in, check for valid reset session from email link
    if (!user && !authLoading) {
      const checkSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          toast({
            title: 'Invalid Link',
            description: 'The password reset link is invalid or expired.',
            variant: 'destructive',
          });
          navigate('/forgot-password');
        }
      };
      checkSession();
    }
  }, [user, mustResetPassword, authLoading, navigate, toast]);

  const validatePassword = (password: string) => {
    const minLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    return minLength && hasUppercase && hasNumber && hasSymbol;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        title: 'Password Mismatch',
        description: 'Passwords do not match.',
        variant: 'destructive',
      });
      return;
    }

    if (!validatePassword(password)) {
      toast({
        title: 'Weak Password',
        description: 'Password must be at least 8 characters with uppercase, number, and symbol.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        toast({
          title: 'Reset Failed',
          description: error.message,
          variant: 'destructive',
        });
      } else {
        // Clear the password reset flag in the database
        if (isFirstLoginReset) {
          await clearPasswordResetFlag();
        }
        
        setSuccess(true);
        toast({
          title: 'Password Updated',
          description: 'Your password has been reset successfully.',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card text-center">
          <div className="auth-header">
            <div className="mx-auto w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Password Reset!</h1>
            <p className="text-sm text-muted-foreground mt-2">
              Your password has been successfully updated. You can now continue to the dashboard.
            </p>
          </div>

          <Button className="w-full mt-6" onClick={() => navigate(isFirstLoginReset ? '/dashboard' : '/login')}>
            {isFirstLoginReset ? 'Continue to Dashboard' : 'Continue to Login'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <Plane className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            {isFirstLoginReset ? 'Set Your Password' : 'Create New Password'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isFirstLoginReset 
              ? 'For security, please set a new password for your account' 
              : 'Enter your new password below'}
          </p>
        </div>

        {isFirstLoginReset && (
          <div className="mb-4 p-3 bg-warning/10 border border-warning/20 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
            <p className="text-sm text-warning">
              This is your first login. Please change your default password to continue.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">New Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Create a new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
            <p className="text-xs text-muted-foreground">
              Min 8 chars, 1 uppercase, 1 number, 1 symbol
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="Confirm your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-11"
            />
          </div>

          <Button type="submit" className="w-full h-11" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              'Set Password'
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
