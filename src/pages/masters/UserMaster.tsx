import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { UserForm, type UserFormData } from '@/components/masters/UserForm';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Users,
  Search,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
  FileText,
  FormInput,
  Shield,
  Building2,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';


export default function UserMaster() {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({
    role: 'user' as 'admin' | 'user',
    company_ids: [] as string[],
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch companies
  const { data: companies = [] } = useQuery({
    queryKey: ['companies-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('companies')
        .select('id, company_code, company_name')
        .eq('is_active', true)
        .order('company_name');
      if (error) throw error;
      return data;
    },
  });

  // Fetch users with profiles and roles
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users-list'],
    queryFn: async () => {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('first_name');
      
      if (profilesError) throw profilesError;

      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');
      
      if (rolesError) throw rolesError;

      const { data: userCompanies, error: ucError } = await supabase
        .from('user_companies')
        .select('user_id, company_id, companies(company_code, company_name)');
      
      if (ucError) throw ucError;

      return profiles.map((profile) => {
        const userRole = roles?.find((r) => r.user_id === profile.id);
        const userCompanyList = userCompanies?.filter((uc) => uc.user_id === profile.id) || [];
        
        return {
          ...profile,
          role: userRole?.role || 'user',
          companies: userCompanyList.map((uc) => uc.companies),
          company_ids: userCompanyList.map((uc) => uc.company_id),
        };
      });
    },
  });

  // Create user mutation
  const createMutation = useMutation({
    mutationFn: async (formData: UserFormData) => {
      const response = await supabase.functions.invoke('create-user', {
        body: formData,
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-list'] });
      toast({ title: 'User Created', description: 'User has been created successfully.' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Update user mutation
  const updateMutation = useMutation({
    mutationFn: async ({ user_id, role, company_ids, password }: { 
      user_id: string; 
      role: string; 
      company_ids: string[];
      password?: string;
    }) => {
      const response = await supabase.functions.invoke('manage-user', {
        body: { 
          action: 'update', 
          user_id, 
          role, 
          company_ids,
          ...(password && { password })
        },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-list'] });
      toast({ title: 'User Updated', description: 'User has been updated successfully.' });
      setIsEditDialogOpen(false);
      setEditingUser(null);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Delete user mutation
  const deleteMutation = useMutation({
    mutationFn: async (user_id: string) => {
      const response = await supabase.functions.invoke('manage-user', {
        body: { action: 'delete', user_id },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-list'] });
      toast({ title: 'User Deleted', description: 'User has been deleted.' });
      setDeleteUserId(null);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Toggle active status
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-list'] });
      toast({ title: 'Status Updated' });
    },
  });

  const handleEdit = (user: any) => {
    setEditingUser(user);
    setEditFormData({
      role: user.role,
      company_ids: user.company_ids || [],
      password: '',
    });
    setShowPassword(false);
    setIsEditDialogOpen(true);
  };

  const handleCompanyToggle = (companyId: string) => {
    setEditFormData((prev) => ({
      ...prev,
      company_ids: prev.company_ids.includes(companyId)
        ? prev.company_ids.filter((id) => id !== companyId)
        : [...prev.company_ids, companyId],
    }));
  };

  const handleUpdateSubmit = async () => {
    if (!editingUser) return;
    await updateMutation.mutateAsync({
      user_id: editingUser.id,
      role: editFormData.role,
      company_ids: editFormData.company_ids,
      ...(editFormData.password && { password: editFormData.password }),
    });
  };

  const filteredUsers = users.filter(
    (user: any) =>
      user.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" />
            User Master
          </h1>
          <p className="text-muted-foreground">Manage user accounts and access</p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="list" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="list" className="gap-2">
              <FileText className="h-4 w-4" />
              User List
            </TabsTrigger>
            <TabsTrigger value="create" className="gap-2">
              <FormInput className="h-4 w-4" />
              Create User
            </TabsTrigger>
          </TabsList>

          {/* User List Tab */}
          <TabsContent value="list" className="mt-6">
            <div className="dashboard-card">
              <div className="flex items-center gap-4 mb-6">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {filteredUsers.length} of {users.length} users
                </p>
              </div>

              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No users found</p>
                </div>
              ) : (
                <>
                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Username</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Companies</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredUsers.map((user: any) => (
                          <TableRow key={user.id}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={user.avatar_url || ''} alt={user.first_name} />
                                  <AvatarFallback className="text-xs">
                                    {user.first_name?.[0]}{user.last_name?.[0]}
                                  </AvatarFallback>
                                </Avatar>
                                <span>{user.first_name} {user.last_name}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {user.username}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={user.role === 'admin' ? 'default' : 'secondary'}
                                className="gap-1"
                              >
                                <Shield className="h-3 w-3" />
                                {user.role}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {user.companies?.length > 0 ? (
                                  user.companies.slice(0, 2).map((c: any, idx: number) => (
                                    <Badge key={idx} variant="outline" className="text-xs">
                                      <Building2 className="h-3 w-3 mr-1" />
                                      {c?.company_code}
                                    </Badge>
                                  ))
                                ) : (
                                  <span className="text-muted-foreground text-sm">-</span>
                                )}
                                {user.companies?.length > 2 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{user.companies.length - 2}
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className={`status-badge ${user.is_active ? 'delivered' : 'cancelled'}`}>
                                {user.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </TableCell>
                            <TableCell className="text-right sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEdit(user)}
                                  title="Edit user"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() =>
                                    toggleActiveMutation.mutate({
                                      id: user.id,
                                      is_active: !user.is_active,
                                    })
                                  }
                                  title="Toggle status"
                                >
                                  {user.is_active ? (
                                    <ToggleRight className="h-4 w-4 text-success" />
                                  ) : (
                                    <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteUserId(user.id)}
                                  className="text-destructive hover:text-destructive"
                                  title="Delete user"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Mobile Card View */}
                  <div className="md:hidden space-y-3">
                    {filteredUsers.map((user: any) => (
                      <div key={user.id} className="p-4 border rounded-lg bg-card space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12">
                              <AvatarImage src={user.avatar_url || ''} alt={user.first_name} />
                              <AvatarFallback>
                                {user.first_name?.[0]}{user.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div className="space-y-0.5">
                              <p className="font-medium text-foreground">
                                {user.first_name} {user.last_name}
                              </p>
                              <p className="text-sm text-muted-foreground">@{user.username}</p>
                            </div>
                          </div>
                          <span className={`status-badge ${user.is_active ? 'delivered' : 'cancelled'}`}>
                            {user.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={user.role === 'admin' ? 'default' : 'secondary'}
                            className="gap-1"
                          >
                            <Shield className="h-3 w-3" />
                            {user.role}
                          </Badge>
                          {user.companies?.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {user.companies.slice(0, 2).map((c: any, idx: number) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  <Building2 className="h-3 w-3 mr-1" />
                                  {c?.company_code}
                                </Badge>
                              ))}
                              {user.companies?.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                  +{user.companies.length - 2}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-1 pt-2 border-t">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(user)}
                            className="gap-1"
                          >
                            <Edit2 className="h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              toggleActiveMutation.mutate({
                                id: user.id,
                                is_active: !user.is_active,
                              })
                            }
                            className="gap-1"
                          >
                            {user.is_active ? (
                              <>
                                <ToggleRight className="h-4 w-4" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <ToggleLeft className="h-4 w-4" />
                                Activate
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteUserId(user.id)}
                            className="text-destructive hover:text-destructive gap-1"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </TabsContent>

          {/* Create User Tab */}
          <TabsContent value="create" className="mt-6">
            <UserForm
              onSubmit={async (data) => await createMutation.mutateAsync(data)}
              isLoading={createMutation.isPending}
              submitLabel="Create User"
            />
          </TabsContent>
        </Tabs>

        {/* Edit User Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
              <DialogDescription>
                {editingUser?.first_name} {editingUser?.last_name} ({editingUser?.username})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* Role */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Role
                </Label>
                <Select
                  value={editFormData.role}
                  onValueChange={(value: 'admin' | 'user') =>
                    setEditFormData((prev) => ({ ...prev, role: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Password Reset */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Reset Password (leave empty to keep current)
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={editFormData.password}
                    onChange={(e) =>
                      setEditFormData((prev) => ({ ...prev, password: e.target.value }))
                    }
                    placeholder="Enter new password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Company Assignment */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Assigned Companies
                </Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {companies.map((company) => (
                    <label
                      key={company.id}
                      className="flex items-center gap-3 p-2 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer"
                    >
                      <Checkbox
                        checked={editFormData.company_ids.includes(company.id)}
                        onCheckedChange={() => handleCompanyToggle(company.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{company.company_name}</p>
                        <p className="text-xs text-muted-foreground">{company.company_code}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateSubmit} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteUserId} onOpenChange={() => setDeleteUserId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete User?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. The user will be permanently deleted along with all their data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteUserId && deleteMutation.mutate(deleteUserId)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
