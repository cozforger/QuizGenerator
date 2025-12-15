import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Landing from "@/pages/Landing";
import QuizGenerator from "@/pages/QuizGenerator";
import ActiveQuiz from "@/pages/ActiveQuiz";
import Results from "@/pages/Results";
import History from "@/pages/History";

function App() {
  return (
    <div className="App min-h-screen bg-[#FFFBEB]">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/generate" element={<QuizGenerator />} />
          <Route path="/quiz/:quizId" element={<ActiveQuiz />} />
          <Route path="/results/:resultId" element={<Results />} />
          <Route path="/history" element={<History />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;
