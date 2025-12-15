import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { Brain, Clock, ChevronLeft, ChevronRight, Flag, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ActiveQuiz = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  
  const [quiz, setQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    fetchQuiz();
  }, [quizId]);

  useEffect(() => {
    if (quiz && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [quiz, timeLeft]);

  const fetchQuiz = async () => {
    try {
      const response = await axios.get(`${API}/quiz/${quizId}`);
      setQuiz(response.data);
      setTimeLeft(response.data.time_limit);
      setAnswers(new Array(response.data.questions.length).fill(null));
    } catch (error) {
      toast.error("Failed to load quiz");
      navigate('/generate');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (answer) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = answer;
    setAnswers(newAnswers);
  };

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);
    
    try {
      const response = await axios.post(`${API}/quiz/submit`, {
        quiz_id: quizId,
        answers: answers.map((answer, index) => ({
          question_index: index,
          answer: answer || ""
        })),
        time_taken: timeTaken
      });
      
      navigate(`/results/${response.data.id}`, { state: { result: response.data, quiz } });
    } catch (error) {
      toast.error("Failed to submit quiz");
      setIsSubmitting(false);
    }
  }, [answers, isSubmitting, navigate, quiz, quizId, startTime]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <div className="card-pop text-center p-8">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (!quiz) return null;

  const currentQuestion = quiz.questions[currentIndex];
  const progress = ((currentIndex + 1) / quiz.questions.length) * 100;
  const isLastQuestion = currentIndex === quiz.questions.length - 1;
  const isWarning = timeLeft <= 30;

  const getQuestionTypeLabel = (type) => {
    const labels = {
      multiple_choice: "Multiple Choice",
      true_false: "True / False",
      fill_blank: "Fill in the Blank",
      logic_puzzle: "Logic Puzzle"
    };
    return labels[type] || type;
  };

  const getTypeColor = (type) => {
    const colors = {
      multiple_choice: "#8B5CF6",
      true_false: "#FBBF24",
      fill_blank: "#34D399",
      logic_puzzle: "#F43F5E"
    };
    return colors[type] || "#8B5CF6";
  };

  return (
    <div className="min-h-screen bg-[#FFFBEB] flex flex-col">
      {/* Header */}
      <header className="bg-white border-b-2 border-black py-4 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500 border-2 border-black flex items-center justify-center"
                 style={{ boxShadow: '2px 2px 0px 0px rgba(0,0,0,1)' }}>
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-gray-900">{quiz.topic}</p>
              <p className="text-sm text-gray-500 capitalize">{quiz.difficulty} Mode</p>
            </div>
          </div>
          
          {/* Timer */}
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full border-2 ${
            isWarning ? 'bg-rose-100 border-rose-500 text-rose-600 timer-warning' : 'bg-white border-black'
          }`}
               style={!isWarning ? { boxShadow: '2px 2px 0px 0px rgba(0,0,0,1)' } : {}}>
            <Clock className="w-5 h-5" />
            <span className="font-bold text-lg font-mono" data-testid="timer-display">
              {formatTime(timeLeft)}
            </span>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="bg-white border-b border-slate-200 py-2 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">
              Question {currentIndex + 1} of {quiz.questions.length}
            </span>
            <span className="text-sm font-medium text-violet-600">
              {Math.round(progress)}% Complete
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      {/* Question Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="card-pop mb-6 animate-slide-up">
          {/* Question Type Badge */}
          <div className="flex items-center gap-2 mb-4">
            <span
              className="text-xs font-bold px-3 py-1 rounded-full text-white"
              style={{ backgroundColor: getTypeColor(currentQuestion.type) }}
            >
              {getQuestionTypeLabel(currentQuestion.type)}
            </span>
          </div>

          {/* Question Text */}
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight mb-8" data-testid="question-text">
            {currentQuestion.question}
          </h2>

          {/* Answer Options */}
          <div className="space-y-3">
            {currentQuestion.type === 'fill_blank' ? (
              <div>
                <Input
                  type="text"
                  placeholder="Type your answer here..."
                  value={answers[currentIndex] || ""}
                  onChange={(e) => handleSelectAnswer(e.target.value)}
                  className="h-14 text-lg rounded-xl border-2 focus:border-violet-500"
                  data-testid="fill-blank-input"
                />
              </div>
            ) : currentQuestion.options ? (
              currentQuestion.options.map((option, index) => {
                const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
                const isSelected = answers[currentIndex] === option.text;
                
                return (
                  <button
                    key={index}
                    onClick={() => handleSelectAnswer(option.text)}
                    className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-200 flex items-center gap-4 ${
                      isSelected
                        ? 'border-violet-500 bg-violet-100'
                        : 'border-slate-200 hover:border-violet-300 hover:bg-violet-50'
                    }`}
                    style={isSelected ? { boxShadow: '3px 3px 0px 0px rgba(139,92,246,0.5)' } : {}}
                    data-testid={`option-${optionLetter}`}
                  >
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg border-2 ${
                      isSelected
                        ? 'bg-violet-500 text-white border-violet-600'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}>
                      {optionLetter}
                    </span>
                    <span className="flex-1 font-medium text-gray-800">{option.text}</span>
                  </button>
                );
              })
            ) : (
              <Input
                type="text"
                placeholder="Type your answer here..."
                value={answers[currentIndex] || ""}
                onChange={(e) => handleSelectAnswer(e.target.value)}
                className="h-14 text-lg rounded-xl border-2 focus:border-violet-500"
                data-testid="text-answer-input"
              />
            )}
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between">
          <Button
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentIndex === 0}
            variant="outline"
            className="h-12 px-6 rounded-xl border-2 font-semibold"
            data-testid="prev-btn"
          >
            <ChevronLeft className="w-5 h-5 mr-1" />
            Previous
          </Button>

          <div className="flex items-center gap-2">
            {quiz.questions.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`w-3 h-3 rounded-full transition-all ${
                  idx === currentIndex
                    ? 'bg-violet-500 scale-125'
                    : answers[idx]
                    ? 'bg-violet-300'
                    : 'bg-slate-300'
                }`}
                data-testid={`question-dot-${idx}`}
              />
            ))}
          </div>

          {isLastQuestion ? (
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="btn-pop bg-emerald-500 text-white flex items-center gap-2"
              data-testid="submit-btn"
            >
              {isSubmitting ? (
                <>
                  <div className="spinner w-5 h-5 border-2 border-white/30 border-t-white"></div>
                  Submitting...
                </>
              ) : (
                <>
                  <Flag className="w-5 h-5" />
                  Submit Quiz
                </>
              )}
            </button>
          ) : (
            <Button
              onClick={() => setCurrentIndex((prev) => Math.min(quiz.questions.length - 1, prev + 1))}
              className="h-12 px-6 rounded-xl bg-violet-500 hover:bg-violet-600 font-semibold"
              data-testid="next-btn"
            >
              Next
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          )}
        </div>

        {/* Unanswered Warning */}
        {answers.some(a => a === null) && (
          <div className="mt-6 p-4 bg-amber-50 border-2 border-amber-200 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <p className="text-amber-700 text-sm font-medium">
              You have {answers.filter(a => a === null).length} unanswered question(s)
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default ActiveQuiz;
