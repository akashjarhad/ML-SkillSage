# Resume Upload Issue Fix

## Problem
The resume upload was failing with "Invalid key" error due to:
1. Missing storage buckets in the new Supabase instance
2. Incorrect storage policies
3. Trying to get public URLs from private buckets

## Solution Applied

### 1. Updated Storage Buckets Setup (`setup_storage_buckets.sql`)
- ✅ **Creates `resumes` bucket** (private, 50MB limit, PDF/Word files)
- ✅ **Creates `avatars` bucket** (public, 5MB limit, image files)
- ✅ **Fixed storage policies** with proper syntax
- ✅ **Added DROP POLICY statements** to handle existing policies

### 2. Updated Resume Upload Component (`ResumeUpload.tsx`)
- ✅ **Fixed private bucket handling** - stores file path instead of public URL
- ✅ **Added signed URL generation** for viewing private files
- ✅ **Updated view resume functionality** to handle private bucket access

## Steps to Fix

### 1. Run Storage Setup
```sql
-- Run the updated setup_storage_buckets.sql in Supabase SQL Editor
```

### 2. Test Resume Upload
1. Go to student profile
2. Try uploading a PDF or Word document
3. Should work without "Invalid key" error

### 3. Test Resume Viewing
1. After successful upload
2. Click "View Resume" button
3. Should generate signed URL and open file

## What's Fixed

- ✅ **Storage buckets created** with proper configuration
- ✅ **Storage policies fixed** for user-specific access
- ✅ **Private bucket handling** implemented correctly
- ✅ **Signed URL generation** for secure file access
- ✅ **Error handling** improved

## Expected Behavior

**Upload:**
- User can upload PDF/Word files up to 50MB
- Files stored in private `resumes` bucket under user ID folder
- Success message shows after upload

**View:**
- "View Resume" button generates temporary signed URL
- File opens in new tab securely
- URL expires after 1 hour for security

## File Structure in Storage
```
resumes/
  └── e6bef070-a069-470b-9a97-cd44563316be/
      └── Design_Thinking_Healthcare[1].docx
```

The resume upload should now work correctly! 🎉