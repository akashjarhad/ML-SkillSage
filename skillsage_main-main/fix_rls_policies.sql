-- Fix RLS Policies for Profile Creation
-- Run this SQL in your Supabase SQL Editor

-- Drop existing policies that might be conflicting
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

-- Create new comprehensive policies for profiles table
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can delete their own profile" ON public.profiles
    FOR DELETE USING (auth.uid() = id);

-- Also manually insert the missing profile for the current user
INSERT INTO public.profiles (id, first_name, last_name, role, created_at, updated_at)
VALUES (
    'e6bef070-a069-470b-9a97-cd44563316be',
    'Akash',
    'Jarhad', 
    'student',
    NOW(),
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    updated_at = NOW();

-- Insert student record for the user (required for student dashboard)
INSERT INTO public.students (user_id, prn, department, year, is_placed, is_seda, created_at, updated_at)
VALUES (
    'e6bef070-a069-470b-9a97-cd44563316be',
    'JN24UML001', -- You can change this PRN as needed
    'Computer Engineering', -- Change department as needed
    'TY', -- Change year as needed
    false,
    false,
    NOW(),
    NOW()
) ON CONFLICT (user_id) DO UPDATE SET
    updated_at = NOW();

-- Verify both records were created
SELECT 'Profile created successfully!' as status, 
       id, first_name, last_name, role 
FROM public.profiles 
WHERE id = 'e6bef070-a069-470b-9a97-cd44563316be';

SELECT 'Student record created!' as status,
       user_id, prn, department, year
FROM public.students
WHERE user_id = 'e6bef070-a069-470b-9a97-cd44563316be';

-- Also check if students table exists and has proper policies
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'students') THEN
        -- Create policies for students table if they don't exist
        DROP POLICY IF EXISTS "Students can view all profiles" ON public.students;
        DROP POLICY IF EXISTS "Users can insert their own student record" ON public.students;
        DROP POLICY IF EXISTS "Users can update their own student record" ON public.students;
        
        CREATE POLICY "Students can view all profiles" ON public.students
            FOR SELECT USING (true);
            
        CREATE POLICY "Users can insert their own student record" ON public.students
            FOR INSERT WITH CHECK (auth.uid() = user_id);
            
        CREATE POLICY "Users can update their own student record" ON public.students
            FOR UPDATE USING (auth.uid() = user_id);
    END IF;
END $$;

SELECT 'RLS policies updated successfully!' as final_status;