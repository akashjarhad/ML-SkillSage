-- Complete Database Fix for SkillSage
-- Run this SQL in your Supabase SQL Editor to fix all remaining issues

-- 1. CREATE MISSING TABLES IF THEY DON'T EXIST

-- Create social_links table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.social_links (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    linkedin TEXT,
    github TEXT,
    leetcode TEXT,
    portfolio TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Disable RLS for quiz-related tables to allow backend service to insert
ALTER TABLE public.quizzes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY; -- Keep RLS for user attempts

-- 2. CREATE/UPDATE RLS POLICIES

-- Quiz-related policies (RLS disabled, so these are not needed but kept for reference)
-- If you want to re-enable RLS later, uncomment these policies
/*
DROP POLICY IF EXISTS "Quizzes are viewable by everyone" ON public.quizzes;
CREATE POLICY "Quizzes are viewable by everyone" ON public.quizzes
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Quiz questions are viewable by everyone" ON public.quiz_questions;
CREATE POLICY "Quiz questions are viewable by everyone" ON public.quiz_questions
    FOR SELECT USING (true);
*/

-- Quiz attempts policies (RLS enabled for user privacy)
DROP POLICY IF EXISTS "Users can view their own quiz attempts" ON public.quiz_attempts;
DROP POLICY IF EXISTS "Users can insert their own quiz attempts" ON public.quiz_attempts;

CREATE POLICY "Users can view their own quiz attempts" ON public.quiz_attempts
    FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Users can insert their own quiz attempts" ON public.quiz_attempts
    FOR INSERT WITH CHECK (auth.uid() = student_id);

-- Social links policies
DROP POLICY IF EXISTS "Users can view all social links" ON public.social_links;
DROP POLICY IF EXISTS "Users can insert their own social links" ON public.social_links;
DROP POLICY IF EXISTS "Users can update their own social links" ON public.social_links;
DROP POLICY IF EXISTS "Users can delete their own social links" ON public.social_links;

CREATE POLICY "Users can view all social links" ON public.social_links
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own social links" ON public.social_links
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own social links" ON public.social_links
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own social links" ON public.social_links
    FOR DELETE USING (auth.uid() = user_id);

-- 3. CREATE STORAGE BUCKETS AND POLICIES

-- Create the resumes bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'resumes',
    'resumes',
    false, -- Keep resumes private
    52428800, -- 50MB file size limit
    ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
) ON CONFLICT (id) DO NOTHING;

-- Create avatars bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'avatars',
    'avatars',
    true, -- Public bucket for profile pictures
    5242880, -- 5MB file size limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
) ON CONFLICT (id) DO NOTHING;

-- 4. CLEAR AND RECREATE STORAGE POLICIES

-- Remove all existing storage policies to avoid conflicts
DROP POLICY IF EXISTS "Users can upload their own resumes" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own resumes" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own resumes" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own resumes" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatars" ON storage.objects;

-- Create storage policies for resumes bucket
CREATE POLICY "Users can upload their own resumes" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'resumes' AND 
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Users can view their own resumes" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'resumes' AND 
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Users can update their own resumes" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'resumes' AND 
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Users can delete their own resumes" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'resumes' AND 
        (storage.foldername(name))[1] = auth.uid()::text
    );

-- Create storage policies for avatars bucket
CREATE POLICY "Users can upload their own avatars" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'avatars' AND 
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Anyone can view avatars" ON storage.objects
    FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "Users can update their own avatars" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'avatars' AND 
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Users can delete their own avatars" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'avatars' AND 
        (storage.foldername(name))[1] = auth.uid()::text
    );

-- 5. INSERT MISSING RECORDS FOR CURRENT USER

-- Insert social_links record for the current user
INSERT INTO public.social_links (user_id, created_at, updated_at)
VALUES (
    'e6bef070-a069-470b-9a97-cd44563316be',
    NOW(),
    NOW()
) ON CONFLICT (user_id) DO NOTHING;

-- 6. GRANT PERMISSIONS

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, authenticated, service_role;

-- Grant storage permissions
GRANT ALL ON storage.objects TO authenticated;
GRANT ALL ON storage.buckets TO authenticated;

-- 7. VERIFICATION

-- Verify all tables exist and have data
SELECT 'Profiles:' as table_name, COUNT(*) as count 
FROM public.profiles 
WHERE id = 'e6bef070-a069-470b-9a97-cd44563316be'
UNION ALL
SELECT 'Students:', COUNT(*) 
FROM public.students 
WHERE user_id = 'e6bef070-a069-470b-9a97-cd44563316be'
UNION ALL
SELECT 'Social Links:', COUNT(*) 
FROM public.social_links 
WHERE user_id = 'e6bef070-a069-470b-9a97-cd44563316be';

-- Verify storage buckets
SELECT 'Storage Buckets:' as info, name, public, file_size_limit 
FROM storage.buckets 
WHERE name IN ('resumes', 'avatars');

SELECT 'Setup completed successfully!' as final_status;