from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# LLM Configuration
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Define Models
class QuestionOption(BaseModel):
    text: str
    is_correct: bool = False

class Question(BaseModel):
    question: str
    type: str  # 'multiple_choice', 'true_false', 'fill_blank', 'logic_puzzle'
    options: Optional[List[QuestionOption]] = None
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None

class Quiz(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    topic: str
    difficulty: str  # 'easy', 'medium', 'hard'
    quiz_type: str  # 'multiple_choice', 'true_false', 'fill_blank', 'logic_puzzle', 'mixed'
    questions: List[Question]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    time_limit: int = 300  # seconds

class QuizGenerateRequest(BaseModel):
    topic: str
    difficulty: str = 'medium'
    quiz_type: str = 'mixed'
    num_questions: int = 5

class QuizResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    quiz_id: str
    topic: str
    score: int
    total_questions: int
    percentage: float
    time_taken: int  # seconds
    answers: List[dict]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuizSubmission(BaseModel):
    quiz_id: str
    answers: List[dict]  # [{"question_index": 0, "answer": "A"}, ...]
    time_taken: int

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

async def generate_quiz_with_ai(topic: str, difficulty: str, quiz_type: str, num_questions: int) -> List[Question]:
    """Generate quiz questions using GPT-5.1"""
    
    type_instructions = {
        'multiple_choice': 'Generate multiple choice questions with 4 options (A, B, C, D)',
        'true_false': 'Generate true/false questions',
        'fill_blank': 'Generate fill-in-the-blank questions with a clear blank space indicated by "___"',
        'logic_puzzle': 'Generate brain teasers and logic puzzles that require critical thinking',
        'mixed': 'Generate a mix of multiple choice, true/false, and logic puzzle questions'
    }
    
    difficulty_guide = {
        'easy': 'suitable for beginners, straightforward concepts',
        'medium': 'intermediate level, requires some thought',
        'hard': 'challenging, requires deep understanding or clever reasoning'
    }
    
    prompt = f"""Generate exactly {num_questions} quiz questions about "{topic}".
    
Difficulty level: {difficulty} - {difficulty_guide[difficulty]}
Question type: {type_instructions[quiz_type]}

Return ONLY a valid JSON array with this exact structure:
[
  {{
    "question": "The question text",
    "type": "multiple_choice|true_false|fill_blank|logic_puzzle",
    "options": [
      {{"text": "Option A", "is_correct": false}},
      {{"text": "Option B", "is_correct": true}},
      {{"text": "Option C", "is_correct": false}},
      {{"text": "Option D", "is_correct": false}}
    ],
    "correct_answer": "The correct answer text",
    "explanation": "Brief explanation of why this is correct"
  }}
]

For true_false questions, use only 2 options: True and False.
For fill_blank questions, options can be null, just provide correct_answer.
For logic_puzzle questions, provide 4 options if it's a riddle with choices, or null options with correct_answer for open-ended puzzles.

Make questions engaging and educational. Return ONLY the JSON array, no other text."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"quiz-{uuid.uuid4()}",
            system_message="You are an expert quiz master and educator. Generate high-quality, accurate quiz questions in valid JSON format only."
        )
        chat.with_model("openai", "gpt-5.1")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse the JSON response
        # Clean the response - remove markdown code blocks if present
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        questions_data = json.loads(response_text)
        
        questions = []
        for q in questions_data:
            options = None
            if q.get('options'):
                options = [QuestionOption(**opt) for opt in q['options']]
            
            questions.append(Question(
                question=q['question'],
                type=q['type'],
                options=options,
                correct_answer=q.get('correct_answer'),
                explanation=q.get('explanation')
            ))
        
        return questions
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI response as JSON: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate valid quiz questions")
    except Exception as e:
        logger.error(f"Error generating quiz: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# API Routes
@api_router.get("/")
async def root():
    return {"message": "QuizPop AI API"}

@api_router.post("/quiz/generate", response_model=Quiz)
async def generate_quiz(request: QuizGenerateRequest):
    """Generate a new quiz using AI"""
    questions = await generate_quiz_with_ai(
        topic=request.topic,
        difficulty=request.difficulty,
        quiz_type=request.quiz_type,
        num_questions=request.num_questions
    )
    
    time_limits = {'easy': 180, 'medium': 300, 'hard': 420}
    
    quiz = Quiz(
        topic=request.topic,
        difficulty=request.difficulty,
        quiz_type=request.quiz_type,
        questions=questions,
        time_limit=time_limits.get(request.difficulty, 300)
    )
    
    # Save to database
    quiz_dict = quiz.model_dump()
    quiz_dict['created_at'] = quiz_dict['created_at'].isoformat()
    await db.quizzes.insert_one(quiz_dict)
    
    return quiz

@api_router.get("/quiz/{quiz_id}", response_model=Quiz)
async def get_quiz(quiz_id: str):
    """Get a specific quiz by ID"""
    quiz = await db.quizzes.find_one({"id": quiz_id}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    if isinstance(quiz['created_at'], str):
        quiz['created_at'] = datetime.fromisoformat(quiz['created_at'])
    
    return quiz

@api_router.post("/quiz/submit", response_model=QuizResult)
async def submit_quiz(submission: QuizSubmission):
    """Submit quiz answers and get results"""
    quiz = await db.quizzes.find_one({"id": submission.quiz_id}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    # Calculate score
    correct_count = 0
    detailed_answers = []
    
    for answer in submission.answers:
        q_index = answer.get('question_index', 0)
        user_answer = answer.get('answer', '')
        
        if q_index < len(quiz['questions']):
            question = quiz['questions'][q_index]
            is_correct = False
            
            # Check if answer is correct
            if question.get('options'):
                for opt in question['options']:
                    if opt['is_correct'] and (opt['text'] == user_answer or user_answer == opt['text'][:1]):
                        is_correct = True
                        break
            elif question.get('correct_answer'):
                is_correct = user_answer.lower().strip() == question['correct_answer'].lower().strip()
            
            if is_correct:
                correct_count += 1
            
            detailed_answers.append({
                'question_index': q_index,
                'user_answer': user_answer,
                'is_correct': is_correct,
                'correct_answer': question.get('correct_answer') or next(
                    (opt['text'] for opt in question.get('options', []) if opt['is_correct']), None
                )
            })
    
    total = len(quiz['questions'])
    percentage = (correct_count / total * 100) if total > 0 else 0
    
    result = QuizResult(
        quiz_id=submission.quiz_id,
        topic=quiz['topic'],
        score=correct_count,
        total_questions=total,
        percentage=round(percentage, 1),
        time_taken=submission.time_taken,
        answers=detailed_answers
    )
    
    # Save result
    result_dict = result.model_dump()
    result_dict['created_at'] = result_dict['created_at'].isoformat()
    await db.quiz_results.insert_one(result_dict)
    
    return result

@api_router.get("/history", response_model=List[QuizResult])
async def get_quiz_history(limit: int = 20):
    """Get quiz history"""
    results = await db.quiz_results.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)
    
    for result in results:
        if isinstance(result['created_at'], str):
            result['created_at'] = datetime.fromisoformat(result['created_at'])
    
    return results

@api_router.get("/topics")
async def get_popular_topics():
    """Get suggested quiz topics"""
    topics = [
        {"name": "Science", "icon": "flask", "color": "#8B5CF6"},
        {"name": "History", "icon": "landmark", "color": "#F59E0B"},
        {"name": "Geography", "icon": "globe", "color": "#34D399"},
        {"name": "Mathematics", "icon": "calculator", "color": "#F43F5E"},
        {"name": "Literature", "icon": "book-open", "color": "#3B82F6"},
        {"name": "Technology", "icon": "cpu", "color": "#6366F1"},
        {"name": "Movies & TV", "icon": "film", "color": "#EC4899"},
        {"name": "Sports", "icon": "trophy", "color": "#EAB308"},
        {"name": "Music", "icon": "music", "color": "#14B8A6"},
        {"name": "General Knowledge", "icon": "brain", "color": "#8B5CF6"}
    ]
    return topics

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
