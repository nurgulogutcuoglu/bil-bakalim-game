import { create } from 'zustand';

export const useGameStore = create((set, get) => ({
  // Room and player state
  roomCode: '',
  username: '',
  players: [],
  activePlayerId: null,
  isHost: false,
  
  // Game round state
  gameState: 'LANDING', // LANDING, LOBBY, QUESTION, TIMELINE, FINISHED
  currentQuestion: null,
  currentRound: 1,
  totalRounds: 5,
  timeLeft: 0,
  timelineCountdown: 6,
  
  // Timeline round results
  guesses: [],
  correctAnswer: null,
  exactCorrectValue: null,

  // Finished leaderboard
  leaderboard: [],
  guessedPlayerIds: [],
  
  // Connection and Server config state
  connectionStatus: 'DISCONNECTED', // DISCONNECTED, CONNECTING, CONNECTED, ERROR
  connectionErrorMsg: '',
  customServerUrl: localStorage.getItem('custom_backend_url') || '',

  // Local active effects (Sabotage)
  isSmokeScreened: false,
  smokeScreenDuration: 5,

  // Actions
  setConnectionStatus: (status, errorMsg = '') => set({ connectionStatus: status, connectionErrorMsg: errorMsg }),
  setCustomServerUrl: (url) => {
    localStorage.setItem('custom_backend_url', url);
    set({ customServerUrl: url });
  },
  setRoomCode: (code) => set({ roomCode: code.toUpperCase() }),
  setUsername: (name) => set({ username: name }),
  setPlayers: (players) => set({ players }),
  setActivePlayerId: (id) => set({ activePlayerId: id }),
  setIsHost: (isHost) => set({ isHost }),
  setGameState: (state) => set({ gameState: state }),
  setExactCorrectValue: (val) => set({ exactCorrectValue: val }),
  setTotalRounds: (rounds) => set({ totalRounds: rounds }),
  addGuessedPlayerId: (id) => set((state) => ({ guessedPlayerIds: [...state.guessedPlayerIds, String(id)] })),
  resetGuessedPlayerIds: () => set({ guessedPlayerIds: [] }),
  
  setQuestion: (question, duration, round) => set({
    currentQuestion: question,
    timeLeft: duration,
    currentRound: round,
    exactCorrectValue: null,
    guessedPlayerIds: [],
    gameState: 'QUESTION'
  }),
  
  setTimelineResults: (guesses, correctAnswer, players) => set({
    guesses,
    correctAnswer,
    players,
    timelineCountdown: 6,
    gameState: 'TIMELINE'
  }),

  setGameFinished: (leaderboard) => set({
    leaderboard,
    gameState: 'FINISHED'
  }),

  decrementTime: () => set((state) => ({ 
    timeLeft: Math.max(0, state.timeLeft - 1) 
  })),

  decrementTimelineCountdown: () => set((state) => ({
    timelineCountdown: Math.max(0, state.timelineCountdown - 1)
  })),

  // Handle avatar locking locally/optimistically with type-safe string comparisons
  getLockedAvatars: () => {
    const { players, activePlayerId } = get();
    if (!activePlayerId) return [];
    return players
      .filter(p => String(p.id) !== String(activePlayerId))
      .map(p => p.avatar_id)
      .filter(id => id !== null && id !== undefined);
  },

  // Trigger smoke screen overlay on current player
  triggerSmokeScreen: (duration = 5) => {
    set({ isSmokeScreened: true, smokeScreenDuration: duration });
  },
  
  clearSmokeScreen: () => set({ isSmokeScreened: false })
}));
