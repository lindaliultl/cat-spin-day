
import React, { useState, useEffect, useRef } from 'react';
import { Activity, SpinResult, CatState } from './types';
import { EXAMPLE_ITEMS, GENTLE_MESSAGES, CAT_QUOTES } from './constants';
import { Cat } from './components/Cat';
import { Wheel } from './components/Wheel';

const App: React.FC = () => {
  const [items, setItems] = useState<Activity[]>([]);
  const [completedItems, setCompletedItems] = useState<Activity[]>([]);
  const [newItem, setNewItem] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState<SpinResult | null>(null);
  const [spinTrigger, setSpinTrigger] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [catState, setCatState] = useState<CatState>('idle');
  const [showBubble, setShowBubble] = useState(false);
  const [currentCatQuote, setCurrentCatQuote] = useState('');
  const [isResultVisible, setIsResultVisible] = useState(false);
  const [isCatInCenter, setIsCatInCenter] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [eatingId, setEatingId] = useState<string | null>(null);
  const [eatingText, setEatingText] = useState<string>('');
  const [catYOffset, setCatYOffset] = useState<number>(0);
  const [catXOffset, setCatXOffset] = useState<number>(0);
  const [showHeart, setShowHeart] = useState(false);
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const listSectionRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const saved = localStorage.getItem('cat-spin-items-v3');
    if (saved) {
      try {
        setItems(JSON.parse(saved));
      } catch (e) {
        initializeExamples();
      }
    } else {
      initializeExamples();
    }

    const savedCompleted = localStorage.getItem('cat-spin-completed-v3');
    if (savedCompleted) {
      try {
        setCompletedItems(JSON.parse(savedCompleted));
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('cat-spin-items-v3', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    // Fixed: Remove redundant stringify call
    localStorage.setItem('cat-spin-completed-v3', JSON.stringify(completedItems));
  }, [completedItems]);

  const initializeExamples = () => {
    const examples = EXAMPLE_ITEMS.map(text => ({
      id: Math.random().toString(36).substr(2, 9),
      text
    }));
    setItems(examples);
  };

  const getAudioCtx = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const playMeow = () => {
    if (isMuted) return;
    try {
      const ctx = getAudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      
      osc.type = 'triangle';
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);
      filter.Q.setValueAtTime(1, now);
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(750, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(500, now + 0.4);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.05);
      gain.gain.linearRampToValueAtTime(0.02, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.5);
    } catch (e) {}
  };

  const triggerCheer = () => {
    setCatState('cheering');
    setTimeout(() => setCatState('idle'), 1200);
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    const item: Activity = {
      id: Math.random().toString(36).substr(2, 9),
      text: newItem.trim()
    };
    setItems(prev => [...prev, item]);
    setNewItem('');
    triggerCheer();
  };

  const updateItem = (id: string, text: string) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, text } : item));
    setEditingId(null);
  };

  const startDelete = (id: string) => {
    setPendingDeleteId(id);
    const element = itemRefs.current[id];
    const app = appRef.current;
    if (element && app) {
      const rect = element.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      setCatYOffset(rect.top - appRect.top);
      setCatXOffset(rect.right - appRect.left - 40);
    }
    setCatState('active');
    setCurrentCatQuote('really?');
    setShowBubble(true);
  };

  const cancelDelete = () => {
    setPendingDeleteId(null);
    setShowBubble(false);
    setCatState('idle');
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
    setPendingDeleteId(null);
    setShowBubble(false);
    setCatState('idle');
  };

  const completeItem = async (id: string) => {
    if (eatingId) return;
    const item = items.find(i => i.id === id);
    const app = appRef.current;
    if (!item || !app) return;

    const element = itemRefs.current[id];
    if (element) {
      const rect = element.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      setCatYOffset(rect.top - appRect.top);
      
      const tempSpan = document.createElement('span');
      tempSpan.style.font = '300 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
      tempSpan.style.visibility = 'hidden';
      tempSpan.style.position = 'absolute';
      tempSpan.textContent = item.text;
      document.body.appendChild(tempSpan);
      const textWidth = tempSpan.offsetWidth;
      document.body.removeChild(tempSpan);

      const startX = rect.left - appRect.left + textWidth;
      setCatXOffset(startX);
    }

    setEatingId(id);
    setEatingText(item.text);
    setCatState('eating');
    setShowBubble(false);

    let currentText = item.text;
    
    const eatInterval = setInterval(() => {
      if (currentText.length > 0) {
        currentText = currentText.slice(0, -1);
        setEatingText(currentText);
        
        const tempSpan = document.createElement('span');
        tempSpan.style.font = '300 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
        tempSpan.style.visibility = 'hidden';
        tempSpan.style.position = 'absolute';
        tempSpan.textContent = currentText;
        document.body.appendChild(tempSpan);
        const currentWidth = tempSpan.offsetWidth;
        document.body.removeChild(tempSpan);

        const el = itemRefs.current[id];
        if (el && app) {
          const r = el.getBoundingClientRect();
          const ar = app.getBoundingClientRect();
          setCatXOffset(r.left - ar.left + currentWidth);
        }
      } else {
        clearInterval(eatInterval);
        finishEating(item);
      }
    }, 120);
  };

  const finishEating = (item: Activity) => {
    playMeow();
    setShowHeart(true);
    setTimeout(() => {
      setShowHeart(false);
      setEatingId(null);
      setEatingText('');
      setCatState('idle');
      setCompletedItems(prev => [...prev, item]);
      setItems(prev => prev.filter(i => i.id !== item.id));
    }, 1000);
  };

  const handleSpin = () => {
    if (items.length === 0 || isSpinning) return;
    getAudioCtx();
    setIsSpinning(true);
    setSpinResult(null);
    setShowBubble(false);
    setIsResultVisible(false);
    setIsCatInCenter(false);
    setCatState('spinning');
    setSpinTrigger(prev => prev + 1);
  };

  const handleSpinEnd = (activity: string) => {
    const randomMsg = GENTLE_MESSAGES[Math.floor(Math.random() * GENTLE_MESSAGES.length)];
    const catQuote = CAT_QUOTES[Math.floor(Math.random() * CAT_QUOTES.length)];
    setSpinResult({ activity, message: randomMsg, catQuote });
    setCurrentCatQuote(catQuote);
    setIsSpinning(false);
    playMeow();
    setCatState('running');
    setIsCatInCenter(true);
    
    setTimeout(() => {
      setCatState('active');
      setIsResultVisible(true);
      setTimeout(() => setShowBubble(true), 400);
    }, 800);
  };

  const closeResult = () => {
    setIsResultVisible(false);
    setShowBubble(false);
    setIsCatInCenter(false);
    setSpinResult(null);
    setTimeout(() => setCatState('idle'), 800);
  };

  // Anchoring the cat default position near the list section header area.
  // The list section is roughly around 500-600px down.
  let catTopPos = '79px'; 
  let catLeftPos = '50%'; 
  let catTransform = 'translateX(-50%)';
  let transitionSpeed = '1000ms';
  let catPosition = 'absolute';
  let catZIndex = 'z-50';

  if (eatingId || pendingDeleteId) {
    catTopPos = `${catYOffset - 8}px`;
    catLeftPos = `${catXOffset}px`;
    catTransform = 'none';
    transitionSpeed = eatingId ? '120ms' : '500ms';
  } else if (isCatInCenter) {
    catPosition = 'fixed';
    catTopPos = 'calc(50% - 140px)'; 
    catLeftPos = '50%';
    catTransform = 'translateX(-50%)';
    if (isResultVisible) catZIndex = 'z-[70]'; 
  } else if (isSpinning) {
    catTopPos = '300px'; 
    catLeftPos = '50%';
    catTransform = 'translateX(-50%)';
  }

  return (
    <div ref={appRef} className="min-h-screen max-w-lg mx-auto px-8 py-4 flex flex-col items-center select-none overflow-x-hidden relative">
      
      {/* Moving Small Cat Overlay */}
      <div 
        className={`${catPosition} ${catZIndex} transition-all ease-in-out pointer-events-none`}
        style={{ 
          top: catTopPos, 
          left: catLeftPos, 
          transform: catTransform,
          transitionDuration: transitionSpeed
        }}
      >
        <div className="relative">
          <Cat state={catState} className="w-16 h-16 text-black" showHeart={showHeart} />
          <div className={`absolute left-full ml-2 top-2 transition-all duration-300 ${showBubble ? 'opacity-100 scale-100' : 'opacity-0 scale-90 translate-x-2'}`}>
            <div className="relative bg-white border border-gray-100 rounded-2xl px-3 py-1.5 min-w-[80px] max-w-[160px] shadow-lg">
              <p className="text-[10px] font-light text-gray-600 leading-snug">{currentCatQuote}</p>
              <div className="absolute -left-[4px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-white border-r border-b border-gray-100 rotate-45"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="w-full pt-4 mb-8 flex flex-col items-center text-center relative z-10">
        <button 
          onClick={() => setIsMuted(!isMuted)}
          className="absolute right-0 top-0 p-2 opacity-30 hover:opacity-100 transition-opacity"
          aria-label={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />
            </svg>
          )}
        </button>
        
        {/* 1. Tagline */}
        <p className="text-[10px] font-light text-gray-400 italic mb-1 mt-2">Make space for what you love.</p>
        
        {/* 2. App Title - Darkened as requested */}
        <h1 className="text-sm font-light tracking-[0.2em] uppercase text-gray-800 mb-4">Cat Spin Day</h1>
        
        {/* 3. Spacer for the Cat Area */}
        <div className="w-16 h-16" />
        
        {/* 4. Helper Line */}
        <p className="text-[9px] font-light text-gray-400 uppercase tracking-[0.2em] leading-relaxed">Let the cat help you decide.</p>
      </header>

      {/* Main Wheel Area */}
      <main className="w-full flex flex-col items-center gap-6 mb-12 mt-2">
        <Wheel items={items} isSpinning={isSpinning} onSpinEnd={handleSpinEnd} spinTrigger={spinTrigger} isMuted={isMuted} />
        <button
          onClick={handleSpin}
          disabled={isSpinning || items.length === 0}
          className={`px-10 py-2.5 rounded-full border border-gray-50 text-[10px] font-light tracking-[0.2em] uppercase transition-all ${isSpinning || items.length === 0 ? 'opacity-20 cursor-not-allowed' : 'hover:bg-black hover:text-white active:scale-95 hover:shadow-sm'}`}
        >
          {isSpinning ? '...' : 'Spin'}
        </button>
      </main>

      {/* Result Modal Overlay */}
      {isResultVisible && spinResult && (
        <div className="fixed inset-0 z-[60] bg-white/95 backdrop-blur-sm flex items-center justify-center p-8 fade-in">
          <div className="max-w-xs w-full text-center space-y-6 pt-12">
            <div className="space-y-3">
              <div className="text-[10px] font-light text-gray-400 uppercase tracking-[0.3em]">Today's Pick</div>
              <div className="text-xl font-light text-gray-900 leading-tight">{spinResult.activity}</div>
              <div className="w-8 h-px bg-gray-100 mx-auto my-3" />
              <p className="text-sm font-light text-gray-400 italic">{spinResult.message}</p>
            </div>
            <button onClick={closeResult} className="px-10 py-2.5 rounded-full border border-gray-100 text-[10px] font-light uppercase tracking-[0.2em] text-gray-400 hover:text-black hover:border-gray-300 transition-all">Okay</button>
          </div>
        </div>
      )}

      {/* List Section */}
      <section ref={listSectionRef} className="w-full border-t border-gray-50 pt-12 pb-12 relative">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[10px] font-light text-gray-500 uppercase tracking-[0.2em]">Someday List</h2>
          <span className="text-[9px] font-light text-gray-400 tracking-widest">{items.length} tasks</span>
        </div>
        <form onSubmit={addItem} className="mb-8 flex gap-4">
          <input
            type="text" value={newItem} onChange={(e) => setNewItem(e.target.value)}
            placeholder="What have you been meaning to try?"
            className="flex-1 bg-transparent border-b border-gray-300 px-0 py-1 text-sm font-light focus:outline-none focus:border-gray-400 transition-colors placeholder:text-gray-200"
          />
          <button type="submit" className="text-[10px] font-light text-gray-400 hover:text-black uppercase tracking-widest transition-colors">Add</button>
        </form>
        <div className="space-y-0.5 min-h-[120px]">
          {items.map(item => (
            <div 
              key={item.id} 
              ref={el => { itemRefs.current[item.id] = el; }} 
              className="group flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0 relative"
            >
              {editingId !== item.id && !eatingId && (
                <button onClick={() => startDelete(item.id)} className={`absolute -left-6 opacity-0 group-hover:opacity-100 p-1 text-gray-600 hover:text-gray-900 transition-all ${pendingDeleteId === item.id ? 'opacity-100 text-black' : ''}`} aria-label="Delete task">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M18 6L6 18M6 6l12 12" /></svg>
                </button>
              )}
              {pendingDeleteId === item.id ? (
                <div className="flex-1 flex items-center gap-4 text-[10px] font-light uppercase tracking-widest text-gray-400 fade-in">
                  <span>Really?</span>
                  <button onClick={() => removeItem(item.id)} className="text-black hover:text-red-400 transition-colors">Yes</button>
                  <button onClick={cancelDelete} className="hover:text-black transition-colors">No</button>
                </div>
              ) : editingId === item.id ? (
                <input autoFocus className="flex-1 bg-transparent border-none p-0 text-sm font-light focus:outline-none" defaultValue={item.text} onBlur={(e) => updateItem(item.id, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') updateItem(item.id, e.currentTarget.value); if (e.key === 'Escape') setEditingId(null); }} />
              ) : (
                <span onClick={() => setEditingId(item.id)} className={`text-sm font-light text-gray-600 truncate mr-4 flex-1 cursor-text hover:text-gray-900 transition-colors ${eatingId === item.id ? 'opacity-0' : ''}`}>{item.text}</span>
              )}
              {eatingId === item.id && <span className="absolute left-0 text-sm font-light text-gray-400 tracking-tight">{eatingText}</span>}
              {!eatingId && !pendingDeleteId && editingId !== item.id && (
                <button onClick={() => completeItem(item.id)} className="opacity-0 group-hover:opacity-100 px-2 py-1 text-gray-600 hover:text-gray-900 transition-all" aria-label="Complete task">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M20 6L9 17l-5-5" /></svg>
                </button>
              )}
            </div>
          ))}
          {items.length === 0 && <p className="text-[11px] font-light text-gray-300 italic py-12 text-center">Your list is empty. Add a curious dream.</p>}
        </div>
      </section>

      {/* Big Cat Archive */}
      <section className="w-full flex flex-col items-center pt-8 border-t border-gray-200 mb-20 relative">
        <div className="relative w-80 h-80 flex flex-col items-center">
          <Cat state="resting" variant="big" className="w-full h-full text-black opacity-[0.05]" />
          <div className="absolute top-[40%] left-1/2 -translate-x-1/2 w-64 h-36 pointer-events-none overflow-hidden flex flex-col items-center justify-start py-8 px-4">
            <div className="flex flex-wrap gap-x-2 gap-y-1 justify-center content-center max-w-full">
              {completedItems.slice().reverse().map((item) => (
                <span key={item.id} className="text-[9px] font-light text-gray-600/40 whitespace-nowrap italic tracking-tighter fade-in px-1 border-b border-gray-100/10">
                  {item.text.length > 20 ? item.text.substring(0, 18) + '...' : item.text}
                </span>
              ))}
            </div>
          </div>
        </div>
        <p className="text-[9px] font-light text-gray-400 tracking-[0.3em] uppercase mt-2">What you've done!</p>
      </section>

      <footer className="mt-8 mb-12 text-[9px] font-light text-gray-400 tracking-[0.4em] uppercase text-center opacity-60">A paw-sitive space for you</footer>
    </div>
  );
};

export default App;
