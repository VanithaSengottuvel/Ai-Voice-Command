import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Volume2, MessageCircle, Sparkles, Zap } from 'lucide-react';


interface Message {
  type: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

interface AptitudeQuestion {
  question: string;
  answer: string;
  explanation: string;
}

function App() {
  const [isListening, setIsListening] = useState(false);
  const [continuousMode, setContinuousMode] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [supportsSpeech, setSupportsSpeech] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sample data
  const aptitudeQuestions: AptitudeQuestion[] = [
    {
      question: "If a train travels 120 km in 2 hours, what is its average speed?",
      answer: "60 km/h",
      explanation: "Speed = Distance ÷ Time = 120 km ÷ 2 hours = 60 km/h"
    },
    {
      question: "What is the next number in the series 2, 6, 12, 20, ?",
      answer: "30",
      explanation: "Differences are +4, +6, +8, so next difference is +10 → 20 + 10 = 30."
    },
    {
      question: "If the cost of 5 pens is ₹50, what is the cost of 12 pens?",
      answer: "₹120",
      explanation: "1 pen = 50 ÷ 5 = ₹10. So 12 × 10 = ₹120."
    },
    {
      question: "A train running at 60 km/h crosses a pole in 9 seconds. What is the length of the train?",
      answer: "150 meters",
      explanation: "60 × 1000 ÷ 3600 = 16.67 m/s. Distance = 16.67 × 9 = 150 m."
    },
    {
      question: "The average of 10 numbers is 25. If one number is removed, the average becomes 24. What was the removed number?",
      answer: "34",
      explanation: "Total = 25×10=250. New total = 24×9=216. Removed = 250−216=34."
    },
    {
      question: "If a:b = 2:3 and b:c = 4:5, what is a:c?",
      answer: "8:15",
      explanation: "a:b=2:3 → 8:12, b:c=4:5 → 12:15, so a:c=8:15."
    },
    {
      question: "A man spends 2/5 of his salary. If his salary is ₹25,000, how much does he save?",
      answer: "₹15,000",
      explanation: "Spent = 2/5 × 25,000 = 10,000. Saved = 25,000 − 10,000 = 15,000."
    },
    {
      question: "The ratio of ages of A and B is 3:4. If A is 15 years old, what is B's age?",
      answer: "20 years",
      explanation: "3 → 15 means 1 part = 5. So 4 parts = 20."
    },
    {
      question: "The simple interest on ₹5000 at 10% per annum for 2 years is?",
      answer: "₹1000",
      explanation: "SI = (P×R×T)/100 = (5000×10×2)/100 = 1000."
    },
    {
      question: "A shopkeeper buys an article for ₹200 and sells it for ₹250. Find the profit %.",
      answer: "25%",
      explanation: "Profit = 250−200=50. % = 50/200 × 100 = 25%."
    },
    {
      question: "A clock shows 3:15. What is the angle between hour and minute hands?",
      answer: "7.5°",
      explanation: "Hour hand = 3×30 + (15/60)×30 = 97.5°. Minute hand = 15×6 = 90°. Difference = 7.5°."
    },
    {
      question: "If 12 men can complete a work in 8 days, how many men are required to complete it in 6 days?",
      answer: "16 men",
      explanation: "Work = Men×Days = 12×8=96. For 6 days: 96÷6=16."
    },
    {
      question: "What is the probability of getting a 3 when a dice is rolled?",
      answer: "1/6",
      explanation: "Total outcomes=6, Favorable=1 → 1/6."
    },
    {
      question: "A boat goes 12 km downstream in 3 hours and returns the same distance upstream in 4 hours. What is the speed of the boat in still water?",
      answer: "3.5 km/h",
      explanation: "Downstream=12/3=4, Upstream=12/4=3. Speed in still water=(4+3)/2=3.5 km/h."
    },
    {
      question: "The sum of first 20 natural numbers is?",
      answer: "210",
      explanation: "Formula n(n+1)/2 = 20×21/2=210."
    },
    {
      question: "Find the missing term: 5, 10, 20, 40, ?",
      answer: "80",
      explanation: "Each term is doubled → 5, 10, 20, 40, 80."
    }
  ];

  const jokes = [
    "Why don't programmers like nature? Too many bugs!",
    "Why do Java developers wear glasses? Because they don't C#!",
    "How many programmers does it take to change a light bulb? None, that's a hardware problem!",
    "Why did the programmer quit his job? He didn't get arrays!",
    "What's a programmer's favorite hangout place? Foo Bar!"
  ];

  const facts = [
    "Did you know that honey never spoils? Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still perfectly edible!",
    "A group of flamingos is called a 'flamboyance'.",
    "The human brain has approximately 86 billion neurons.",
    "Bananas are berries, but strawberries aren't!",
    "A day on Venus is longer than its year."
  ];

  const generalKnowledge = {
    "capital of india": "The capital of India is New Delhi.",
    "capital of usa": "The capital of USA is Washington, D.C.",
    "capital of france": "The capital of France is Paris.",
    "largest ocean": "The largest ocean in the world is the Pacific Ocean.",
    "highest mountain": "The highest mountain in the world is Mount Everest.",
    "smallest country": "The smallest country in the world is Vatican City.",
    "longest river": "The longest river in the world is the Nile River."
  };

  const scienceFacts = {
    "what is h2o": "H2O is the chemical formula for water, consisting of two hydrogen atoms and one oxygen atom.",
    "speed of light": "The speed of light in vacuum is approximately 299,792,458 meters per second.",
    "what is gravity": "Gravity is a fundamental force that attracts objects with mass toward each other.",
    "photosynthesis": "Photosynthesis is the process by which plants convert sunlight, carbon dioxide, and water into glucose and oxygen."
    
  };

  const websites = {
    "google": "https://www.google.com",
    "youtube": "https://www.youtube.com",
    "gmail": "https://www.gmail.com",
    "instagram": "https://www.instagram.com",
    "facebook": "https://www.facebook.com",
    "twitter": "https://www.twitter.com",
    "github": "https://www.github.com",
    "stackoverflow": "https://www.stackoverflow.com"
  };

  useEffect(() => {
    // Check for speech recognition support
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setSupportsSpeech(true);
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        setCurrentTranscript('');
      };

      recognitionRef.current.onresult = (event) => {
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript;
        setCurrentTranscript(transcript);
        
        if (event.results[current].isFinal) {
          handleVoiceCommand(transcript);
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        setCurrentTranscript('');
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        setCurrentTranscript('');
      };
    }

    // Initialize speech synthesis
    if ('speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }

    // Add welcome message
    setMessages([{
      type: 'assistant',
      text: 'Hello! I\'m VoicePilot, your voice-controlled AI assistant. Click the microphone to start speaking!',
      timestamp: new Date()
    }]);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getCurrentTime = (): string => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getCurrentDate = (): string => {
    const now = new Date();
    return now.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getWeather = (city: string): string => {
    // Mock weather data for demo
    const weatherData = {
      'salem': 'The current weather in Salem is Clear sky with 30°C.',
      'new york': 'The current weather in New York is Partly cloudy with 22°C.',
      'london': 'The current weather in London is Rainy with 15°C.',
      'tokyo': 'The current weather in Tokyo is Sunny with 28°C.',
      'default': `The current weather in ${city} is Sunny with 25°C.`
    };
    
    return weatherData[city.toLowerCase() as keyof typeof weatherData] || weatherData.default;
  };

  const solveMath = (expression: string): string => {
    try {
      // Simple math operations
      const mathExpression = expression
        .replace(/what is|solve|calculate/gi, '')
        .replace(/plus|\+/gi, '+')
        .replace(/minus|-/gi, '-')
        .replace(/times|multiplied by|\*/gi, '*')
        .replace(/divided by|\//gi, '/')
        .trim();

      // Check for specific math questions
      if (mathExpression.includes('square of')) {
        const num = parseInt(mathExpression.replace(/square of/gi, '').trim());
        return `The square of ${num} is ${num * num}.`;
      }
      
      if (mathExpression.includes('cube of')) {
        const num = parseInt(mathExpression.replace(/cube of/gi, '').trim());
        return `The cube of ${num} is ${num * num * num}.`;
      }

      // Basic arithmetic
      const result = Function(`"use strict"; return (${mathExpression})`)();
      return `The answer is ${result}.`;
    } catch (error) {
      return "I couldn't solve that math problem. Please try a simpler expression.";
    }
  };

  const processCommand = (command: string): string => {
    const lowerCommand = command.toLowerCase().trim();

    // Greetings
    if (lowerCommand.includes('hello') || lowerCommand.includes('hi')) {
      return 'Hello! How can I help you today?';
    }
    if (lowerCommand.includes('good morning')) {
      return 'Good morning! How can I assist you today?';
    }
    if (lowerCommand.includes('good evening')) {
      return 'Good evening! What can I do for you?';
    }
    if (lowerCommand.includes('good afternoon')) {
      return 'Good afternoon! How may I help you?';
    }

    // Time and Date
    if (lowerCommand.includes('time')) {
      return `The current time is ${getCurrentTime()}.`;
    }
    if (lowerCommand.includes('date')) {
      return `Today is ${getCurrentDate()}.`;
    }

    // Weather
    if (lowerCommand.includes('weather')) {
      const cityMatch = lowerCommand.match(/weather (?:in |for )?(.+)/);
      const city = cityMatch ? cityMatch[1] : 'your location';
      return getWeather(city);
    }

    // Websites
    for (const [site, url] of Object.entries(websites)) {
      if (lowerCommand.includes(`open ${site}`) || lowerCommand.includes(`${site}.com`)) {
        setTimeout(() => window.open(url, '_blank'), 1000);
        return `Opening ${site.charAt(0).toUpperCase() + site.slice(1)}`;
      }
    }

    // Apps (mock responses since we can't actually open desktop apps)
    if (lowerCommand.includes('open notepad') || lowerCommand.includes('notepad')) {
      return 'I would open Notepad if this were a desktop application.';
    }
    if (lowerCommand.includes('open vs code') || lowerCommand.includes('visual studio code')) {
      return 'I would open Visual Studio Code if this were a desktop application.';
    }
    if (lowerCommand.includes('open file manager') || lowerCommand.includes('file explorer')) {
      return 'I would open File Manager if this were a desktop application.';
    }

    // Math
    if (lowerCommand.includes('solve') || lowerCommand.includes('calculate') || lowerCommand.includes('what is') && /\d/.test(lowerCommand)) {
      return solveMath(lowerCommand);
    }

    // Aptitude questions
    if (lowerCommand.includes('aptitude question') || lowerCommand.includes('aptitude test')) {
      const randomQuestion = aptitudeQuestions[Math.floor(Math.random() * aptitudeQuestions.length)];
      return `Here's an aptitude question: ${randomQuestion.question}\n\nAnswer: ${randomQuestion.answer}\n\nExplanation: ${randomQuestion.explanation}`;
    }

    // Jokes
    if (lowerCommand.includes('joke') || lowerCommand.includes('funny')) {
      const randomJoke = jokes[Math.floor(Math.random() * jokes.length)];
      return randomJoke;
    }

    // Facts
    if (lowerCommand.includes('fact') || lowerCommand.includes('tell me something interesting')) {
      const randomFact = facts[Math.floor(Math.random() * facts.length)];
      return randomFact;
    }

    // General Knowledge
    for (const [question, answer] of Object.entries(generalKnowledge)) {
      if (lowerCommand.includes(question)) {
        return answer;
      }
    }

    // Science
    for (const [question, answer] of Object.entries(scienceFacts)) {
      if (lowerCommand.includes(question)) {
        return answer;
      }
    }

    // Default response
    return "I'm sorry, I didn't understand that command.";
  };

  const handleVoiceCommand = useCallback((transcript: string) => {
    if (!transcript.trim()) return;

    const userMessage: Message = {
      type: 'user',
      text: transcript,
      timestamp: new Date()
    };

    const response = processCommand(transcript);
    const assistantMessage: Message = {
      type: 'assistant',
      text: response,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage, assistantMessage]);
    
    // Speak the response
    if (synthRef.current && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(response);
      
      // Try to use a female voice
      const voices = synthRef.current.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.name.includes('Samantha') || 
        voice.name.includes('Google US English Female') ||
        voice.name.includes('Zira') ||
        voice.gender === 'female'
      );
      
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }
      
      utterance.rate = 0.9;
      utterance.pitch = 1.1;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      
      synthRef.current.speak(utterance);
    }
  }, []);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setContinuousMode(true);
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.log('Failed to start recognition:', error);
      }
    }
  };

  const stopListening = () => {
    setContinuousMode(false);
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit'
    });
  };

  if (!supportsSpeech) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 text-center text-white max-w-md">
          <Zap className="mx-auto mb-4 h-16 w-16 text-yellow-400" />
          <h2 className="text-2xl font-bold mb-4">Speech Recognition Not Supported</h2>
          <p className="text-gray-300">
            Your browser doesn't support speech recognition. Please use Chrome, Edge, or Safari for the best experience.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Sparkles className="h-8 w-8 text-yellow-400 mr-2" />
            <h1 className="text-4xl font-bold text-white">VoicePilot</h1>
            <Sparkles className="h-8 w-8 text-yellow-400 ml-2" />
          </div>
          <p className="text-gray-300">Your Voice-Controlled AI Assistant</p>
        </div>

        {/* Main Interface */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Chat Panel */}
          <div className="lg:col-span-2">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 h-96">
              <div className="flex items-center mb-4">
                <MessageCircle className="h-5 w-5 text-blue-400 mr-2" />
                <h2 className="text-lg font-semibold text-white">Conversation</h2>
              </div>
              
              <div className="h-72 overflow-y-auto space-y-3 pr-2">
                {messages.map((message, index) => (
                  <div key={index} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-sm px-4 py-2 rounded-2xl ${
                      message.type === 'user' 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-white/20 text-white backdrop-blur-sm'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                      <p className={`text-xs mt-1 ${
                        message.type === 'user' ? 'text-blue-100' : 'text-gray-300'
                      }`}>
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
                
                {currentTranscript && (
                  <div className="flex justify-end">
                    <div className="max-w-xs lg:max-w-sm px-4 py-2 rounded-2xl bg-blue-500/50 text-white border-2 border-blue-400">
                      <p className="text-sm">{currentTranscript}</p>
                      <p className="text-xs text-blue-100 mt-1">Listening...</p>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>
          </div>

          {/* Controls Panel */}
          <div className="space-y-6">
            {/* Voice Control */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Voice Control</h3>
              
              <div className="text-center">
                <button
                  onClick={isListening ? stopListening : startListening}
                  className={`relative mx-auto mb-4 w-20 h-20 rounded-full transition-all duration-300 ${
                    isListening 
                      ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/50' 
                      : 'bg-blue-500 hover:bg-blue-600 shadow-lg shadow-blue-500/50'
                  }`}
                  disabled={isSpeaking}
                >
                  {isListening ? (
                    <MicOff className="h-8 w-8 text-white mx-auto" />
                  ) : (
                    <Mic className="h-8 w-8 text-white mx-auto" />
                  )}
                  
                  {isListening && (
                    <div className="absolute inset-0 rounded-full border-4 border-red-300 animate-pulse"></div>
                  )}
                </button>
                
                <div className="flex items-center justify-center space-x-2 mb-2">
                  {isSpeaking && <Volume2 className="h-4 w-4 text-green-400" />}
                  <span className={`text-sm ${
                    isListening ? 'text-red-300' :
                    isSpeaking ? 'text-green-300' : 'text-gray-300'
                  }`}>
                    {isListening ? 'Listening...' : 
                     isSpeaking ? 'Speaking...' : 'Click to speak'}
                  </span>
                </div>
                
                <p className="text-xs text-gray-400 mt-2">
                  Click the microphone button to start voice recognition
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default App;