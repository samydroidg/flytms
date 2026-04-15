import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    })

    // Verify admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user: requestingUser }, error: authError } = await supabaseAdmin.auth.getUser(token)
    
    if (authError || !requestingUser) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { data: roleData } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', requestingUser.id)
      .single()

    if (!roleData || roleData.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Only admins can manage users' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { action, user_id, role, company_ids, password } = await req.json()

    if (!user_id) {
      return new Response(
        JSON.stringify({ error: 'User ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Prevent self-deletion/demotion
    if (user_id === requestingUser.id && (action === 'delete' || role === 'user')) {
      return new Response(
        JSON.stringify({ error: 'Cannot delete or demote yourself' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (action === 'delete') {
      // Delete user from auth (cascades to profiles, roles, companies)
      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user_id)
      
      if (deleteError) {
        return new Response(
          JSON.stringify({ error: deleteError.message }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      return new Response(
        JSON.stringify({ success: true, message: 'User deleted' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (action === 'update') {
      // Update role if provided
      if (role) {
        await supabaseAdmin
          .from('user_roles')
          .update({ role })
          .eq('user_id', user_id)
      }

      // Update company assignments if provided
      if (company_ids !== undefined) {
        // Remove existing assignments
        await supabaseAdmin
          .from('user_companies')
          .delete()
          .eq('user_id', user_id)

        // Add new assignments
        if (company_ids.length > 0) {
          const companyInserts = company_ids.map((companyId: string) => ({
            user_id,
            company_id: companyId
          }))

          await supabaseAdmin
            .from('user_companies')
            .insert(companyInserts)
        }
      }

      // Update password if provided
      if (password) {
        // Validate password length
        if (password.length < 6) {
          return new Response(
            JSON.stringify({ error: 'Password must be at least 6 characters long' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        console.log('Updating password for user:', user_id)
        
        try {
          const { data: updateData, error: pwError } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
            password: password
          })

          if (pwError) {
            console.error('Password update error:', JSON.stringify(pwError))
            
            // Handle specific error cases
            let errorMessage = pwError.message
            const errorCode = (pwError as any).code
            const errorReasons = (pwError as any).reasons
            
            if (errorCode === 'weak_password') {
              if (errorReasons?.includes('pwned')) {
                errorMessage = 'This password has been found in data breaches. Please use a more unique password that has not been compromised.'
              } else {
                errorMessage = 'Password is too weak. Use at least 8 characters with uppercase, lowercase, numbers, and special characters.'
              }
            } else if (pwError.message?.includes('same_password')) {
              errorMessage = 'New password must be different from the current password.'
            }
            
            return new Response(
              JSON.stringify({ error: errorMessage }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            )
          }
          
          console.log('Password updated successfully for user:', user_id)
        } catch (pwCatchError: any) {
          console.error('Password update catch error:', pwCatchError)
          return new Response(
            JSON.stringify({ error: `Password update failed: ${pwCatchError.message || 'Unknown error'}` }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }
      }

      return new Response(
        JSON.stringify({ success: true, message: 'User updated' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
