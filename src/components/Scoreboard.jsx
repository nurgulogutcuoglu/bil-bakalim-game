import React, { useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export const Scoreboard = ({ useSabotage }) => {
  const players = useGameStore((state) => state.players);
  const activePlayerId = useGameStore((state) => state.activePlayerId);
  const guessedPlayerIds = useGameStore((state) => state.guessedPlayerIds);
  const gameState = useGameStore((state) => state.gameState);
  
  const activePlayer = players.find(p => String(p.id) === String(activePlayerId));
  
  // Track if sabotage targeting mode is active
  const [isTargetingMode, setIsTargetingMode] = useState(false);

  const handleSabotageClick = () => {
    if (activePlayer && activePlayer.smoke_bombs_count > 0) {
      setIsTargetingMode(!isTargetingMode);
    }
  };

  const executeSabotage = (targetId) => {
    if (useSabotage) {
      useSabotage(targetId);
      setIsTargetingMode(false);
    }
  };

  return (
    <div className="relative max-w-sm w-full bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700/50 p-4 shadow-2xl text-white">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-lg text-slate-100 flex items-center gap-2">
          <span>📊</span> Skor Tablosu
        </h3>
        
        {/* Smoke Bomb Status button */}
        {activePlayer && activePlayer.smoke_bombs_count > 0 && (
          <button
            onClick={handleSabotageClick}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-300 ${
              isTargetingMode
                ? 'bg-rose-600 hover:bg-rose-700 animate-pulse text-white'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            {isTargetingMode ? 'Hedef Seçiliyor...' : `Sis Bombası At (${activePlayer.smoke_bombs_count})`}
          </button>
        )}
      </div>

      {/* Players List */}
      <div className="space-y-2">
        {[...players]
          .sort((a, b) => b.score - a.score)
          .map((player) => {
          const isSelf = String(player.id) === String(activePlayerId);
          const canBeTargeted = isTargetingMode && !isSelf;
          const hasGuessed = gameState === 'QUESTION' && guessedPlayerIds.includes(String(player.id));

          return (
            <div
              key={player.id}
              onClick={() => canBeTargeted && executeSabotage(player.id)}
              className={`flex items-center justify-between p-2 rounded-xl transition-all duration-300 ${
                isSelf ? 'bg-indigo-600/20 border border-indigo-500/30' : 'bg-slate-800/40 hover:bg-slate-800/60'
              } ${
                canBeTargeted ? 'cursor-crosshair border-rose-500/80 scale-102 ring-2 ring-rose-500/50 hover:bg-rose-950/40' : ''
              }`}
            >
              {/* Left Side: Avatar & Name */}
              <div className="flex items-center gap-3">
                <div className="relative w-9 h-9 rounded-full bg-slate-750 border-2 border-slate-600/80 overflow-hidden flex items-center justify-center">
                  {player.avatar_id ? (
                    <img 
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=Avatar${player.avatar_id}`} 
                      alt="Avatar"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="font-bold text-xs">?</span>
                  )}
                  {player.streak >= 2 && (
                    <span className="absolute -bottom-1 -right-1 text-xs">🔥</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-sm">
                      {player.username} {isSelf && <span className="text-[10px] bg-slate-700 px-1.5 py-0.5 rounded text-slate-300">Sen</span>}
                    </span>
                    {hasGuessed && (
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded font-bold animate-pulse">
                        ✓ OK
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Seri: {player.streak}x
                  </div>
                </div>
              </div>

              {/* Right Side: Score and Joker count indicators */}
              <div className="flex items-center gap-3">
                {/* Joker Inventories */}
                <div className="flex gap-1">
                  {player.smoke_bombs_count > 0 && (
                    <span title="Sis Bombası" className="text-xs">💨 {player.smoke_bombs_count}</span>
                  )}
                  {player.exact_correct_count > 0 && (
                    <span title="Kesin Doğru" className="text-xs">🎯 {player.exact_correct_count}</span>
                  )}
                </div>
                
                {/* Score */}
                <div className="text-right">
                  <span className="font-bold text-indigo-400">{player.score}</span>
                  <span className="text-[9px] text-slate-400 block">Puan</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {isTargetingMode && (
        <div className="mt-2 text-center text-xs text-rose-400 font-semibold animate-pulse">
          Hedef almak istediğin rakibin avatarına tıkla!
        </div>
      )}
    </div>
  );
};
