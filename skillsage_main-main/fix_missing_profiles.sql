-- Fix Missing Profile Issue
-- Run this SQL in your Supabase SQL Editor

-- First, manually insert the missing profile for the existing user
INSERT INTO public.profiles (id, first_name, last_name, role, created_at, updated_at)
VALUES (
    'e6bef070-a069-470b-9a97-cd44563316be',
    'Akash',
    'Jarhad', 
    'student',
    NOW(),
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Create or replace the function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, first_name, last_name, role, created_at, updated_at)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'firstName', COALESCE(NEW.raw_user_meta_data->>'first_name', '')),
        COALESCE(NEW.raw_user_meta_data->>'lastName', COALESCE(NEW.raw_user_meta_data->>'last_name', '')),
        COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
        NOW(),
        NOW()
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if it exists and create a new one
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Also create a function to backfill any other missing profiles
CREATE OR REPLACE FUNCTION public.backfill_missing_profiles()
RETURNS TABLE(inserted_count bigint) AS $$
BEGIN
    INSERT INTO public.profiles (id, first_name, last_name, role, created_at, updated_at)
    SELECT 
        au.id,
        COALESCE(au.raw_user_meta_data->>'firstName', COALESCE(au.raw_user_meta_data->>'first_name', '')),
        COALESCE(au.raw_user_meta_data->>'lastName', COALESCE(au.raw_user_meta_data->>'last_name', '')),
        COALESCE(au.raw_user_meta_data->>'role', 'student'),
        au.created_at,
        au.updated_at
    FROM auth.users au
    LEFT JOIN public.profiles p ON au.id = p.id
    WHERE p.id IS NULL;
    
    GET DIAGNOSTICS inserted_count = ROW_COUNT;
    RETURN NEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Run the backfill function to catch any other missing profiles
SELECT public.backfill_missing_profiles() as profiles_created;

-- Verify the profile was created
SELECT 'Profile check:' as status, COUNT(*) as profile_count 
FROM public.profiles 
WHERE id = 'e6bef070-a069-470b-9a97-cd44563316be';

SELECT 'Setup completed successfully!' as final_status;