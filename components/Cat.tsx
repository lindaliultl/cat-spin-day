
import React from 'react';
import { CatState } from '../types';

interface CatProps {
  className?: string;
  state: CatState;
  showHeart?: boolean;
  variant?: 'small' | 'big';
}

export const Cat: React.FC<CatProps> = ({ className, state, showHeart, variant = 'small' }) => {
  const isIdle = state === 'idle';
  const isRunning = state === 'running';
  const isSpinning = state === 'spinning';
  const isCheering = state === 'cheering';
  const isEating = state === 'eating';
  const isResting = state === 'resting';
  const isBig = variant === 'big';

  const strokeWidth = "1.2";

  return (
    <div className={`relative inline-block ${className}`} style={{ perspective: '500px' }}>
      <style>{`
        @keyframes breathe {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.98); }
        }
        @keyframes bigBreathe {
          0%, 100% { transform: scaleY(1) scaleX(1); }
          50% { transform: scaleY(0.97) scaleX(1.01); }
        }
        @keyframes runningBounce {
          0%, 100% { transform: translateY(0) scaleX(1); }
          50% { transform: translateY(-4px) scaleX(1.02); }
        }
        @keyframes cheeringJump {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-15px) scale(1.05); }
        }
        @keyframes catSpinHorizontal {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(360deg); }
        }
        @keyframes mouthEat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(2px); }
        }
        @keyframes heartFloat {
          0% { transform: translateY(0) scale(0.5); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translateY(-20px) scale(1.2); opacity: 0; }
        }
        .cat-breathe {
          animation: breathe 3s ease-in-out infinite;
          transform-origin: bottom;
        }
        .cat-big-breathe {
          animation: bigBreathe 6s ease-in-out infinite;
          transform-origin: bottom;
        }
        .cat-running {
          animation: runningBounce 0.2s ease-in-out infinite;
          transform-origin: bottom;
        }
        .cat-cheering {
          animation: cheeringJump 0.4s ease-out 2;
          transform-origin: bottom;
        }
        .cat-spinning-anim {
          animation: catSpinHorizontal 0.5s linear infinite;
          transform-origin: center;
        }
        .cat-eating-anim {
          animation: mouthEat 0.1s ease-in-out infinite;
        }
        .cat-heart {
          animation: heartFloat 1s ease-out forwards;
        }
        .transition-path {
          transition: d 0.3s ease-in-out;
        }
      `}</style>

      {showHeart && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-red-400 cat-heart pointer-events-none">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </div>
      )}

      <svg 
        viewBox="0 0 100 100" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth={strokeWidth}
        className={`w-full h-full ${
          isSpinning ? 'cat-spinning-anim' : 
          isCheering ? 'cat-cheering' :
          isRunning ? 'cat-running' : 
          isResting ? 'cat-big-breathe' :
          'cat-breathe'
        }`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <g>
          {/* Tail Group */}
          <g
            transform={
              isBig
                ? "translate(-13, -15) scale(1.15)"
                : undefined
            }
          >
            <path
              d="M20 75 Q10 70 12 60 Q15 50 25 55"
              strokeLinecap="round"
            />
          </g>
          
          {/* Body Group */}
          <g>
            <path 
              className="transition-path"
              d={isBig 
                ? "M15 75 Q50 90 95 75 Q100 45 80 40 Q50 30 20 40 Q10 45 15 75" 
                : (isIdle || isEating || isResting
                  ? "M25 75 Q50 85 85 75 Q90 50 75 45 Q50 35 25 45 Q15 50 25 75" 
                  : "M25 75 Q50 85 85 75 Q90 40 70 35 Q50 30 30 35 Q15 45 25 75")
              }
              strokeLinecap="round"
            />
          </g>

          {/* Head Group (includes ears and face) */}
          <g transform={
            isBig 
              ? "translate(5, -4) scale(1.05)" 
              : (isIdle || isEating || isResting ? "translate(0, 0)" : "translate(0, -5)")
          } style={{ transition: 'transform 0.3s' }}>
            
            {/* Ears Subgroup */}
            <g transform={isBig ? "translate(0, -2)" : ""}>
              <path d="M40 40 L35 25 L50 38" strokeLinecap="round" />
              <path d="M70 40 L75 25 L60 38" strokeLinecap="round" />
            </g>
            
            {/* Face Features */}
            <g>
              {isIdle || isEating ? (
                <>
                  <path d="M42 55 Q45 57 48 55" strokeLinecap="round" strokeWidth="0.8" />
                  <path d="M62 55 Q65 57 68 55" strokeLinecap="round" strokeWidth="0.8" />
                </>
              ) : isResting ? (
                <>
                  <path d="M42 56 L48 56" strokeWidth="0.8" strokeLinecap="round" />
                  <path d="M62 56 L68 56" strokeWidth="0.8" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="45" cy="55" r="1.5" fill="currentColor" />
                  <circle cx="65" cy="55" r="1.5" fill="currentColor" />
                </>
              )}
              
              {/* Mouth */}
              <g className={isEating ? 'cat-eating-anim' : ''}>
                <path d="M53 62 Q55 64 57 62" strokeLinecap="round" strokeWidth="0.8" />
                <path d="M55 63 L55 67 Q52 70 50 68" strokeLinecap="round" strokeWidth="0.8" />
                <path d="M55 67 Q58 70 60 68" strokeLinecap="round" strokeWidth="0.8" />
              </g>
              
              {/* Whiskers */}
              <path d="M35 60 L25 58" strokeLinecap="round" strokeWidth="0.6" />
              <path d="M35 65 L25 67" strokeLinecap="round" strokeWidth="0.6" />
              <path d="M75 60 L85 58" strokeLinecap="round" strokeWidth="0.6" />
              <path d="M75 65 L85 67" strokeLinecap="round" strokeWidth="0.6" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
