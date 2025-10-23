# Profile Missing Issue - Fix Instructions

## Problem
User exists in Supabase authentication but doesn't have a corresponding record in the `profiles` table, causing 406 errors.

## Solution Options

### Option 1: Run SQL Script (Recommended)
1. Go to your Supabase dashboard
2. Navigate to **SQL Editor**
3. Run the script from `fix_missing_profiles.sql`

This will:
- Create the missing profile for user `e6bef070-a069-470b-9a97-cd44563316be`
- Set up proper triggers for future user registrations
- Backfill any other missing profiles

### Option 2: Manual Profile Creation
If you prefer to create manually, run this SQL:

```sql
INSERT INTO public.profiles (id, first_name, last_name, role, created_at, updated_at)
VALUES (
    'e6bef070-a069-470b-9a97-cd44563316be',
    'Akash',
    'Jarhad', 
    'student',
    NOW(),
    NOW()
);
```

### Option 3: Let the App Auto-Create (Updated Code)
The AuthContext has been updated to automatically create missing profiles when users login. Simply refresh the browser after the user logs in.

## What Was Fixed

1. **AuthContext.tsx** - Now automatically creates missing profiles
2. **Database trigger** - Ensures new users get profiles automatically
3. **Backfill function** - Catches any existing users without profiles

## Verification

After running the fix, you should see:
- User profile appears in the `profiles` table
- No more 406 errors in the browser console
- User can access the application normally

## Test the Fix

1. Run the SQL script
2. Refresh the frontend application
3. Login with the user again
4. Check browser console - should see "User profile loaded" instead of errors

The application should now work properly for this user and all future users!