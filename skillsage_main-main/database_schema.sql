-- SkillSage Database Setup Script
-- Run this SQL in your Supabase SQL Editor to ensure all policies and triggers are set up correctly

-- Enable RLS on all tables (if not already enabled)
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (read-only for most tables)

-- Quiz-related policies
DROP POLICY IF EXISTS "Quizzes are viewable by everyone" ON public.quizzes;
CREATE POLICY "Quizzes are viewable by everyone" ON public.quizzes
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Quiz questions are viewable by everyone" ON public.quiz_questions;
CREATE POLICY "Quiz questions are viewable by everyone" ON public.quiz_questions
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can view their own quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Users can view their own quiz attempts" ON public.quiz_attempts
    FOR SELECT USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "Users can insert their own quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Users can insert their own quiz attempts" ON public.quiz_attempts
    FOR INSERT WITH CHECK (auth.uid() = student_id);

-- Events policies
DROP POLICY IF EXISTS "Events are viewable by everyone" ON public.events;
CREATE POLICY "Events are viewable by everyone" ON public.events
    FOR SELECT USING (true);

-- Interview session policies
DROP POLICY IF EXISTS "Users can view their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can view their own interview sessions" ON public.interview_sessions
    FOR SELECT USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "Users can insert their own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can insert their own interview sessions" ON public.interview_sessions
    FOR INSERT WITH CHECK (auth.uid() = student_id);

-- Interview message policies
DROP POLICY IF EXISTS "Users can view messages from their sessions" ON public.interview_messages;
CREATE POLICY "Users can view messages from their sessions" ON public.interview_messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions 
            WHERE interview_sessions.id = interview_messages.session_id 
            AND interview_sessions.student_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert messages to their sessions" ON public.interview_messages;
CREATE POLICY "Users can insert messages to their sessions" ON public.interview_messages
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.interview_sessions 
            WHERE interview_sessions.id = interview_messages.session_id 
            AND interview_sessions.student_id = auth.uid()
        )
    );

-- Alumni policies
DROP POLICY IF EXISTS "Alumni profiles are viewable by everyone" ON public.alumni;
CREATE POLICY "Alumni profiles are viewable by everyone" ON public.alumni
    FOR SELECT USING (true);

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, authenticated, service_role;

-- Create some sample quiz data (if tables are empty)
INSERT INTO public.quizzes (title, domain) 
SELECT * FROM (
    VALUES 
        ('JavaScript Fundamentals', 'javascript'),
        ('React Development', 'react'),
        ('Node.js Backend', 'nodejs'),
        ('Python Programming', 'python'),
        ('Data Structures & Algorithms', 'dsa'),
        ('Machine Learning Basics', 'ml'),
        ('Database Management', 'database'),
        ('System Design', 'system-design')
) AS new_quizzes(title, domain)
WHERE NOT EXISTS (SELECT 1 FROM public.quizzes WHERE domain = new_quizzes.domain);

-- Add sample questions for JavaScript quiz (if not exists)
DO $$
DECLARE
    js_quiz_id UUID;
BEGIN
    SELECT id INTO js_quiz_id FROM public.quizzes WHERE domain = 'javascript' LIMIT 1;
    
    IF js_quiz_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.quiz_questions WHERE quiz_id = js_quiz_id) THEN
        INSERT INTO public.quiz_questions (quiz_id, question, options, correct_answer) VALUES
        (js_quiz_id, 'What is the correct way to declare a variable in JavaScript?', '{"A": "var myVar", "B": "variable myVar", "C": "v myVar", "D": "declare myVar"}', 'A'),
        (js_quiz_id, 'Which method is used to add an element to the end of an array?', '{"A": "push()", "B": "add()", "C": "append()", "D": "insert()"}', 'A'),
        (js_quiz_id, 'What does "typeof null" return in JavaScript?', '{"A": "null", "B": "object", "C": "undefined", "D": "string"}', 'B'),
        (js_quiz_id, 'Which operator is used for strict equality comparison?', '{"A": "==", "B": "===", "C": "=", "D": "!="}', 'B'),
        (js_quiz_id, 'What is the result of 3 + "3" in JavaScript?', '{"A": "6", "B": "33", "C": "Error", "D": "NaN"}', 'B');
    END IF;
END $$;

SELECT 'Database setup completed successfully!' as status;