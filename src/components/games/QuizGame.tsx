import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { saveGameScore } from '@/lib/api';

const quizData: Record<string, { q: string; options: string[]; answer: number }[]> = {
  science: [
    { q: "What planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], answer: 1 },
    { q: "What is the chemical symbol for water?", options: ["CO2", "H2O", "NaCl", "O2"], answer: 1 },
    { q: "What gas do plants absorb?", options: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Hydrogen"], answer: 2 },
    { q: "What is the speed of light?", options: ["300,000 km/s", "150,000 km/s", "500,000 km/s", "100,000 km/s"], answer: 0 },
    { q: "What is the largest organ in the human body?", options: ["Heart", "Liver", "Skin", "Brain"], answer: 2 },
    { q: "What force keeps planets in orbit?", options: ["Magnetism", "Gravity", "Friction", "Inertia"], answer: 1 },
    { q: "What is the atomic number of Carbon?", options: ["4", "6", "8", "12"], answer: 1 },
    { q: "Which element is most abundant in Earth's atmosphere?", options: ["Oxygen", "Carbon", "Nitrogen", "Hydrogen"], answer: 2 },
  ],
  history: [
    { q: "Who painted the Mona Lisa?", options: ["Van Gogh", "Da Vinci", "Picasso", "Rembrandt"], answer: 1 },
    { q: "In what year did WW2 end?", options: ["1943", "1944", "1945", "1946"], answer: 2 },
    { q: "Who was the first US President?", options: ["Lincoln", "Washington", "Jefferson", "Adams"], answer: 1 },
    { q: "What year did the Berlin Wall fall?", options: ["1987", "1988", "1989", "1990"], answer: 2 },
    { q: "Who discovered America?", options: ["Magellan", "Columbus", "Vespucci", "Drake"], answer: 1 },
    { q: "The French Revolution began in?", options: ["1776", "1789", "1799", "1804"], answer: 1 },
    { q: "Who was the first person in space?", options: ["Armstrong", "Gagarin", "Glenn", "Shepard"], answer: 1 },
    { q: "What empire built the Colosseum?", options: ["Greek", "Roman", "Ottoman", "Byzantine"], answer: 1 },
  ],
  technology: [
    { q: "Who founded Apple?", options: ["Bill Gates", "Steve Jobs", "Elon Musk", "Jeff Bezos"], answer: 1 },
    { q: "What does HTML stand for?", options: ["HyperText Markup Language", "High Tech Modern Language", "Hyper Transfer Markup Language", "Home Tool Markup Language"], answer: 0 },
    { q: "What year was the iPhone released?", options: ["2005", "2006", "2007", "2008"], answer: 2 },
    { q: "What language is used for Android?", options: ["Swift", "Kotlin", "Ruby", "Rust"], answer: 1 },
    { q: "What does CPU stand for?", options: ["Central Process Unit", "Central Processing Unit", "Computer Personal Unit", "Central Program Utility"], answer: 1 },
    { q: "Who created Linux?", options: ["Bill Gates", "Linus Torvalds", "Dennis Ritchie", "Tim Berners-Lee"], answer: 1 },
    { q: "What does RAM stand for?", options: ["Random Access Memory", "Read Access Memory", "Run Application Memory", "Rapid Access Module"], answer: 0 },
    { q: "Which company created Windows?", options: ["Apple", "Google", "Microsoft", "IBM"], answer: 2 },
  ],
  general: [
    { q: "What is the largest ocean?", options: ["Atlantic", "Indian", "Arctic", "Pacific"], answer: 3 },
    { q: "How many continents are there?", options: ["5", "6", "7", "8"], answer: 2 },
    { q: "What is the tallest mountain?", options: ["K2", "Everest", "Kilimanjaro", "Denali"], answer: 1 },
    { q: "Which country has the most people?", options: ["USA", "India", "China", "Indonesia"], answer: 1 },
    { q: "What is the smallest country?", options: ["Monaco", "Vatican City", "San Marino", "Liechtenstein"], answer: 1 },
    { q: "What is the largest desert?", options: ["Sahara", "Antarctic", "Arabian", "Gobi"], answer: 1 },
    { q: "How many bones in the adult body?", options: ["186", "196", "206", "216"], answer: 2 },
    { q: "What is the longest river?", options: ["Amazon", "Nile", "Mississippi", "Yangtze"], answer: 1 },
  ],
};

const QuizGame = () => {
  const { user } = useAuth();
  const [category, setCategory] = useState<string | null>(null);
  const [questions, setQuestions] = useState<typeof quizData.science>([]);
  const [current, setCurrent] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [finished, setFinished] = useState(false);

  const startQuiz = (cat: string) => {
    setCategory(cat);
    const q = [...quizData[cat]].sort(() => Math.random() - 0.5).slice(0, 8);
    setQuestions(q);
    setCurrent(0);
    setScore(0);
    setSelected(null);
    setTimeLeft(15);
    setFinished(false);
  };

  useEffect(() => {
    if (!category || finished || selected !== null) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { nextQuestion(); return 15; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [category, current, finished, selected]);

  const handleSelect = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    if (i === questions[current].answer) setScore(s => s + 1);
    setTimeout(nextQuestion, 1000);
  };

  const nextQuestion = () => {
    if (current + 1 >= questions.length) {
      setFinished(true);
      if (user) saveGameScore(user.id, 'quiz', (score + (selected === questions[current]?.answer ? 1 : 0)) * 100);
      return;
    }
    setCurrent(c => c + 1);
    setSelected(null);
    setTimeLeft(15);
  };

  if (!category) {
    return (
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader><CardTitle className="font-display text-center">Quiz Game</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {Object.keys(quizData).map(cat => (
            <Button key={cat} onClick={() => startQuiz(cat)} className="w-full capitalize" variant="outline">{cat}</Button>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (finished) {
    return (
      <Card className="max-w-sm mx-auto shadow-card">
        <CardHeader><CardTitle className="font-display text-center">Quiz Complete!</CardTitle></CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-4xl font-bold text-primary">{score}/{questions.length}</p>
          <p className="text-muted-foreground">correct answers</p>
          <Button onClick={() => setCategory(null)} className="w-full">Play Again</Button>
        </CardContent>
      </Card>
    );
  }

  const q = questions[current];

  return (
    <Card className="max-w-md mx-auto shadow-card">
      <CardHeader>
        <div className="flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Q{current + 1}/{questions.length}</span>
          <span className="text-sm text-muted-foreground">Score: <span className="text-primary font-bold">{score}</span></span>
          <span className={`text-sm font-bold ${timeLeft <= 5 ? 'text-accent' : 'text-primary'}`}>{timeLeft}s</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-lg font-display font-semibold text-foreground">{q.q}</p>
        <div className="space-y-2">
          {q.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              disabled={selected !== null}
              className={`w-full text-left p-3 rounded-lg border transition-colors text-sm ${
                selected === null ? 'border-border hover:border-primary hover:bg-secondary' :
                i === q.answer ? 'border-green-500 bg-green-500/20 text-green-400' :
                i === selected ? 'border-accent bg-accent/20 text-accent' : 'border-border opacity-50'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default QuizGame;
