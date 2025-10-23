// Test Supabase Connection
// Run this in the browser console to verify the connection

import { supabase } from './src/integrations/supabase/client';

// Test the connection
supabase.from('profiles').select('count', { count: 'exact', head: true })
  .then(({ count, error }) => {
    if (error) {
      console.error('❌ Supabase connection failed:', error.message);
    } else {
      console.log('✅ Supabase connected successfully! Found', count, 'profiles');
      console.log('🔗 Database URL:', supabase.supabaseUrl);
    }
  })
  .catch(err => {
    console.error('❌ Connection test failed:', err);
  });

// Test authentication
supabase.auth.getUser()
  .then(({ data, error }) => {
    if (error && error.message !== 'Invalid JWT') {
      console.error('❌ Auth check failed:', error.message);
    } else {
      console.log('✅ Auth system working. Current user:', data.user ? data.user.email : 'No user logged in');
    }
  });

console.log('🧪 Supabase connection test started...');
console.log('📊 Environment check:');
console.log('  - VITE_SUPABASE_URL:', import.meta.env.VITE_SUPABASE_URL || 'Not set');
console.log('  - NEXT_PUBLIC_SUPABASE_URL:', import.meta.env.NEXT_PUBLIC_SUPABASE_URL || 'Not set');
console.log('  - VITE_SUPABASE_ANON_KEY:', import.meta.env.VITE_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Not set');
console.log('  - NEXT_PUBLIC_SUPABASE_ANON_KEY:', import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Not set');