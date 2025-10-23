import express from 'express';
import { OpenAI } from 'openai';
import { supabase } from '../supabase/client';

const router = express.Router();

// Initialize OpenAI only if API key is available
let openai: OpenAI | null = null;
if (process.env.OPEN_AI_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPEN_AI_KEY,
  });
}

interface QuizQuestion {
  question: string;
  options: { A: string; B: string; C: string; D: string };
  correct_answer: string;
}

const generateQuizHandler = async (req: any, res: any) => {
  const { domain } = req.query;

  if (!domain || typeof domain !== 'string') {
    return res.status(400).json({ message: 'Domain is required.' });
  }

  try {
    // 🧠 Always generate a new quiz with fresh questions
    // Create a new quiz entry with timestamp to make it unique
    const timestamp = new Date().toISOString();
    const quizTitle = `${getDomainTitle(domain)} - ${new Date().toLocaleString()}`;
    
    const { data: newQuiz, error: createError } = await supabase
      .from('quizzes')
      .insert({ 
        domain, 
        title: quizTitle
      })
      .select('id')
      .single();

    if (createError) {
      throw new Error(`Error creating quiz: ${createError.message}`);
    }

    const quizId = newQuiz.id;

    // 🧠 Generate new questions using OpenAI or fallback to mock data
    if (!openai) {
      // Fallback to mock questions when OpenAI is not available
      const mockQuestions = generateMockQuestions(domain);
      const questionsToInsert = mockQuestions.map((q: QuizQuestion, index: number) => ({
        quiz_id: quizId,
        question: q.question,
        options: q.options,
        correct_answer: q.correct_answer,
        question_order: index + 1,
      }));

      const { error: insertError } = await supabase
        .from('quiz_questions')
        .insert(questionsToInsert);

      if (insertError) {
        throw new Error(`Error inserting questions: ${insertError.message}`);
      }

      const { data: insertedQuestions, error: fetchError } = await supabase
        .from('quiz_questions')
        .select('id, question, options, correct_answer, question_order, quiz_id')
        .eq('quiz_id', quizId)
        .order('question_order', { ascending: true });

      if (fetchError) {
        throw new Error(`Error fetching inserted questions: ${fetchError.message}`);
      }

      return res.json(insertedQuestions);
    }

    // Use OpenAI for quiz generation with randomization
    const randomSeed = Math.floor(Math.random() * 1000);
    const prompt = `Generate exactly 10 unique and varied multiple-choice questions about "${domain}". 
Make sure the questions are different from typical basic questions and cover various aspects of ${domain}.
Include both beginner and intermediate level questions.
Each question should have 4 options (A, B, C, D), and specify the correct answer.
Random seed: ${randomSeed} (use this to ensure variety)

Format your response as a JSON array of 10 objects like:
[
  {
    "question": "What is Linux?",
    "options": {
      "A": "An OS",
      "B": "A programming language",
      "C": "A database",
      "D": "A cloud service"
    },
    "correct_answer": "A"
  },
  ...
]
Return ONLY the JSON array.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2000,
      temperature: 0.7,
    });

    const rawResponse = response.choices[0]?.message?.content?.trim();

    if (!rawResponse) {
      throw new Error('OpenAI returned empty response.');
    }

    console.log('OpenAI raw response:', rawResponse);

    // Remove ```json or backticks if wrapped
    const cleanedResponse = rawResponse
      .replace(/^```json\s*/i, '')
      .replace(/```$/, '')
      .trim();

    let quizQuestions: QuizQuestion[];
    try {
      const parsed = JSON.parse(cleanedResponse);
      quizQuestions = Array.isArray(parsed) ? parsed : [];

      if (quizQuestions.length !== 10) {
        throw new Error('Expected exactly 10 questions from OpenAI.');
      }
    } catch (jsonError) {
      console.error('JSON Parsing Error:', jsonError);
      console.error('Response Text:', cleanedResponse);
      return res.status(500).json({ message: 'Invalid JSON format from OpenAI.' });
    }

    // Prepare for insertion
    const questionsToInsert = quizQuestions.map((q, index) => ({
      quiz_id: quizId,
      question: q.question,
      options: q.options,
      correct_answer: q.correct_answer,
      question_order: index + 1,
    }));

    const { error: insertError } = await supabase
      .from('quiz_questions')
      .insert(questionsToInsert);

    if (insertError) {
      throw new Error(`Error inserting questions: ${insertError.message}`);
    }

    const { data: insertedQuestions, error: fetchError } = await supabase
      .from('quiz_questions')
      .select('id, question, options, correct_answer, question_order, quiz_id')
      .eq('quiz_id', quizId)
      .order('question_order', { ascending: true });

    if (fetchError) {
      throw new Error(`Error fetching inserted questions: ${fetchError.message}`);
    }

    return res.json(insertedQuestions);
  } catch (error: any) {
    console.error('❌ Error generating quiz:', error.message);
    return res.status(500).json({ message: 'Internal server error.', error: error.message });
  }
};

// Route
router.get('/generate-quiz', generateQuizHandler);

// Title helper
function getDomainTitle(domain: string): string {
  switch (domain) {
    case 'web-development':
      return 'Web Development Quiz';
    case 'data-science':
      return 'Data Science Quiz';
    case 'backend':
      return 'Backend Development Quiz';
    case 'ai-ml':
      return 'AI / ML Quiz';
    case 'networking':
      return 'Computer Networking Quiz';
    case 'algorithms':
      return 'Algorithms & Data Structures Quiz';
    default:
      return 'Skill Assessment Quiz';
  }
}

// Mock questions generator with randomization for fresh questions every time
function generateMockQuestions(domain: string): QuizQuestion[] {
  const allMockQuestions: { [key: string]: QuizQuestion[] } = {
    'web-development': [
      {
        question: "What does HTML stand for?",
        options: {
          A: "Hyper Text Markup Language",
          B: "High Tech Modern Language",
          C: "Home Tool Markup Language",
          D: "Hyperlink and Text Markup Language"
        },
        correct_answer: "A"
      },
      {
        question: "Which CSS property controls the text size?",
        options: {
          A: "text-style",
          B: "font-size",
          C: "text-size",
          D: "font-style"
        },
        correct_answer: "B"
      },
      {
        question: "What is the correct way to write a JavaScript array?",
        options: {
          A: "var colors = (1:'red', 2:'green', 3:'blue')",
          B: "var colors = 'red', 'green', 'blue'",
          C: "var colors = ['red', 'green', 'blue']",
          D: "var colors = 1 = ('red'), 2 = ('green'), 3 = ('blue')"
        },
        correct_answer: "C"
      },
      {
        question: "Which HTML tag is used to define an internal style sheet?",
        options: {
          A: "<style>",
          B: "<css>",
          C: "<script>",
          D: "<link>"
        },
        correct_answer: "A"
      },
      {
        question: "What does CSS stand for?",
        options: {
          A: "Creative Style Sheets",
          B: "Cascading Style Sheets",
          C: "Computer Style Sheets",
          D: "Colorful Style Sheets"
        },
        correct_answer: "B"
      },
      {
        question: "Which JavaScript method is used to select an element by ID?",
        options: {
          A: "getElementById()",
          B: "getElementByClass()",
          C: "selectElement()",
          D: "findElement()"
        },
        correct_answer: "A"
      },
      {
        question: "What is the correct way to create a function in JavaScript?",
        options: {
          A: "function = myFunction() {}",
          B: "function myFunction() {}",
          C: "create myFunction() {}",
          D: "def myFunction() {}"
        },
        correct_answer: "B"
      },
      {
        question: "Which CSS property is used to change the background color?",
        options: {
          A: "color",
          B: "bgcolor",
          C: "background-color",
          D: "background"
        },
        correct_answer: "C"
      },
      {
        question: "What is the correct HTML for creating a hyperlink?",
        options: {
          A: "<a url='http://example.com'>Link</a>",
          B: "<a href='http://example.com'>Link</a>",
          C: "<link href='http://example.com'>Link</link>",
          D: "<a>http://example.com</a>"
        },
        correct_answer: "B"
      },
      {
        question: "Which event occurs when the user clicks on an HTML element?",
        options: {
          A: "onmouseclick",
          B: "onchange",
          C: "onclick",
          D: "onmouseover"
        },
        correct_answer: "C"
      },
      {
        question: "What is the correct way to write a comment in CSS?",
        options: {
          A: "// This is a comment",
          B: "<!-- This is a comment -->",
          C: "/* This is a comment */",
          D: "' This is a comment"
        },
        correct_answer: "C"
      },
      {
        question: "Which HTML attribute specifies an alternate text for an image?",
        options: {
          A: "title",
          B: "alt",
          C: "src",
          D: "longdesc"
        },
        correct_answer: "B"
      }
    ],
    'data-science': [
      {
        question: "What is the primary purpose of pandas in Python?",
        options: {
          A: "Web development",
          B: "Data manipulation and analysis",
          C: "Machine learning",
          D: "Game development"
        },
        correct_answer: "B"
      },
      {
        question: "Which of the following is NOT a data type in Python?",
        options: {
          A: "list",
          B: "dictionary",
          C: "tuple",
          D: "array"
        },
        correct_answer: "D"
      },
      {
        question: "What does SQL stand for?",
        options: {
          A: "Structured Query Language",
          B: "Simple Query Language",
          C: "Standard Query Language",
          D: "System Query Language"
        },
        correct_answer: "A"
      },
      {
        question: "Which library is commonly used for data visualization in Python?",
        options: {
          A: "NumPy",
          B: "Pandas",
          C: "Matplotlib",
          D: "Scikit-learn"
        },
        correct_answer: "C"
      },
      {
        question: "What is the purpose of NumPy in data science?",
        options: {
          A: "Data visualization",
          B: "Numerical computing",
          C: "Web scraping",
          D: "Database management"
        },
        correct_answer: "B"
      },
      {
        question: "Which method is used to read a CSV file in pandas?",
        options: {
          A: "read_csv()",
          B: "load_csv()",
          C: "import_csv()",
          D: "open_csv()"
        },
        correct_answer: "A"
      },
      {
        question: "What does 'NaN' stand for in data science?",
        options: {
          A: "Not a Name",
          B: "Not a Number",
          C: "Null and None",
          D: "New and Next"
        },
        correct_answer: "B"
      },
      {
        question: "Which SQL clause is used to filter records?",
        options: {
          A: "FILTER",
          B: "WHERE",
          C: "SELECT",
          D: "HAVING"
        },
        correct_answer: "B"
      }
    ],
    'backend': [
      {
        question: "What is Node.js?",
        options: {
          A: "A programming language",
          B: "A JavaScript runtime environment",
          C: "A database",
          D: "A web browser"
        },
        correct_answer: "B"
      },
      {
        question: "Which HTTP method is used to create a new resource?",
        options: {
          A: "GET",
          B: "POST",
          C: "PUT",
          D: "DELETE"
        },
        correct_answer: "B"
      },
      {
        question: "What is the purpose of middleware in Express.js?",
        options: {
          A: "To style the application",
          B: "To process requests and responses",
          C: "To connect to databases",
          D: "To handle authentication only"
        },
        correct_answer: "B"
      },
      {
        question: "What is REST?",
        options: {
          A: "A programming language",
          B: "A database type",
          C: "An architectural style for web services",
          D: "A testing framework"
        },
        correct_answer: "C"
      },
      {
        question: "Which HTTP status code indicates a successful request?",
        options: {
          A: "404",
          B: "500",
          C: "200",
          D: "302"
        },
        correct_answer: "C"
      },
      {
        question: "What is JSON?",
        options: {
          A: "JavaScript Object Notation",
          B: "Java Standard Object Notation",
          C: "JavaScript Only Notation",
          D: "Java Simple Object Notation"
        },
        correct_answer: "A"
      },
      {
        question: "Which method is used to parse JSON in JavaScript?",
        options: {
          A: "JSON.parse()",
          B: "JSON.stringify()",
          C: "JSON.decode()",
          D: "JSON.read()"
        },
        correct_answer: "A"
      },
      {
        question: "What is the default port for HTTP?",
        options: {
          A: "443",
          B: "80",
          C: "8080",
          D: "3000"
        },
        correct_answer: "B"
      }
    ]
  };

  // Get questions for the domain or default to web-development
  const domainQuestions = allMockQuestions[domain] || allMockQuestions['web-development'];
  
  // Shuffle questions and return random 10 (or all if less than 10)
  const shuffled = [...domainQuestions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(10, shuffled.length));
}

export default router;
