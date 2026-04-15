import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Plane, Mail, Phone, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleEmailReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({
        title: 'Email Required',
        description: 'Please enter your email address.',
        variant: 'destructive',
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: 'Invalid Email',
        description: 'Please enter a valid email address.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      // Call edge function that validates user exists before sending reset link
      const { data, error } = await supabase.functions.invoke('reset-password', {
        body: {
          email: email.trim().toLowerCase(),
          redirectTo: `${window.location.origin}/reset-password`,
        },
      });

      if (error) {
        toast({
          title: 'Reset Failed',
          description: error.message || 'Failed to send reset link.',
          variant: 'destructive',
        });
        return;
      }

      if (data?.error === 'not_registered') {
        toast({
          title: 'Email Not Registered',
          description: data.message || 'No account found with this email address.',
          variant: 'destructive',
        });
        return;
      }

      if (data?.error) {
        toast({
          title: 'Reset Failed',
          description: data.message || data.error,
          variant: 'destructive',
        });
        return;
      }

      setSent(true);
      toast({
        title: 'Reset Link Sent',
        description: 'Check your email for the password reset link.',
      });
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

  const handlePhoneReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || phone.length !== 10) {
      toast({
        title: 'Invalid Phone',
        description: 'Please enter a valid 10-digit mobile number.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      // Call edge function that validates user exists before sending OTP
      const { data, error } = await supabase.functions.invoke('reset-password', {
        body: {
          phone: phone,
          redirectTo: `${window.location.origin}/reset-password`,
        },
      });

      if (error) {
        toast({
          title: 'OTP Failed',
          description: error.message || 'Failed to send OTP.',
          variant: 'destructive',
        });
        return;
      }

      if (data?.error === 'not_registered') {
        toast({
          title: 'Mobile Not Registered',
          description: data.message || 'No account found with this mobile number.',
          variant: 'destructive',
        });
        return;
      }

      if (data?.error === 'phone_not_configured') {
        toast({
          title: 'Phone OTP Unavailable',
          description: data.message || 'Phone OTP is not configured. Please use email reset.',
          variant: 'destructive',
        });
        return;
      }

      if (data?.error) {
        toast({
          title: 'OTP Failed',
          description: data.message || data.error,
          variant: 'destructive',
        });
        return;
      }

      setSent(true);
      toast({
        title: 'OTP Sent',
        description: 'Check your phone for the OTP.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Phone OTP is not configured. Please use email reset.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="auth-container">
        <div className="auth-card text-center">
          <div className="auth-header">
            <div className="mx-auto w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Check Your Inbox</h1>
            <p className="text-sm text-muted-foreground mt-2">
              We've sent a password reset link to your email. Click the link to reset your password.
            </p>
          </div>

          <div className="space-y-4 mt-6">
            <Button variant="outline" className="w-full gap-2" onClick={() => setSent(false)}>
              <Mail className="h-4 w-4" />
              Try Different Email
            </Button>
            <Button variant="ghost" className="w-full gap-2" onClick={() => navigate('/login')}>
              <ArrowLeft className="h-4 w-4" />
              Back to Login
            </Button>
          </div>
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
          <h1 className="text-2xl font-bold text-foreground">Reset Password</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Choose how you want to reset your password
          </p>
        </div>

        <Tabs defaultValue="email" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="email" className="gap-2">
              <Mail className="h-4 w-4" />
              Email
            </TabsTrigger>
            <TabsTrigger value="phone" className="gap-2">
              <Phone className="h-4 w-4" />
              Mobile OTP
            </TabsTrigger>
          </TabsList>

          <TabsContent value="email" className="mt-6">
            <form onSubmit={handleEmailReset} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11"
                />
              </div>
              <Button type="submit" className="w-full h-11" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Reset Link'
                )}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="phone" className="mt-6">
            <form onSubmit={handlePhoneReset} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Mobile Number</Label>
                <div className="flex gap-2">
                  <div className="flex items-center justify-center px-3 bg-muted border border-border rounded-lg text-sm font-medium">
                    +91
                  </div>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="h-11"
                    maxLength={10}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full h-11" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  'Send OTP'
                )}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Note: Mobile OTP requires SMS provider configuration
              </p>
            </form>
          </TabsContent>
        </Tabs>

        <div className="mt-6 pt-6 border-t border-border text-center">
          <button
            onClick={() => navigate('/login')}
            className="text-sm text-primary hover:underline font-medium inline-flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}
