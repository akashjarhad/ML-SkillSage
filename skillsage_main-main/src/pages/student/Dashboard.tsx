import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BookOpen, TrendingUp, Award, FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { mockStudents } from "@/lib/mock-data";
import { supabase } from "@/integrations/supabase/client";

const Dashboard = () => {
  const { user } = useAuth();
  const [studentData, setStudentData] = useState(null);
  const [quizHistory, setQuizHistory] = useState([]);
  const [quizProgressData, setQuizProgressData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Fetch student data
  useEffect(() => {
    const fetchStudentData = async () => {
      if (!user) return;
      
      try {
        // Try to get data from Supabase first
        const { data: studentProfile, error } = await supabase
          .from('students')
          .select('*')
          .eq('user_id', user.id)
          .single();
          
        if (error) {
          console.error("Error fetching student data:", error);
          // Fallback to mock data
          const mockStudent = mockStudents.find(s => s.userId === user.id);
          setStudentData(mockStudent);
        } else if (studentProfile) {
          // Enhance with skills and quizzes from mock data for now
          // In a real app, these would be separate tables
          const mockStudent = mockStudents.find(s => s.userId === user.id);
          setStudentData({
            ...studentProfile,
            skills: mockStudent?.skills || [],
            quizzes: mockStudent?.quizzes || [],
            socialLinks: mockStudent?.socialLinks || {}
          });
        }
      } catch (error) {
        console.error("Failed to fetch student data:", error);
        // Fallback to mock data
        const mockStudent = mockStudents.find(s => s.userId === user.id);
        setStudentData(mockStudent);
      }
    };

    fetchStudentData();
  }, [user]);
  
  // Fetch quiz history data
  useEffect(() => {
    const fetchQuizHistory = async () => {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('quiz_attempts')
          .select(`
            id,
            score,
            max_score,
            attempted_at,
            quizzes (
              id,
              domain,
              title
            )
          `)
          .eq('student_id', user.id)
          .order('attempted_at', { ascending: true });
          
        if (error) throw error;
        
        setQuizHistory(data || []);
        
        // Process quiz history data to show individual attempts
        const processedData = processQuizHistoryData(data);
        setQuizProgressData(processedData);
      } catch (error) {
        console.error("Error fetching quiz history:", error);
        // Fallback to mock data if needed
        setQuizProgressData([
          { name: "Jan", score: 65 },
          { name: "Feb", score: 70 },
          { name: "Mar", score: 75 },
          { name: "Apr", score: 80 },
          { name: "May", score: 78 },
          { name: "Jun", score: 82 },
          { name: "Jul", score: 85 },
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchQuizHistory();
  }, [user]);
  
  // Process quiz history data into chart format showing individual attempts
  const processQuizHistoryData = (quizAttempts) => {
    if (!quizAttempts || quizAttempts.length === 0) return [];
    
    // Sort attempts by date
    const sortedAttempts = [...quizAttempts].sort((a, b) => 
      new Date(a.attempted_at) - new Date(b.attempted_at)
    );
    
    // Map each attempt to a data point
    return sortedAttempts.map(attempt => {
      const date = new Date(attempt.attempted_at);
      const monthName = date.toLocaleString('default', { month: 'short' });
      const percentage = Math.round((attempt.score / attempt.max_score) * 100);
      
      return {
        name: monthName,
        score: percentage,
        quizTitle: attempt.quizzes.title,
        domain: attempt.quizzes.domain,
        date: date.toLocaleDateString()
      };
    });
  };
  
  // Calculate average quiz score from quiz history
  const calculateAverageScore = () => {
    if (!quizHistory || quizHistory.length === 0) return 0;
    
    const totalPercentage = quizHistory.reduce((sum, attempt) => {
      return sum + (attempt.score / attempt.max_score * 100);
    }, 0);
    
    return (totalPercentage / quizHistory.length).toFixed(1);
  };

  // Custom tooltip for the chart
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-2 border rounded shadow text-sm">
          <p className="font-bold">{data.quizTitle}</p>
          <p>Domain: {data.domain}</p>
          <p>Date: {data.date}</p>
          <p className="font-semibold">Score: {data.score}%</p>
        </div>
      );
    }
    return null;
  };

  if (isLoading || !studentData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-placement-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      
      {/* Top Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">PRN</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{studentData.prn}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Department</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{studentData.department}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Year</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{studentData.year}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Quiz Score</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{calculateAverageScore()}%</div>
            <p className="text-xs text-muted-foreground">
              From {quizHistory.length} quizzes
            </p>
          </CardContent>
        </Card>
      </div>
    
      {/* Quiz Progress Chart */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Quiz Progress</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={quizProgressData}
                margin={{
                  top: 5,
                  right: 10,
                  left: 10,
                  bottom: 0,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#1e40af" 
                  strokeWidth={2} 
                  activeDot={{ r: 8 }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
      
      {/* Recent Activity & Upcoming Events */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {quizHistory.slice(-3).reverse().map((attempt) => (
                <div key={attempt.id} className="flex items-start gap-4">
                  <div className="rounded-full bg-blue-100 p-2">
                    <BookOpen className="h-4 w-4 text-placement-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Completed {attempt.quizzes.title}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(attempt.attempted_at).toLocaleDateString()} • 
                      Score: {Math.round((attempt.score / attempt.max_score) * 100)}%
                    </p>
                  </div>
                </div>
              ))}
              
              {quizHistory.length === 0 && (
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-blue-100 p-2">
                    <BookOpen className="h-4 w-4 text-placement-primary" />
                  </div>
                  <div>
                    <p className="font-medium">No quiz attempts yet</p>
                    <p className="text-sm text-gray-500">Take your first quiz to start tracking progress</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="min-w-[50px] text-center">
                  <p className="text-lg font-bold">15</p>
                  <p className="text-xs text-gray-500">Jun</p>
                </div>
                <div>
                  <p className="font-medium">Amazon Recruitment Drive</p>
                  <p className="text-sm text-gray-500">Virtual • 10:00 AM</p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="min-w-[50px] text-center">
                  <p className="text-lg font-bold">22</p>
                  <p className="text-xs text-gray-500">Jun</p>
                </div>
                <div>
                  <p className="font-medium">Tech Workshop by Google</p>
                  <p className="text-sm text-gray-500">Auditorium • 2:00 PM</p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="min-w-[50px] text-center">
                  <p className="text-lg font-bold">30</p>
                  <p className="text-xs text-gray-500">Jun</p>
                </div>
                <div>
                  <p className="font-medium">Resume Building Seminar</p>
                  <p className="text-sm text-gray-500">Online • 11:00 AM</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;