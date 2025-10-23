
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.31.0";

const API_KEY = Deno.env.get('RESUME_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || 'https://efcrvfqjyubfbfwfroqq.supabase.co';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVmY3J2ZnFqeXViZmJmd2Zyb3FxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNzY2OTIsImV4cCI6MjA3MzY1MjY5Mn0.gn4qXf0xzuT3hqXyXK4FQltHt7OMBEamE7wF6me4Vkc';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  
  try {
    const { resumeUrl, userId } = await req.json();
    
    // Create a Supabase client
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    
    // Fetch the resume content (assuming it's a text-based resume)
    const { data: fileData, error: fileError } = await supabase
      .storage
      .from('resumes')
      .download(resumeUrl.replace('resumes/', ''));
    
    if (fileError) {
      throw new Error(`Failed to fetch resume: ${fileError.message}`);
    }
    
    // Convert file to text
    const text = await fileData.text();
    
    // Make a request to the skill extraction API
    const response = await fetch('https://api.skill-extractor.example/v1/extract', {
      method: 'POST',
      headers: {
  'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        resumeText: text,
      }),
    });
    
    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }
    
    const { skills } = await response.json();
    
    // For now, let's return the extracted skills
    return new Response(JSON.stringify({ skills }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in extract-resume-skills function:', error);
    
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
