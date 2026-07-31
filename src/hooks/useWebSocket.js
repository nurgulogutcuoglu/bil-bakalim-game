import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

export const useWebSocket = () => {
  const socketRef = useRef(null);
  const isConnectingRef = useRef(false);
  
  const roomCode = useGameStore((state) => state.roomCode);
  const username = useGameStore((state) => state.username);
  
  const setPlayers = useGameStore((state) => state.setPlayers);
  const setQuestion = useGameStore((state) => state.setQuestion);
  const setTimelineResults = useGameStore((state) => state.setTimelineResults);
  const setGameFinished = useGameStore((state) => state.setGameFinished);
  const setGameState = useGameStore((state) => state.setGameState);
  
  const setActivePlayerId = useGameStore((state) => state.setActivePlayerId);
  const setIsHost = useGameStore((state) => state.setIsHost);
  
  const triggerSmokeScreen = useGameStore((state) => state.triggerSmokeScreen);
  const setExactCorrectValue = useGameStore((state) => state.setExactCorrectValue);
  const setTotalRounds = useGameStore((state) => state.setTotalRounds);
  const addGuessedPlayerId = useGameStore((state) => state.addGuessedPlayerId);

  // Keep activePlayerId in a ref so socket handlers don't cause re-renders
  const activePlayerIdRef = useRef(null);
  const activePlayerId = useGameStore((state) => state.activePlayerId);
  useEffect(() => {
    activePlayerIdRef.current = activePlayerId;
  }, [activePlayerId]);

  useEffect(() => {
    if (!roomCode || !username) return;

    // Prevent duplicate connections
    if (
      isConnectingRef.current ||
      (socketRef.current &&
        (socketRef.current.readyState === WebSocket.OPEN ||
         socketRef.current.readyState === WebSocket.CONNECTING))
    ) {
      return;
    }

    isConnectingRef.current = true;

    // Use local Django server during development or when accessing via local IP/localhost
    const isLocal =
      import.meta.env.DEV ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      /^192\.168\.\d+\.\d+$/.test(window.location.hostname) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+$/.test(window.location.hostname) ||
      /^10\.\d+\.\d+\.\d+$/.test(window.location.hostname) ||
      window.location.hostname.endsWith('.local');

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsBaseUrl = import.meta.env.VITE_WS_BASE_URL || 'wss://bil-bakalim-ws-nurgul.onrender.com';
    const wsUrl = isLocal
      ? `${wsProtocol}//${window.location.hostname}:8000/ws/game/${roomCode}/`
      : `${wsBaseUrl}/ws/game/${roomCode}/`;
    
    console.log('[WS] Connecting to', wsUrl);
    socketRef.current = new WebSocket(wsUrl);

    socketRef.current.onopen = () => {
      console.log('[WS] Connected');
      isConnectingRef.current = false;
      socketRef.current.send(JSON.stringify({
        type: 'join_room',
        username: username
      }));
    };

    socketRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'join_success':
          setActivePlayerId(data.player_id);
          setIsHost(data.is_host);
          if (data.total_rounds != null) setTotalRounds(data.total_rounds);
          setGameState('LOBBY');
          break;

        case 'lobby_update':
          setPlayers(data.players);
          if (data.total_rounds != null) setTotalRounds(data.total_rounds);
          break;
          
        case 'new_round':
          setQuestion(data.question, data.duration, data.round);
          if (data.total_rounds != null) setTotalRounds(data.total_rounds);
          break;
          
        case 'sabotage_triggered':
          if (String(data.target_id) === String(activePlayerIdRef.current) && data.effect === 'SMOKE_BOMB') {
            triggerSmokeScreen(data.duration);
          }
          break;

        case 'player_submitted_guess':
          addGuessedPlayerId(data.player_id);
          break;

        case 'timeline_phase':
          setTimelineResults(data.guesses, data.correct_answer, data.players);
          break;

        case 'game_finished':
          setGameFinished(data.leaderboard);
          break;
          
        case 'exact_correct_success':
          setExactCorrectValue(data.correct_value);
          break;

        case 'avatar_selection_failed':
          alert(data.message);
          break;
          
        default:
          break;
      }
    };

    socketRef.current.onerror = (err) => {
      console.error('[WS] Error', err);
      isConnectingRef.current = false;
    };

    socketRef.current.onclose = (e) => {
      console.log('[WS] Closed', e.code, e.reason);
      isConnectingRef.current = false;
    };

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        isConnectingRef.current = false;
      }
    };
  }, [roomCode, username]); // eslint-disable-line react-hooks/exhaustive-deps

  // Command Transmitters
  const selectAvatar = (avatarId) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'select_avatar',
        player_id: activePlayerIdRef.current,
        avatar_id: avatarId
      }));
    }
  };

  const toggleReady = (isReady) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'player_ready',
        player_id: activePlayerIdRef.current,
        is_ready: isReady
      }));
    }
  };

  const useSabotage = (targetPlayerId) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'use_sabotage',
        attacker_id: activePlayerIdRef.current,
        target_id: targetPlayerId
      }));
    }
  };

  const submitGuess = (guessVal) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'submit_guess',
        player_id: activePlayerIdRef.current,
        guess: guessVal
      }));
    }
  };

  const startGame = () => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'start_game' }));
    } else {
      console.warn('[WS] Cannot start game: socket state is', socketRef.current?.readyState);
      alert('Sunucu bağlantısı henüz tamamlanmadı veya kopmuş olabilir. Lütfen sayfayı yenileyip tekrar deneyin.');
    }
  };

  const nextRound = () => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'next_round' }));
    }
  };

  const useExactCorrectJoker = () => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'use_exact_correct_joker',
        player_id: activePlayerIdRef.current
      }));
    }
  };

  const updateTotalRounds = (rounds) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'update_total_rounds',
        total_rounds: rounds
      }));
    }
  };

  return {
    selectAvatar,
    toggleReady,
    useSabotage,
    submitGuess,
    startGame,
    nextRound,
    useExactCorrectJoker,
    updateTotalRounds
  };
};
