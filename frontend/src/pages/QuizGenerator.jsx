import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { 
  Brain, ArrowLeft, Sparkles, Clock, BookOpen, Calculator, 
  Globe, Film, Trophy, Music, Cpu, FlaskConical, Landmark,
  Lightbulb, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const iconMap = {
  flask: FlaskConical,
  landmark: Landmark,
  globe: Globe,
  calculator: Calculator,
  'book-open': BookOpen,
  cpu: Cpu,
  film: Film,
  trophy: Trophy,
  music: Music,
  brain: Brain
};

const QuizGenerator = () => {
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [customTopic, setCustomTopic] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [quizType, setQuizType] = useState("mixed");
  const [numQuestions, setNumQuestions] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    fetchTopics();
  }, []);

  const fetchTopics = async () => {
    try {
      const response = await axios.get(`${API}/topics`);
      setTopics(response.data);
    } catch (error) {
      console.error("Failed to fetch topics:", error);
    }
  };

  const handleGenerateQuiz = async () => {
    const topic = customTopic || selectedTopic;
    if (!topic) {
      toast.error("Please select or enter a topic");
      return;
    }

    setIsGenerating(true);
    try {
      const response = await axios.post(`${API}/quiz/generate`, {
        topic,
        difficulty,
        quiz_type: quizType,
        num_questions: numQuestions
      });
      
      toast.success("Quiz generated successfully!");
      navigate(`/quiz/${response.data.id}`);
    } catch (error) {
      console.error("Failed to generate quiz:", error);
      toast.error("Failed to generate quiz. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const difficultyInfo = {
    easy: { label: "Easy", time: "3 min", color: "bg-emerald-100 text-emerald-700 border-emerald-300" },
    medium: { label: "Medium", time: "5 min", color: "bg-amber-100 text-amber-700 border-amber-300" },
    hard: { label: "Hard", time: "7 min", color: "bg-rose-100 text-rose-700 border-rose-300" }
  };

  return (
    <div className="min-h-screen bg-[#FFFBEB]">
      {/* Header */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <nav className="flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-semibold transition-colors"
            data-testid="back-home-btn"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-violet-500 border-2 border-black flex items-center justify-center"
                 style={{ boxShadow: '3px 3px 0px 0px rgba(0,0,0,1)' }}>
              <Brain className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-extrabold text-gray-900">QuizPop</span>
          </div>
        </nav>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Title */}
        <div className="text-center mb-10 animate-slide-up">
          <div className="inline-flex items-center gap-2 bg-violet-100 text-violet-700 px-4 py-2 rounded-full text-sm font-semibold mb-4 border border-violet-200">
            <Sparkles className="w-4 h-4" />
            AI Quiz Generator
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight mb-4">
            Create Your Quiz
          </h1>
          <p className="text-lg text-gray-600">
            Select a topic or enter your own, then customize your challenge
          </p>
        </div>

        {/* Topic Selection */}
        <div className="card-pop mb-8 animate-slide-up-delay-1">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-yellow-500" />
            Choose a Topic
          </h2>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-6">
            {topics.map((topic, index) => {
              const IconComponent = iconMap[topic.icon] || Brain;
              return (
                <button
                  key={index}
                  onClick={() => {
                    setSelectedTopic(topic.name);
                    setCustomTopic("");
                  }}
                  className={`p-4 rounded-2xl border-2 transition-all duration-200 flex flex-col items-center gap-2 ${
                    selectedTopic === topic.name && !customTopic
                      ? 'border-violet-500 bg-violet-50'
                      : 'border-slate-200 hover:border-violet-300 hover:bg-violet-50/50'
                  }`}
                  style={selectedTopic === topic.name && !customTopic ? { boxShadow: '3px 3px 0px 0px rgba(139,92,246,0.5)' } : {}}
                  data-testid={`topic-btn-${topic.name.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: topic.color + '20', color: topic.color }}
                  >
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-semibold text-gray-700">{topic.name}</span>
                </button>
              );
            })}
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-4 text-sm text-gray-500">or enter your own</span>
            </div>
          </div>

          <div className="mt-4">
            <Input
              type="text"
              placeholder="Enter any topic (e.g., 'World War II', 'Python Programming')"
              value={customTopic}
              onChange={(e) => {
                setCustomTopic(e.target.value);
                setSelectedTopic("");
              }}
              className="h-14 rounded-xl border-2 border-slate-200 focus:border-violet-500 text-lg"
              data-testid="custom-topic-input"
            />
          </div>
        </div>

        {/* Quiz Settings */}
        <div className="card-pop mb-8 animate-slide-up-delay-2">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Quiz Settings</h2>
          
          <div className="grid md:grid-cols-3 gap-6">
            {/* Difficulty */}
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Difficulty</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger className="h-12 rounded-xl border-2" data-testid="difficulty-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      Easy (3 min)
                    </div>
                  </SelectItem>
                  <SelectItem value="medium">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      Medium (5 min)
                    </div>
                  </SelectItem>
                  <SelectItem value="hard">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                      Hard (7 min)
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Quiz Type */}
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Question Type</Label>
              <Select value={quizType} onValueChange={setQuizType}>
                <SelectTrigger className="h-12 rounded-xl border-2" data-testid="quiz-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mixed">Mixed (All Types)</SelectItem>
                  <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                  <SelectItem value="true_false">True / False</SelectItem>
                  <SelectItem value="fill_blank">Fill in the Blank</SelectItem>
                  <SelectItem value="logic_puzzle">Logic Puzzles</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Number of Questions */}
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Questions</Label>
              <Select value={numQuestions.toString()} onValueChange={(v) => setNumQuestions(parseInt(v))}>
                <SelectTrigger className="h-12 rounded-xl border-2" data-testid="num-questions-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 Questions</SelectItem>
                  <SelectItem value="5">5 Questions</SelectItem>
                  <SelectItem value="7">7 Questions</SelectItem>
                  <SelectItem value="10">10 Questions</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Summary & Generate Button */}
        <div className="card-pop bg-gradient-to-br from-violet-50 to-fuchsia-50 animate-slide-up-delay-3">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-bold text-gray-900 mb-2">Quiz Summary</h3>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="bg-white px-3 py-1 rounded-full border border-slate-200 font-medium">
                  {customTopic || selectedTopic || "No topic selected"}
                </span>
                <span className={`px-3 py-1 rounded-full border font-medium ${difficultyInfo[difficulty].color}`}>
                  {difficultyInfo[difficulty].label}
                </span>
                <span className="bg-white px-3 py-1 rounded-full border border-slate-200 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {difficultyInfo[difficulty].time}
                </span>
                <span className="bg-white px-3 py-1 rounded-full border border-slate-200 font-medium">
                  {numQuestions} questions
                </span>
              </div>
            </div>
            
            <button
              onClick={handleGenerateQuiz}
              disabled={isGenerating || (!customTopic && !selectedTopic)}
              className="btn-pop-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              data-testid="generate-quiz-btn"
            >
              {isGenerating ? (
                <>
                  <div className="spinner w-5 h-5 border-2 border-white/30 border-t-white"></div>
                  Generating...
                </>
              ) : (
                <>
                  Generate Quiz <ChevronRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isGenerating && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="card-pop text-center p-8 max-w-sm mx-4">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-violet-500 flex items-center justify-center animate-pulse">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Creating Your Quiz</h3>
              <p className="text-gray-600">
                AI is generating {numQuestions} unique questions about{" "}
                <span className="font-semibold">{customTopic || selectedTopic}</span>...
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default QuizGenerator;
