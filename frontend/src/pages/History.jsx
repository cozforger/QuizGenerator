import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { 
  Brain, ArrowLeft, Trophy, Clock, Calendar, 
  CheckCircle2, XCircle, TrendingUp, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const History = () => {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/history`);
      setHistory(response.data);
    } catch (error) {
      console.error("Failed to fetch history:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getScoreColor = (percentage) => {
    if (percentage >= 70) return "text-emerald-600 bg-emerald-100 border-emerald-200";
    if (percentage >= 50) return "text-amber-600 bg-amber-100 border-amber-200";
    return "text-rose-600 bg-rose-100 border-rose-200";
  };

  const getOverallStats = () => {
    if (history.length === 0) return { avg: 0, total: 0, best: 0 };
    const avg = history.reduce((sum, r) => sum + r.percentage, 0) / history.length;
    const best = Math.max(...history.map(r => r.percentage));
    return { avg: Math.round(avg), total: history.length, best: Math.round(best) };
  };

  const stats = getOverallStats();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <div className="card-pop text-center p-8">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading history...</p>
        </div>
      </div>
    );
  }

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
            <Trophy className="w-4 h-4" />
            Your Progress
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight mb-4">
            Quiz History
          </h1>
          <p className="text-lg text-gray-600">
            Track your learning journey and see how you've improved
          </p>
        </div>

        {/* Stats Cards */}
        {history.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-8 animate-slide-up-delay-1">
            <div className="card-pop text-center py-6">
              <TrendingUp className="w-8 h-8 text-violet-500 mx-auto mb-2" />
              <p className="text-3xl font-extrabold text-gray-900" data-testid="avg-score">{stats.avg}%</p>
              <p className="text-sm text-gray-500">Avg Score</p>
            </div>
            <div className="card-pop text-center py-6">
              <Sparkles className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
              <p className="text-3xl font-extrabold text-gray-900" data-testid="total-quizzes">{stats.total}</p>
              <p className="text-sm text-gray-500">Quizzes Taken</p>
            </div>
            <div className="card-pop text-center py-6">
              <Trophy className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-3xl font-extrabold text-gray-900" data-testid="best-score">{stats.best}%</p>
              <p className="text-sm text-gray-500">Best Score</p>
            </div>
          </div>
        )}

        {/* History List */}
        {history.length === 0 ? (
          <div className="card-pop text-center py-16 animate-slide-up-delay-1">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-slate-100 flex items-center justify-center">
              <Brain className="w-10 h-10 text-slate-400" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">No Quizzes Yet</h2>
            <p className="text-gray-600 mb-6">
              You haven't taken any quizzes yet. Start your first one now!
            </p>
            <button
              onClick={() => navigate('/generate')}
              className="btn-pop-primary"
              data-testid="start-first-quiz-btn"
            >
              Take Your First Quiz
            </button>
          </div>
        ) : (
          <div className="space-y-4 animate-slide-up-delay-2">
            {history.map((result, index) => (
              <div
                key={result.id || index}
                className="card-pop history-card p-5"
                data-testid={`history-item-${index}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-bold text-lg text-gray-900">{result.topic}</h3>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getScoreColor(result.percentage)}`}>
                        {Math.round(result.percentage)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(result.created_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatTime(result.time_taken)}
                      </span>
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        {result.score}/{result.total_questions}
                      </span>
                    </div>
                  </div>
                  
                  {/* Score indicator */}
                  <div className="hidden sm:flex items-center gap-2">
                    <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${result.percentage}%`,
                          backgroundColor: result.percentage >= 70 ? '#34D399' : result.percentage >= 50 ? '#FBBF24' : '#F43F5E'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Action Button */}
        {history.length > 0 && (
          <div className="text-center mt-8 animate-slide-up-delay-3">
            <button
              onClick={() => navigate('/generate')}
              className="btn-pop-primary"
              data-testid="take-another-quiz-btn"
            >
              Take Another Quiz
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default History;
