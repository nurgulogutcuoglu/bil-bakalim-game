import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from './store/useGameStore';
import { useWebSocket } from './hooks/useWebSocket';
import { Scoreboard } from './components/Scoreboard';
import { SmokeBombEffect } from './components/SmokeBombEffect';
import { Avatar } from './components/Avatar';

const QUESTIONS = [
  { text: "Eyfel Kulesi'nin meşale dahil boyu kaç metredir?", answer: 330 },
  { text: "Titanik yolcu gemisi hangi yılda battı?", answer: 1912 },
  { text: "Dünya ile Ay arasındaki ortalama mesafe kaç bin kilometredir?", answer: 384 },
  { text: "Özgürlük Heykeli'nin meşale dahil yüksekliği kaç metredir?", answer: 93 },
  { text: "Çin Seddi'nin resmi olarak ölçülen toplam uzunluğu kaç bin kilometredir?", answer: 21 },
  { text: "Pisa Kulesi'nin yapımının tamamlanması kaç yıl sürmüştür?", answer: 199 },
  { text: "Empire State Gökdeleni'nde toplam kaç kat vardır?", answer: 102 },
  { text: "Yetişkin bir insan vücudunda toplam kaç adet kemik bulunur?", answer: 206 },
  { text: "Bir futbol maçındaki standart kalenin genişliği kaç santimetredir?", answer: 732 },
  { text: "Everest Dağı'nın resmi olarak ölçülen yüksekliği kaç metredir?", answer: 8848 },
];

export default function App() {
  const roomCode = useGameStore((state) => state.roomCode);
  const username = useGameStore((state) => state.username);
  const players = useGameStore((state) => state.players);
  const activePlayerId = useGameStore((state) => state.activePlayerId);
  const isHost = useGameStore((state) => state.isHost);
  const gameState = useGameStore((state) => state.gameState);
  const currentQuestion = useGameStore((state) => state.currentQuestion);
  const currentRound = useGameStore((state) => state.currentRound);
  const totalRounds = useGameStore((state) => state.totalRounds);
  const timeLeft = useGameStore((state) => state.timeLeft);
  const timelineCountdown = useGameStore((state) => state.timelineCountdown);
  
  const guesses = useGameStore((state) => state.guesses);
  const correctAnswer = useGameStore((state) => state.correctAnswer);
  const exactCorrectValue = useGameStore((state) => state.exactCorrectValue);
  const leaderboard = useGameStore((state) => state.leaderboard);

  const connectionStatus = useGameStore((state) => state.connectionStatus);
  const connectionErrorMsg = useGameStore((state) => state.connectionErrorMsg);
  const customServerUrl = useGameStore((state) => state.customServerUrl);
  const setCustomServerUrl = useGameStore((state) => state.setCustomServerUrl);

  const setRoomCode = useGameStore((state) => state.setRoomCode);
  const setUsername = useGameStore((state) => state.setUsername);
  const setPlayers = useGameStore((state) => state.setPlayers);
  const setActivePlayerId = useGameStore((state) => state.setActivePlayerId);
  const setIsHost = useGameStore((state) => state.setIsHost);
  const setGameState = useGameStore((state) => state.setGameState);
  const setTotalRounds = useGameStore((state) => state.setTotalRounds);
  const setQuestion = useGameStore((state) => state.setQuestion);
  const setTimelineResults = useGameStore((state) => state.setTimelineResults);
  const decrementTime = useGameStore((state) => state.decrementTime);
  const decrementTimelineCountdown = useGameStore((state) => state.decrementTimelineCountdown);
  const getLockedAvatars = useGameStore((state) => state.getLockedAvatars);

  const ws = useWebSocket();

  // Local state for forms
  const [inputName, setInputName] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [guessVal, setGuessVal] = useState('');
  const [hasGuessedThisRound, setHasGuessedThisRound] = useState(false);

  // Landing Page Sub-states: 'CHOOSE', 'CREATING_CODE', 'JOIN_ENTRY'
  const [landingSubState, setLandingSubState] = useState('CHOOSE');
  const [generatedCode, setGeneratedCode] = useState('');
  const [copyStatus, setCopyStatus] = useState('Kopyala');

  // Server settings modal state
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [tempServerUrl, setTempServerUrl] = useState(customServerUrl);

  // Open shared invitation links such as /?room=ABC123 or /room/ABC123 directly on the join form.
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const queryRoom = urlParams.get('room');
    const pathMatch = window.location.pathname.match(/^\/room\/([a-zA-Z0-9]{6})\/?$/);
    const targetCode = queryRoom ? queryRoom.toUpperCase() : (pathMatch ? pathMatch[1].toUpperCase() : null);

    if (targetCode && targetCode.length === 6) {
      setInputCode(targetCode);
      setLandingSubState('JOIN_ENTRY');
    }
  }, []);

  // Helper to get DiceBear avatar URL
  const getAvatarUrl = (avatarId) => {
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=Avatar${avatarId}`;
  };

  // Timer Tick
  useEffect(() => {
    if (gameState !== 'QUESTION') return;
    const interval = setInterval(() => {
      decrementTime();
    }, 1000);
    return () => clearInterval(interval);
  }, [gameState, decrementTime]);

  // Live countdown timer for TIMELINE results phase (6, 5, 4, 3, 2, 1, 0)
  useEffect(() => {
    if (gameState !== 'TIMELINE') return;
    const interval = setInterval(() => {
      decrementTimelineCountdown();
    }, 1000);
    return () => clearInterval(interval);
  }, [gameState, decrementTimelineCountdown]);

  // When timer hits 0 during QUESTION state, automatically transition to TIMELINE phase
  useEffect(() => {
    if (gameState === 'QUESTION' && timeLeft === 0) {
      const qIndex = (currentRound - 1) % QUESTIONS.length;
      const currentAns = QUESTIONS[qIndex]?.answer || 330;
      const userGuessVal = parseFloat(guessVal) || 0;

      if (!guesses || guesses.length === 0) {
        const fallbackGuesses = [
          {
            username: username || 'Oyuncu',
            avatar_id: activePlayer?.avatar_id || 1,
            value: userGuessVal
          }
        ];
        setTimelineResults(fallbackGuesses, currentAns, players);
      }
    }
  }, [gameState, timeLeft]);

  // Reset guessing flag when a new question arrives
  useEffect(() => {
    if (gameState === 'QUESTION') {
      setGuessVal('');
      setHasGuessedThisRound(false);
    }
  }, [gameState, currentQuestion]);

  // Set auto-guess value when Exact Correct joker is used
  useEffect(() => {
    if (exactCorrectValue !== null && exactCorrectValue !== undefined) {
      setGuessVal(exactCorrectValue.toString());
      setHasGuessedThisRound(true);
    }
  }, [exactCorrectValue]);

  // Generate code on button click, without instantly joining the socket lobby
  const triggerCreateCodeView = () => {
    if (!inputName.trim()) {
      alert("Lütfen önce kullanıcı adınızı girin!");
      return;
    }
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedCode(code);
    setLandingSubState('CREATING_CODE');
  };

  const handleEnterLobbyWithCreatedCode = () => {
    const name = inputName.trim();
    setUsername(name);
    setRoomCode(generatedCode);
    const mockId = Date.now();
    setActivePlayerId(mockId);
    setIsHost(true);
    setPlayers([{ id: mockId, username: name, avatar_id: 1, is_host: true, is_ready: false, score: 0, streak: 0, smoke_bombs_count: 0, exact_correct_count: 0 }]);
    setGameState('LOBBY');
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (!inputName.trim()) {
      alert("Lütfen kullanıcı adınızı girin!");
      return;
    }
    if (!inputCode.trim()) {
      alert("Lütfen 6 haneli oda kodunu girin!");
      return;
    }
    const name = inputName.trim();
    setUsername(name);
    setRoomCode(inputCode.toUpperCase());
    const mockId = Date.now();
    setActivePlayerId(mockId);
    setIsHost(false);
    setPlayers([{ id: mockId, username: name, avatar_id: 1, is_host: false, is_ready: false, score: 0, streak: 0, smoke_bombs_count: 0, exact_correct_count: 0 }]);
    setGameState('LOBBY');
  };

  const handleAvatarClick = (avatarId) => {
    ws.selectAvatar(avatarId);
    setPlayers(players.map(p => String(p.id) === String(activePlayerId) ? { ...p, avatar_id: avatarId } : p));
  };

  const getInviteUrl = (code) => {
    const target = code || generatedCode || roomCode;
    return `${window.location.origin}/?room=${target}`;
  };

  const handleCopyCode = () => {
    const link = getInviteUrl(generatedCode || roomCode);
    navigator.clipboard.writeText(link);
    setCopyStatus('Link Kopyalandı! ✓');
    setTimeout(() => setCopyStatus('Kopyala'), 2000);
  };

  const handleCopyLink = () => {
    const link = getInviteUrl(generatedCode || roomCode);
    navigator.clipboard.writeText(link);
    setCopyStatus('Davet Linki Kopyalandı! ✓');
    setTimeout(() => setCopyStatus('Davet Linkini Paylaş'), 2000);
  };

  const handleSelectTotalRounds = (rounds) => {
    setTotalRounds(rounds);
    ws.updateTotalRounds(rounds);
  };

  const handleReadyAndStart = () => {
    if (!isHost) return;
    ws.startGame();
  };

  const handleNextRound = () => {
    ws.nextRound();
  };

  const handleSendGuess = (e) => {
    e.preventDefault();
    if (guessVal === '' || hasGuessedThisRound) return;
    
    ws.submitGuess(parseFloat(guessVal));
    setHasGuessedThisRound(true);
  };

  const handleUseExactCorrect = () => {
    ws.useExactCorrectJoker();
  };

  const activePlayer = players.find(p => String(p.id) === String(activePlayerId));
  const lockedAvatars = getLockedAvatars();

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 font-sans relative overflow-hidden">
      {/* Background visual styles */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.06)_0%,rgba(0,0,0,0)_70%)] pointer-events-none" />

      {/* Top Header bar with connection status & server settings */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-40 pointer-events-auto">
        <div className="flex items-center gap-2">
          {connectionStatus === 'CONNECTED' && (
            <span className="px-3 py-1 text-xs font-bold bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center gap-1.5 shadow-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Sunucuya Bağlı
            </span>
          )}
          {connectionStatus === 'CONNECTING' && (
            <span className="px-3 py-1 text-xs font-bold bg-amber-950/80 border border-amber-500/30 text-amber-400 rounded-full flex items-center gap-1.5 shadow-md">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              {connectionErrorMsg || 'Sunucuya Bağlanılıyor...'}
            </span>
          )}
          {(connectionStatus === 'DISCONNECTED' || connectionStatus === 'ERROR') && (
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 text-xs font-bold bg-rose-950/80 border border-rose-500/30 text-rose-400 rounded-full flex items-center gap-1.5 shadow-md">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                {connectionErrorMsg || 'Bağlantı Yok'}
              </span>
              <button
                type="button"
                onClick={ws.reconnect}
                className="px-2.5 py-1 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 rounded-full text-white transition shadow-md"
              >
                🔄 Yeniden Dene
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setTempServerUrl(customServerUrl);
            setShowServerSettings(true);
          }}
          className="px-3 py-1.5 text-xs font-bold bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-300 rounded-xl transition flex items-center gap-1.5 shadow-md cursor-pointer"
          title="Sunucu Ayarları"
        >
          ⚙️ Sunucu Ayarları
        </button>
      </div>

      {/* Server Settings Modal */}
      {showServerSettings && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5"
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 className="font-extrabold text-lg text-indigo-400 flex items-center gap-2">
                ⚙️ Sunucu Ayarları
              </h3>
              <button
                type="button"
                onClick={() => setShowServerSettings(false)}
                className="text-slate-400 hover:text-white font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <label className="text-xs text-slate-300 font-semibold block">
                Render / WebSocket Sunucu Adresi (URL):
              </label>
              <input
                type="text"
                placeholder="Örn: wss://bil-bakalim-ws-nurgul.onrender.com"
                value={tempServerUrl}
                onChange={(e) => setTempServerUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
              />
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Render'da açtığınız Python Web Service adresinizi (örn: <code className="text-indigo-300 font-mono">wss://bil-bakalim-ws-nurgul.onrender.com</code>) buraya yazabilirsiniz.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setCustomServerUrl('');
                  setTempServerUrl('');
                  ws.reconnect();
                  setShowServerSettings(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 transition cursor-pointer"
              >
                Varsayılana Sıfırla
              </button>
              <button
                type="button"
                onClick={() => {
                  setCustomServerUrl(tempServerUrl.trim());
                  ws.reconnect();
                  setShowServerSettings(false);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-md cursor-pointer"
              >
                Kaydet ve Bağlan
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <AnimatePresence mode="wait">

        {/* SCREEN 1: LANDING */}
        {gameState === 'LANDING' && (
          <motion.div
            key="landing"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-8 shadow-2xl space-y-6 text-center"
          >
            <div>
              <span className="text-5xl">🎯</span>
              <h1 className="text-3xl font-black mt-3 bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
                BİL BAKALIM!
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Sayı Tahmin ve Sabotaj Oyunu
              </p>
            </div>

            {/* Always enter nickname first */}
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Kullanıcı Adı"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center font-semibold"
              />

              <div className="h-px bg-slate-800 my-4" />

              {/* Sub-State Choose Options */}
              {landingSubState === 'CHOOSE' && (
                <div className="space-y-3">
                  <button
                    onClick={triggerCreateCodeView}
                    className="w-full py-3.5 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-500 transition duration-300 shadow-lg"
                  >
                    Oda Oluştur
                  </button>
                  <button
                    onClick={() => {
                      if (!inputName.trim()) {
                        alert("Lütfen önce kullanıcı adınızı girin!");
                        return;
                      }
                      setLandingSubState('JOIN_ENTRY');
                    }}
                    className="w-full py-3.5 rounded-xl font-bold bg-slate-850 hover:bg-slate-800 border border-slate-750 transition duration-300"
                  >
                    Odaya Gir
                  </button>
                </div>
              )}

              {/* Sub-State: Created Code Showcase (Oda Oluşturuldu ekranı) */}
              {landingSubState === 'CREATING_CODE' && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4"
                >
                  <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                    <span className="font-mono text-2xl font-black text-indigo-400 tracking-wider">
                      {generatedCode}
                    </span>
                    <button
                      onClick={handleCopyCode}
                      className="px-3 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 rounded-lg transition"
                    >
                      {copyStatus}
                    </button>
                  </div>

                  <button
                    onClick={handleCopyLink}
                    className="w-full py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-750 border border-slate-700 transition"
                  >
                    🔗 Davet Linkini Paylaş
                  </button>

                  <button
                    onClick={handleEnterLobbyWithCreatedCode}
                    className="w-full py-3.5 rounded-xl font-black bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 transition duration-300 shadow-lg text-white"
                  >
                    Lobiye Giriş Yap
                  </button>

                  <button
                    onClick={() => setLandingSubState('CHOOSE')}
                    className="text-xs text-slate-500 hover:underline block mx-auto"
                  >
                    Geri Dön
                  </button>
                </motion.div>
              )}

              {/* Sub-State: Join Entry Form (Odaya Girme ekranı) */}
              {landingSubState === 'JOIN_ENTRY' && (
                <motion.form
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onSubmit={handleJoinRoom}
                  className="space-y-4"
                >
                  <input
                    type="text"
                    placeholder="6 Haneli Oda Kodu"
                    maxLength={6}
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center font-bold tracking-widest uppercase text-xl"
                  />
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-500 transition duration-300 shadow-lg text-white"
                  >
                    Giriş Yap
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setLandingSubState('CHOOSE')}
                    className="text-xs text-slate-500 hover:underline block mx-auto"
                  >
                    Geri Dön
                  </button>
                </motion.form>
              )}
            </div>
          </motion.div>
        )}

        {/* SCREEN 2: LOBBY */}
        {gameState === 'LOBBY' && (
          <motion.div
            key="lobby"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            <div className="md:col-span-2 bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-6">
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <div>
                  <h2 className="text-xl font-extrabold text-indigo-400">Oyun Lobisi</h2>
                  <p className="text-slate-400 text-xs mt-1 flex items-center gap-2">
                    Kod: <span className="font-bold text-white bg-slate-800 px-2 py-0.5 rounded border border-slate-700">{roomCode}</span>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-2.5 py-1 text-[11px] font-bold bg-indigo-600/80 hover:bg-indigo-500 rounded border border-indigo-500/40 text-white transition flex items-center gap-1"
                      title="Oda davet linkini kopyala"
                    >
                      🔗 Linki Kopyala
                    </button>
                  </p>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400 font-semibold">Tur Sayısı:</span>
                      <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/80">
                        {[5, 7, 10].map((rounds) => (
                          <button
                            key={rounds}
                            type="button"
                            onClick={() => handleSelectTotalRounds(rounds)}
                            className={`px-3 py-1 text-xs font-bold rounded-lg transition-all duration-300 cursor-pointer ${
                              totalRounds === rounds
                                ? 'bg-indigo-600 text-white shadow-md'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {rounds}
                          </button>
                        ))}
                      </div>
                    </div>
                  
                  <div className="text-slate-400 text-xs font-semibold">
                    {players.length} / 10 Oyuncu
                  </div>
                </div>
              </div>

              {/* Avatar Picker */}
              <div>
                <h3 className="font-semibold text-sm text-slate-300 mb-3">Karakterini Seç:</h3>
                <div className="grid grid-cols-5 gap-3">
                  {[...Array(10)].map((_, i) => {
                    const avatarId = i + 1;
                    const isSelectedByMe = activePlayer?.avatar_id === avatarId;
                    const isLocked = lockedAvatars.includes(avatarId);

                    return (
                      <button
                        key={avatarId}
                        onClick={() => !isLocked && handleAvatarClick(avatarId)}
                        disabled={isLocked}
                        className={`aspect-square rounded-2xl flex flex-col items-center justify-center relative font-bold transition-all duration-300 ${
                          isSelectedByMe
                            ? 'bg-gradient-to-br from-indigo-500 to-purple-600 border-2 border-indigo-400 text-white shadow-lg shadow-indigo-500/20 scale-105'
                            : isLocked
                            ? 'bg-slate-800/20 border border-slate-850 text-slate-600 cursor-not-allowed opacity-30 grayscale'
                            : 'bg-slate-800/60 border border-slate-700 hover:border-slate-500 hover:bg-slate-750 text-slate-300'
                        }`}
                      >
                        {/* High quality bitmoji vector avatar */}
                        <Avatar 
                          avatarId={avatarId}
                          className="w-14 h-14"
                          alt={`Avatar ${avatarId}`}
                        />
                        <span className="text-[10px] mt-1">#{avatarId}</span>
                        {isLocked && (
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-950/60 rounded-2xl text-[10px] font-black text-rose-500 tracking-wider">
                            KİLİTLİ
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Connected Players List in Lobby */}
              <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4">
                <h3 className="font-semibold text-xs text-indigo-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>👥 Lobideki Oyuncular ({players.length}):</span>
                  {players.length < 2 && (
                    <span className="text-[11px] text-amber-400 font-normal">Diğer oyuncunun katılması bekleniyor...</span>
                  )}
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {players.map((p) => {
                    const isSelf = String(p.id) === String(activePlayerId);
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                          isSelf
                            ? 'bg-indigo-600/30 border-indigo-500/50 text-indigo-200'
                            : 'bg-slate-800/80 border-slate-700 text-slate-200'
                        }`}
                      >
                        <Avatar avatarId={p.avatar_id} className="w-6 h-6 rounded-full" alt={p.username} />
                        <span>{p.username}</span>
                        {p.is_host && <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">Kurucu</span>}
                        {isSelf && <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded">Sen</span>}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between items-center pt-6 border-t border-slate-800">
                <span className="text-xs text-slate-400">
                  {isHost 
                    ? (players.length > 1 ? '🎉 Oyuncular hazır! Oyunu başlatabilirsiniz.' : '⚠️ En az 1 arkadaşınız daha girince oyuna başlayın!')
                    : '⏳ Kurucunun oyunu başlatması bekleniyor...'}
                </span>
                
                {isHost && (
                  <button
                    onClick={handleReadyAndStart}
                    className="px-8 py-3.5 rounded-xl font-black bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 transition duration-300 shadow-lg text-white hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    Oyunu Başlat 🚀
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center">
              <Scoreboard useSabotage={ws.useSabotage} />
            </div>
          </motion.div>
        )}

        {/* SCREEN 3: QUESTION (Guessing Phase) */}
        {gameState === 'QUESTION' && (
          <motion.div
            key="question"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            <div className="md:col-span-2 bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-8 shadow-2xl flex flex-col justify-between relative min-h-[400px]">
              
              {/* Question Header Info */}
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-indigo-400 font-bold">
                  TUR {currentRound} / {totalRounds}
                </span>
                
                {/* Timer Circle */}
                <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center font-black text-lg ${
                  timeLeft <= 5 ? 'border-rose-500 text-rose-500 animate-pulse' : 'border-indigo-500 text-indigo-400'
                }`}>
                  {timeLeft}
                </div>
              </div>

              {/* Question Body */}
              <div className="my-8 text-center space-y-4">
                <h2 className="text-2xl md:text-3xl font-black text-slate-100 tracking-tight leading-snug">
                  {currentQuestion || "Soru Yükleniyor..."}
                </h2>
              </div>

              {/* Form Input Guess */}
              <form onSubmit={handleSendGuess} className="space-y-4">
                <div className="flex gap-3">
                  <input
                    type="number"
                    step="any"
                    disabled={hasGuessedThisRound}
                    placeholder={hasGuessedThisRound ? "Tahminin Kilitlendi" : "Tahmininizi yazın..."}
                    value={guessVal}
                    onChange={(e) => setGuessVal(e.target.value)}
                    className="flex-1 px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center font-bold text-xl"
                  />
                  <button
                    type="submit"
                    disabled={hasGuessedThisRound || guessVal === ''}
                    className={`px-8 rounded-xl font-bold transition duration-300 shadow-md ${
                      hasGuessedThisRound
                        ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/20 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {hasGuessedThisRound ? 'Kilitlendi' : 'Tahmin Et'}
                  </button>
                </div>

                {/* Kesin Doğru Joker */}
                {activePlayer?.exact_correct_count > 0 && !hasGuessedThisRound && (
                  <button
                    type="button"
                    onClick={handleUseExactCorrect}
                    className="w-full py-2.5 rounded-xl font-bold bg-amber-600 hover:bg-amber-500 text-white text-xs tracking-wider uppercase transition duration-300"
                  >
                    🎯 Kesin Doğru Jokerini Kullan! ({activePlayer.exact_correct_count})
                  </button>
                )}
              </form>
            </div>

            <div className="flex flex-col items-center">
              <Scoreboard useSabotage={ws.useSabotage} />
            </div>
          </motion.div>
        )}

        {/* SCREEN 4: TIMELINE (Round Results) */}
        {gameState === 'TIMELINE' && (
          <motion.div
            key="timeline"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            <div className="md:col-span-2 bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-8 shadow-2xl flex flex-col justify-between min-h-[450px]">
              <div>
                <h2 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">Tur Sonuçları</h2>
                <p className="text-slate-400 text-xs mt-1">Tahminlerin doğru cevaba yakınlığına göre sıralaması</p>
              </div>

              {/* Correct Answer Glow Box */}
              <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-2xl p-5 text-center shadow-lg my-3">
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block mb-1">Doğru Cevap</span>
                <span className="text-3xl font-black text-emerald-300 drop-shadow-[0_0_15px_rgba(16,185,129,0.25)]">
                  {correctAnswer}
                </span>
              </div>

              {/* Sorted Predictions Cards */}
              <div className="space-y-2.5 my-4 overflow-y-auto max-h-[300px] pr-1">
                {[...guesses]
                  .sort((a, b) => Math.abs(a.value - correctAnswer) - Math.abs(b.value - correctAnswer))
                  .map((guess, idx) => {
                    const diff = guess.value - correctAnswer;
                    const isExact = diff === 0;
                    // Format diff with + / - and truncate float decimals nicely
                    const formattedDiff = isExact 
                      ? 'Tam İsabet!' 
                      : (diff > 0 ? `+${diff.toFixed(1).replace('.0', '')}` : `${diff.toFixed(1).replace('.0', '')}`);
                    const isBest = idx === 0;

                    return (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.25, type: 'spring', stiffness: 90 }}
                        className={`flex items-center justify-between p-3.5 rounded-xl border transition-all duration-300 ${
                          isBest
                            ? 'bg-indigo-950/30 border-indigo-500/40 shadow-lg shadow-indigo-950/20 ring-1 ring-indigo-500/10'
                            : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/70'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`font-black text-xs w-5 text-center ${isBest ? 'text-indigo-400 text-sm' : 'text-slate-500'}`}>
                            {idx + 1}.
                          </span>
                          <Avatar 
                            avatarId={guess.avatar_id} 
                            alt={guess.username}
                            className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 shrink-0"
                          />
                          <div>
                            <span className="font-bold text-sm block text-slate-200">{guess.username}</span>
                            <span className="text-xs text-slate-400">
                              Tahmin: <strong className="text-slate-200 font-semibold">{guess.value}</strong>
                            </span>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-black tracking-wide ${
                            isExact 
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse'
                              : diff > 0
                              ? 'bg-rose-500/15 text-rose-400 border border-rose-500/25'
                              : 'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                          }`}>
                            {formattedDiff}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
              </div>

              <div className="flex justify-between items-center pt-2">
                <span className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                  {timelineCountdown > 0
                    ? `Sonraki tura ${timelineCountdown} saniye sonra otomatik geçilecek...`
                    : `Sonraki tura geçiliyor...`}
                </span>
                
                <button
                  onClick={handleNextRound}
                  className="px-6 py-2.5 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition duration-300 shadow-md cursor-pointer hover:scale-105 active:scale-95"
                >
                  Sonraki Tura Geç 🚀
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <Scoreboard useSabotage={ws.useSabotage} />
            </div>
          </motion.div>
        )}

        {/* SCREEN 5: FINISHED (Leaderboard podium) */}
        {gameState === 'FINISHED' && (
          <motion.div
            key="finished"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-xl bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-8 shadow-2xl text-center space-y-6"
          >
            <div>
              <span className="text-6xl">🏆</span>
              <h1 className="text-3xl font-black mt-3 bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-500">
                OYUN BİTTİ!
              </h1>
              <p className="text-slate-400 text-xs mt-1">Şampiyonlar Kürsüsü</p>
            </div>

            <div className="space-y-3 my-6">
              {leaderboard.map((player, rank) => {
                const colors = [
                  'from-yellow-400/20 to-yellow-600/10 border-yellow-500/40',
                  'from-slate-400/20 to-slate-600/10 border-slate-400/30',
                  'from-amber-600/20 to-amber-700/10 border-amber-600/30'
                ];
                const podiumColor = colors[rank] || 'from-slate-800/30 to-slate-800/10 border-slate-800/50';

                return (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border bg-gradient-to-r ${podiumColor}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-black text-lg w-6">
                        {rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : `${rank + 1}.`}
                      </span>
                      <Avatar 
                        avatarId={player.avatar_id} 
                        alt={player.username}
                        className="w-8 h-8 bg-slate-700 rounded-full shrink-0"
                      />
                      <span className="font-bold text-sm text-slate-100">{player.username}</span>
                    </div>
                    
                    <span className="font-black text-indigo-400">{player.score} Puan</span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 pt-2">
              <button
                onClick={() => ws.returnToLobby()}
                className="w-full py-3.5 rounded-xl font-extrabold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white transition duration-300 shadow-lg cursor-pointer hover:scale-102 active:scale-98"
              >
                🔄 Aynı Odada Tekrar Oyna (Lobiye Dön)
              </button>

              <button
                onClick={() => {
                  setLandingSubState('CHOOSE');
                  setGameState('LANDING');
                }}
                className="w-full py-3 rounded-xl font-bold bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 transition duration-300 cursor-pointer"
              >
                🏠 Ana Sayfaya Dön
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SmokeBombEffect />
    </div>
  );
}
