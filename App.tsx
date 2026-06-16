
import React, { useState, useRef, useEffect } from 'react';
import { generateTutorResponse, generateAudio, generateTutorResponseStream } from './services/geminiService';
import { Message, Role } from './types';
import { RobotAvatar } from './components/RobotAvatar';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Unlock, 
  RefreshCw, 
  Send, 
  Sparkles, 
  Languages, 
  HelpCircle,
  AlertCircle,
  LogOut,
  Sliders,
  Settings,
  Cpu,
  Info
} from 'lucide-react';

const App: React.FC = () => {
  const [isLocked, setIsLocked] = useState(true);
  const [passphrase, setPassphrase] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Speech and player state
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en-US' | 'ar-SA'>('en-US');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isBotSpeaking, setIsBotSpeaking] = useState(false);
  
  // High Performance voice engine state customization
  const [voiceEngine, setVoiceEngine] = useState<'device' | 'neural'>('device');
  const [voiceRate, setVoiceRate] = useState<number>(1.12); // Speed optimized
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [showVoiceSettings, setShowVoiceSettings] = useState<boolean>(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const activeAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  // Handle Speech Recognition Setup dynamically
  useEffect(() => {
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognitionClass) {
      const rec = new SpeechRecognitionClass();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = voiceLang;

      rec.onstart = () => {
        setIsListening(true);
        setInterimTranscript('');
      };

      rec.onresult = (event: any) => {
        let interim = '';
        let finalTrans = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTrans += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        if (finalTrans) {
          setInput(prev => {
            const trimmed = prev.trim();
            return trimmed ? `${trimmed} ${finalTrans}` : finalTrans;
          });
        }
        setInterimTranscript(interim);
      };

      rec.onerror = (event: any) => {
        console.error('Speech Recognition Error:', event.error);
        if (event.error === 'not-allowed') {
          setError("Microphone permission denied. Please check site permissions.");
        } else {
          setError(`Mic capture interrupted: ${event.error}`);
        }
        setTimeout(() => setError(null), 4000);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current = rec;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
    };
  }, [voiceLang]);

  const toggleListening = () => {
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      setError("Speech recognition is not fully supported in your browser. Google Chrome is recommended.");
      setTimeout(() => setError(null), 4000);
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.error(err);
      }
    } else {
      stopAudio(); // Stop bot voice output first so mic doesn't capture it
      try {
        if (recognitionRef.current) {
          recognitionRef.current.start();
        }
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
      }
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passphrase.toLowerCase().includes('simsim')) {
      setIsLocked(false);
      setMessages([{
        id: '1',
        role: Role.BOT,
        content: "Ah, 'Simsim'! The cave of knowledge is open. I am Al-Hakeem, your advanced Robo-Tutor. Let us explore the wonders of Arabic in Arglisch together.",
        timestamp: new Date()
      }]);
    } else {
      setError("Incorrect. Hint: Think of the magic words 'Open ______'.");
      setTimeout(() => setError(null), 3000);
    }
  };

  // Load browser voices on initiation for optimized instant playback
  useEffect(() => {
    if ('speechSynthesis' in window) {
      const loadVoices = () => {
        window.speechSynthesis.getVoices();
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
      return () => {
        if (window.speechSynthesis) {
          window.speechSynthesis.onvoiceschanged = null;
        }
      };
    }
  }, []);

  const stopAudio = () => {
    // 1. Cancel local browser synthesizers immediately
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (err) {}
    }
    
    // 2. Halt pending network audio streaming client
    if (activeAudioSourceRef.current) {
      try {
        activeAudioSourceRef.current.stop();
      } catch (err) {
        // already stopped
      }
      activeAudioSourceRef.current = null;
    }
    
    setIsBotSpeaking(false);
  };

  const speakDeviceSync = (rawText: string) => {
    stopAudio();
    if (!('speechSynthesis' in window)) {
      setError("Local voice support not detected on this browser.");
      return;
    }

    try {
      setIsBotSpeaking(true);

      // Clean markdown tags, emojis, and formatting for dynamic, high-speed human listening rhythm
      const cleaned = rawText
        .replace(/[*#`_\-]/g, ' ') 
        .replace(/\[.*?\]/g, '')  
        .replace(/\(.*?\)/g, '')
        .replace(/Al-Hakeem:?/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleaned);
      const availableVoices = window.speechSynthesis.getVoices();
      
      let voiceMatch = null;
      if (voiceLang === 'ar-SA') {
        voiceMatch = availableVoices.find(v => v.lang.toLowerCase().startsWith('ar')) || 
                     availableVoices.find(v => v.lang.toLowerCase().includes('sa'));
        utterance.lang = 'ar-SA';
      } else {
        voiceMatch = availableVoices.find(v => v.lang.toLowerCase().startsWith('en')) || 
                     availableVoices.find(v => v.lang.toLowerCase().includes('us'));
        utterance.lang = 'en-US';
      }

      if (voiceMatch) {
         utterance.voice = voiceMatch;
      }

      utterance.rate = voiceRate; // customized user slider rate (defaults to 1.12x for snappy flow!)
      utterance.pitch = 1.0;

      utterance.onend = () => {
        setIsBotSpeaking(false);
      };

      utterance.onerror = (e) => {
        console.error("Local synth error:", e);
        setIsBotSpeaking(false);
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("Local synthesizer exception:", e);
      setIsBotSpeaking(false);
    }
  };

  const playAudioResponse = async (text: string) => {
    stopAudio();
    
    if (voiceEngine === 'device') {
      // 100% Client-Side Instant Speech (No Network Delay!)
      speakDeviceSync(text);
    } else {
      // High-Quality Gemini Generative Neural Audio Synthesis
      const base64 = await generateAudio(text);
      if (base64) {
        try {
          setIsBotSpeaking(true);
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (!AudioContextClass) {
            throw new Error("Web Audio API is not supported.");
          }
          
          // Recreate context to ensure it runs correctly on browser interactions
          const audioCtx = new AudioContextClass();
          audioContextRef.current = audioCtx;

          const binaryString = window.atob(base64);
          const len = binaryString.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }

          // Convert raw 16-bit PCM buffer to Float32Array
          const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
          const float32 = new Float32Array(int16.length);
          for (let i = 0; i < int16.length; i++) {
            float32[i] = int16[i] / 32768.0;
          }

          // Setup buffer source at Gemini prebuilt voice sample rate (24000Hz)
          const buffer = audioCtx.createBuffer(1, float32.length, 24000);
          buffer.getChannelData(0).set(float32);

          const source = audioCtx.createBufferSource();
          source.buffer = buffer;
          source.connect(audioCtx.destination);
          
          source.onended = () => {
            setIsBotSpeaking(false);
            audioCtx.close();
          };

          activeAudioSourceRef.current = source;
          source.start(0);
        } catch (err) {
          console.error("Audio playback element error:", err);
          setIsBotSpeaking(false);
        }
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isThinking) return;

    // Mutate state & cancel bot speeches before taking new user entry
    stopAudio();
    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.error(err);
      }
    }

    const currentMsgText = input.trim();

    const userMsg: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      content: currentMsgText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    const botMsgId = (Date.now() + 1).toString();
    const botMsgPlaceholder: Message = {
      id: botMsgId,
      role: Role.BOT,
      content: "",
      timestamp: new Date()
    };

    const history = messages.map(m => ({
      role: m.role === Role.USER ? 'user' as const : 'model' as const,
      parts: [{ text: m.content }]
    }));

    try {
      let isThinkingShutOff = false;
      const botResponse = await generateTutorResponseStream(
        currentMsgText,
        history,
        true,
        (streamedSoFar) => {
          if (!isThinkingShutOff) {
            setIsThinking(false);
            isThinkingShutOff = true;
            setMessages(prev => [...prev, botMsgPlaceholder]);
          }
          setMessages(prev => 
            prev.map(m => m.id === botMsgId ? { ...m, content: streamedSoFar } : m)
          );
        }
      );

      setIsThinking(false);

      // Trigger automatic audio play if activated
      if (autoSpeak) {
        if (botResponse.length < 450) {
          playAudioResponse(botResponse);
        }
      }
    } catch (err) {
      console.error("Chat Stream Error:", err);
      setIsThinking(false);
      setMessages(prev => prev.filter(m => m.id !== botMsgId));
      setError("Temporary wireless linkage loss. Please try to re-submit.");
      setTimeout(() => setError(null), 4000);
    }
  };

  if (isLocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
        <div className="max-w-md w-full glass p-8 rounded-3xl text-center space-y-6 border border-sky-900/50 shadow-2xl">
          <RobotAvatar isThinking={false} isSpeaking={false} />
          <h1 className="text-3xl font-bold text-sky-400">RoboTutor Al-Hakeem</h1>
          <p className="text-slate-400 text-sm">
            Riddle: I am the magic seed that opens the cave of wonders. What is my name in Arglisch?
          </p>
          <form onSubmit={handleUnlock} className="space-y-4">
            <input 
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Enter the magic word..."
              className="w-full bg-slate-900 border border-sky-800 rounded-xl px-4 py-3 text-sky-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all"
            />
            {error && <p className="text-red-400 text-xs animate-shake">{error}</p>}
            <button 
              type="submit"
              className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              <span>INITIALIZE UPLINK</span>
            </button>
          </form>
          <div className="text-[10px] text-slate-600 tracking-widest uppercase mt-8">
            Global Knowledge Network | Protocol V2.5
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200">
      {/* Header */}
      <header className="glass px-6 py-4 flex items-center justify-between border-b border-sky-900/30 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sky-500/20 rounded-full flex items-center justify-center border border-sky-400/50">
            <span className="text-sky-400 font-bold">H</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-sky-100">Al-Hakeem</h2>
              {isBotSpeaking && (
                <span className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                  <span className="text-[9px] text-emerald-400 uppercase tracking-widest font-mono">Speaking</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-[10px] text-slate-400 uppercase tracking-tighter">Secure Arglisch Uplink Active</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isBotSpeaking && (
            <button
              onClick={stopAudio}
              className="px-3 py-1.5 bg-red-950/40 border border-red-500/35 hover:bg-red-900/50 text-red-400 rounded-xl text-xs font-mono transition-all flex items-center gap-1.5"
              title="Stop bot speech playback"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>Mute</span>
            </button>
          )}
          <button 
            onClick={() => setShowVoiceSettings(!showVoiceSettings)}
            className={`p-2 transition-colors border rounded-xl ${
              showVoiceSettings 
                ? 'text-sky-400 bg-sky-950/40 border-sky-800' 
                : 'text-slate-500 hover:text-sky-400 bg-slate-900/40 border-sky-950'
            }`}
            title="Audio Core Parameters"
          >
            <Sliders className="w-5 h-5" />
          </button>
          <button 
            onClick={() => window.location.reload()}
            className="p-2 text-slate-500 hover:text-sky-400 transition-colors bg-slate-900/40 border border-sky-950 rounded-xl"
            title="Reset Conversation"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Chat Area */}
      <main 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950"
      >
        <div className="max-w-3xl mx-auto py-8">
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex ${msg.role === Role.USER ? 'justify-end' : 'justify-start'} mb-6 `}
            >
              <div className={`max-w-[85%] rounded-3xl px-6 py-4 shadow-xl ${
                msg.role === Role.USER 
                ? 'bg-sky-600 text-white rounded-br-none border border-sky-500/30' 
                : 'glass text-slate-200 border border-sky-900/50 rounded-bl-none'
              }`}>
                {msg.role === Role.BOT && (
                  <div className="flex items-center gap-2 mb-2 justify-between border-b border-sky-900/20 pb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                      <span className="text-[10px] font-bold text-sky-400 tracking-widest uppercase font-mono">System Response</span>
                    </div>
                    
                    <button 
                      onClick={() => playAudioResponse(msg.content)}
                      className="p-1 hover:bg-sky-500/20 rounded-lg transition-colors border border-sky-900/10"
                      title="Speak Message Out Loud"
                    >
                      <Volume2 className="w-4 h-4 text-sky-400 hover:text-sky-300" />
                    </button>
                  </div>
                )}
                <div className={`whitespace-pre-wrap ${msg.role === Role.BOT ? 'leading-relaxed' : ''}`}>
                  {msg.content}
                </div>
                <div className={`text-[9px] mt-2 opacity-50 ${msg.role === Role.USER ? 'text-right' : 'text-left'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
          {isThinking && (
            <div className="flex justify-start mb-6">
              <div className="glass px-6 py-4 rounded-3xl rounded-bl-none border border-sky-900/50 flex gap-1 items-center">
                <span className="w-2 h-2 bg-sky-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-sky-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-sky-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                <span className="text-xs text-sky-400 ml-2 font-mono">Deciphering...</span>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer / Input Area */}
      <footer className="glass p-4 border-t border-sky-900/30 bg-slate-950/80">
        <div className="max-w-3xl mx-auto relative space-y-3">
          
          {/* Audio Core Control Drawer */}
          {showVoiceSettings && (
            <div className="border border-sky-900/50 bg-slate-950/90 rounded-2xl p-4 space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-200 shadow-2xl">
              <div className="flex items-center justify-between border-b border-sky-950 pb-2">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-sky-400 animate-spin-slow" />
                  <span className="text-xs font-bold text-sky-400 tracking-wider font-mono uppercase">Audio Core Parameters</span>
                </div>
                <span className="text-[9px] text-slate-500 uppercase tracking-widest font-mono">v3.5 // IN-BROWSER ACCELERATOR</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
                {/* TTS engine switcher */}
                <div className="space-y-1.5">
                  <label className="text-slate-400 block text-[9px] uppercase tracking-wider">Acoustic Synth Mode</label>
                  <div className="flex bg-slate-900 rounded-lg p-0.5 border border-sky-950">
                    <button
                      type="button"
                      onClick={() => setVoiceEngine('device')}
                      className={`flex-1 py-1 rounded-md transition-all text-[9px] uppercase tracking-wider ${
                        voiceEngine === 'device' 
                          ? 'bg-sky-600 text-white font-bold shadow-md' 
                          : 'text-slate-500 hover:text-sky-400'
                      }`}
                      title="Skip cloud latency: use instant local browser speaker utility"
                    >
                      🚀 Instant Device
                    </button>
                    <button
                      type="button"
                      onClick={() => setVoiceEngine('neural')}
                      className={`flex-1 py-1 rounded-md transition-all text-[9px] uppercase tracking-wider ${
                        voiceEngine === 'neural' 
                          ? 'bg-sky-600 text-white font-bold shadow-md' 
                          : 'text-slate-500 hover:text-sky-400'
                      }`}
                      title="Cloud high fidelity robot tone synthesis"
                    >
                      🤖 Neural Cloud
                    </button>
                  </div>
                </div>

                {/* Speed Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[9px] uppercase tracking-wider text-slate-400">
                    <span>Speech Rhythm (Rate)</span>
                    <span className="text-sky-400 font-bold font-mono">{voiceRate}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.8"
                    max="1.7"
                    step="0.05"
                    value={voiceRate}
                    onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                    className="w-full h-1.5 accent-sky-500 cursor-pointer bg-slate-900 rounded-lg appearance-none border border-sky-950"
                  />
                </div>

                {/* Auto speaking checkbox toggle */}
                <div className="space-y-1.5">
                  <label className="text-slate-400 block text-[9px] uppercase tracking-wider">Speech Autoplayback</label>
                  <button
                    type="button"
                    onClick={() => setAutoSpeak(!autoSpeak)}
                    className={`w-full py-1 rounded-md border text-[9px] uppercase font-bold tracking-wider transition-all ${
                      autoSpeak 
                        ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/50 hover:bg-emerald-950/40 ' 
                        : 'bg-slate-900 text-slate-500 border-sky-950 hover:text-slate-400'
                    }`}
                  >
                    {autoSpeak ? "✅ Autoplay ON" : "❌ Manual Speak"}
                  </button>
                </div>
              </div>

              <div className="flex gap-2 text-[10px] text-slate-400 bg-sky-950/20 border border-sky-900/20 p-2.5 rounded-xl leading-relaxed">
                <Info className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                <p>
                  {voiceEngine === 'device' 
                    ? "Instant Device skips standard server request cycles to speak the streamed response using client synthesizers with absolutely zero network latency." 
                    : "Neural Cloud routes completed streaming outputs through deep generative models to yield advanced robotic expressions."
                  }
                </p>
              </div>
            </div>
          )}

          {/* Audio controls bar */}
          <div className="flex items-center justify-between text-xs px-2">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 flex items-center gap-1">
                <Languages className="w-3.5 h-3.5 text-sky-500" />
                <span>Talk Back Language:</span>
              </span>
              <div className="flex bg-slate-900 rounded-lg p-0.5 border border-sky-950">
                <button
                  type="button"
                  onClick={() => setVoiceLang('en-US')}
                  className={`px-2 py-1 rounded-md transition-all text-[10px] uppercase font-mono tracking-wider ${
                    voiceLang === 'en-US' 
                      ? 'bg-sky-600 text-white font-bold' 
                      : 'text-slate-500 hover:text-sky-400'
                  }`}
                >
                  🇺🇸 English
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceLang('ar-SA')}
                  className={`px-2 py-1 rounded-md transition-all text-[10px] uppercase font-mono tracking-wider ${
                    voiceLang === 'ar-SA' 
                      ? 'bg-sky-600 text-white font-bold' 
                      : 'text-slate-500 hover:text-sky-400'
                  }`}
                >
                  🇸🇦 Arabic
                </button>
              </div>
            </div>

            {isListening && (
              <span className="flex items-center gap-1.5 text-red-400 font-mono text-[10px] uppercase tracking-wider animate-pulse">
                <span className="w-2 h-2 bg-red-500 rounded-full" />
                <span>System Listening...</span>
              </span>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <input 
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isListening 
                    ? "Speak clearly now... voice is being transcribed." 
                    : "Ask Al-Hakeem about Arabic..."
                }
                className={`w-full bg-slate-900/80 border rounded-2xl py-4 pl-6 pr-14 text-sky-50 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all placeholder:text-slate-600 ${
                  isListening ? 'border-red-500/50 bg-red-950/5' : 'border-sky-900'
                }`}
              />
              
              {/* Voice Transcription preview when speaking */}
              {isListening && interimTranscript && (
                <div className="absolute left-6 right-14 -top-8 bg-slate-900 text-sky-300 px-3 py-1 rounded-lg border border-red-500/20 text-xs truncate max-w-full animate-fade-in font-mono shadow-xl z-20">
                  <span className="text-red-400 mr-1">Live:</span> {interimTranscript}
                </div>
              )}
            </div>

            {/* Talk back microphone button */}
            <button 
              type="button"
              onClick={toggleListening}
              className={`p-4 rounded-xl transition-all active:scale-95 flex items-center justify-center border ${
                isListening 
                  ? 'bg-red-600 hover:bg-red-500 text-white border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]' 
                  : 'bg-slate-900 hover:bg-slate-800 text-sky-400 border-sky-900 hover:text-sky-300'
              }`}
              title={isListening ? "Stop listening for voice" : "Talk back with Voice input"}
            >
              {isListening ? <MicOff className="w-5 h-5 animate-pulse" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Custom Send message button with Lucide Send icon */}
            <button 
              type="submit"
              disabled={isThinking || !input.trim()}
              className="p-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:bg-slate-700 rounded-xl text-white transition-all active:scale-95 flex items-center justify-center"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>

          {/* Quick Arabic Suggestions list */}
          <div className="mt-2 flex gap-4 overflow-x-auto pb-2 scrollbar-hide no-scrollbar">
            {['How do you say "Hello" in Arabic?', 'Show me Numbers 1 to 5', 'Translate "shukran"', 'Riddle hint please'].map(suggestion => (
              <button
                key={suggestion}
                onClick={() => setInput(suggestion)}
                className="whitespace-nowrap px-4 py-1.5 rounded-full border border-sky-900/50 text-[11px] text-sky-400 hover:bg-sky-500/10 transition-colors font-mono"
              >
                {suggestion}
              </button>
            ))}
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-950/40 border border-red-900 text-red-400 text-xs px-4 py-2.5 rounded-xl absolute w-full left-0 -top-12 z-20 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

        </div>
      </footer>
    </div>
  );
};

export default App;
