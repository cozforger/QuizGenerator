import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { 
  Brain, Trophy, Clock, CheckCircle2, XCircle, 
  ArrowRight, RotateCcw, Home, Star, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Results = () => {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [result, setResult] = useState(location.state?.result || null);
  const [quiz, setQuiz] = useState(location.state?.quiz || null);
  const [loading, setLoading] = useState(!location.state?.result);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (!result) {
      // In a real app, you'd fetch the result by ID
      // For now, redirect to home if no result in state
      navigate('/');
    } else {
      // Show confetti for good scores
      if (result.percentage >= 70) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      }
    }
  }, [result, navigate]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getScoreMessage = (percentage) => {
    if (percentage >= 90) return { text: "Outstanding!", emoji: "🏆" };
    if (percentage >= 70) return { text: "Great Job!", emoji: "🌟" };
    if (percentage >= 50) return { text: "Good Effort!", emoji: "👍" };
    return { text: "Keep Learning!", emoji: "📚" };
  };

  const getScoreColor = (percentage) => {
    if (percentage >= 70) return "#34D399";
    if (percentage >= 50) return "#FBBF24";
    return "#F43F5E";
  };

  if (loading || !result) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <div className="card-pop text-center p-8">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading results...</p>
        </div>
      </div>
    );
  }

  const scoreMessage = getScoreMessage(result.percentage);
  const scoreColor = getScoreColor(result.percentage);
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (result.percentage / 100) * circumference;

  return (
    <div className="min-h-screen bg-[#FFFBEB]">
      {/* Confetti Effect */}
      {showConfetti && (
        <div className="confetti-container">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute"
              style={{
                left: `${Math.random() * 100}%`,
                top: '-10px',
                width: '10px',
                height: '10px',
                backgroundColor: ['#8B5CF6', '#FBBF24', '#34D399', '#F43F5E', '#3B82F6'][Math.floor(Math.random() * 5)],
                borderRadius: Math.random() > 0.5 ? '50%' : '0',
                animation: `fall ${2 + Math.random() * 2}s linear forwards`,
                animationDelay: `${Math.random() * 0.5}s`
              }}
            />
          ))}
          <style>{`
            @keyframes fall {
              to {
                transform: translateY(100vh) rotate(720deg);
                opacity: 0;
              }
            }
          `}</style>
        </div>
      )}

      {/* Header */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <nav className="flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-semibold transition-colors"
            data-testid="back-home-btn"
          >
            <Home className="w-5 h-5" />
            Home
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
        {/* Score Card */}
        <div className="card-pop text-center mb-8 animate-slide-up">
          <div className="inline-flex items-center gap-2 bg-violet-100 text-violet-700 px-4 py-2 rounded-full text-sm font-semibold mb-6 border border-violet-200">
            <Sparkles className="w-4 h-4" />
            Quiz Complete!
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-2">
            {scoreMessage.emoji} {scoreMessage.text}
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Topic: <span className="font-semibold">{result.topic}</span>
          </p>

          {/* Score Circle */}
          <div className="relative w-40 h-40 mx-auto mb-8">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="45"
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="10"
              />
              <circle
                cx="80"
                cy="80"
                r="45"
                fill="none"
                stroke={scoreColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="score-circle"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-extrabold" style={{ color: scoreColor }} data-testid="score-percentage">
                {Math.round(result.percentage)}%
              </span>
              <span className="text-sm text-gray-500">Score</span>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
            <div className="bg-emerald-50 rounded-2xl p-4 border-2 border-emerald-200">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
              <p className="text-2xl font-bold text-emerald-600" data-testid="correct-count">{result.score}</p>
              <p className="text-xs text-emerald-600">Correct</p>
            </div>
            <div className="bg-rose-50 rounded-2xl p-4 border-2 border-rose-200">
              <XCircle className="w-6 h-6 text-rose-500 mx-auto mb-1" />
              <p className="text-2xl font-bold text-rose-600" data-testid="incorrect-count">{result.total_questions - result.score}</p>
              <p className="text-xs text-rose-600">Incorrect</p>
            </div>
            <div className="bg-blue-50 rounded-2xl p-4 border-2 border-blue-200">
              <Clock className="w-6 h-6 text-blue-500 mx-auto mb-1" />
              <p className="text-2xl font-bold text-blue-600" data-testid="time-taken">{formatTime(result.time_taken)}</p>
              <p className="text-xs text-blue-600">Time</p>
            </div>
          </div>
        </div>

        {/* Detailed Results */}
        {quiz && (
          <div className="card-pop mb-8 animate-slide-up-delay-1">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-500" />
              Question Review
            </h2>
            
            <div className="space-y-4">
              {result.answers.map((answer, index) => {
                const question = quiz.questions[index];
                return (
                  <div
                    key={index}
                    className={`p-4 rounded-2xl border-2 ${
                      answer.is_correct
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-rose-50 border-rose-200'
                    }`}
                    data-testid={`result-question-${index}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        answer.is_correct ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}>
                        {answer.is_correct ? (
                          <CheckCircle2 className="w-5 h-5 text-white" />
                        ) : (
                          <XCircle className="w-5 h-5 text-white" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 mb-2">
                          {index + 1}. {question.question}
                        </p>
                        <div className="text-sm space-y-1">
                          <p>
                            <span className="text-gray-500">Your answer:</span>{" "}
                            <span className={answer.is_correct ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'}>
                              {answer.user_answer || "(No answer)"}
                            </span>
                          </p>
                          {!answer.is_correct && (
                            <p>
                              <span className="text-gray-500">Correct answer:</span>{" "}
                              <span className="text-emerald-600 font-medium">{answer.correct_answer}</span>
                            </p>
                          )}
                          {question.explanation && (
                            <p className="mt-2 text-gray-600 bg-white/50 rounded-lg p-2">
                              <span className="font-medium">Explanation:</span> {question.explanation}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up-delay-2">
          <button
            onClick={() => navigate('/generate')}
            className="btn-pop-primary flex items-center justify-center gap-2"
            data-testid="new-quiz-btn"
          >
            <ArrowRight className="w-5 h-5" />
            New Quiz
          </button>
          <button
            onClick={() => navigate('/history')}
            className="btn-pop-secondary flex items-center justify-center gap-2"
            data-testid="view-history-btn"
          >
            <Trophy className="w-5 h-5" />
            View History
          </button>
        </div>
      </main>
    </div>
  );
};

export default Results;
