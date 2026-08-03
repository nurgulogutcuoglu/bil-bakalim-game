import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '../store/useGameStore';
import { getWebSocketUrl } from '../config';

export const useWebSocket = () => {
  const socketRef = useRef(null);
  const isConnectingRef = useRef(false);
  const heartbeatTimerRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  
  const roomCode = useGameStore((state) => state.roomCode);
  const username = useGameStore((state) => state.username);
  const customServerUrl = useGameStore((state) => state.customServerUrl);
  const setConnectionStatus = useGameStore((state) => state.setConnectionStatus);
  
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

  // Keep activePlayerId and isHost in refs so socket handlers don't cause re-renders
  const activePlayerIdRef = useRef(null);
  const activePlayerId = useGameStore((state) => state.activePlayerId);
  const isHost = useGameStore((state) => state.isHost);
  const isHostRef = useRef(isHost);

  useEffect(() => {
    activePlayerIdRef.current = activePlayerId;
  }, [activePlayerId]);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  const stopHeartbeat = () => {
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
  };

  const startHeartbeat = () => {
    stopHeartbeat();
    // Send ping every 25 seconds to keep Render proxy alive
    heartbeatTimerRef.current = setInterval(() => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);
  };

  const connect = useCallback(() => {
    if (!roomCode || !username) return;

    if (
      isConnectingRef.current ||
      (socketRef.current &&
        (socketRef.current.readyState === WebSocket.OPEN ||
         socketRef.current.readyState === WebSocket.CONNECTING))
    ) {
      return;
    }

    isConnectingRef.current = true;
    setConnectionStatus('CONNECTING', 'Sunucuya bağlanılıyor (Render uykudan uyanıyor olabilir)...');

    const wsUrl = getWebSocketUrl(roomCode, customServerUrl);
    console.log('[WS] Connecting to', wsUrl);

    try {
      socketRef.current = new WebSocket(wsUrl);
    } catch (err) {
      console.error('[WS] Connection creation error', err);
      isConnectingRef.current = false;
      setConnectionStatus('ERROR', 'Sunucu adresine bağlanılamadı.');
      scheduleReconnect();
      return;
    }

    socketRef.current.onopen = () => {
      console.log('[WS] Connected');
      isConnectingRef.current = false;
      reconnectAttemptsRef.current = 0;
      setConnectionStatus('CONNECTED');
      startHeartbeat();

      socketRef.current.send(JSON.stringify({
        type: 'join_room',
        username: username,
        is_create: isHostRef.current
      }));
    };

    socketRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'pong') return;
        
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

          case 'returned_to_lobby':
            setPlayers(data.players);
            setGameState('LOBBY');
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
      } catch (err) {
        console.error('[WS] Error processing message', err);
      }
    };

    socketRef.current.onerror = (err) => {
      console.error('[WS] Error', err);
      isConnectingRef.current = false;
      setConnectionStatus('ERROR', 'Sunucu bağlantı hatası.');
    };

    socketRef.current.onclose = (e) => {
      console.log('[WS] Closed', e.code, e.reason);
      isConnectingRef.current = false;
      stopHeartbeat();
      setConnectionStatus('DISCONNECTED', 'Bağlantı kesildi.');
      scheduleReconnect();
    };
  }, [roomCode, username, customServerUrl]);

  const scheduleReconnect = useCallback(() => {
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    if (!roomCode || !username) return;

    if (reconnectAttemptsRef.current < 10) {
      reconnectAttemptsRef.current += 1;
      const delay = Math.min(3000 * reconnectAttemptsRef.current, 15000);
      console.log(`[WS] Scheduling reconnect attempt #${reconnectAttemptsRef.current} in ${delay}ms`);
      setConnectionStatus('CONNECTING', `Yeniden bağlanılıyor (${reconnectAttemptsRef.current}/10)...`);
      reconnectTimerRef.current = setTimeout(() => {
        connect();
      }, delay);
    } else {
      setConnectionStatus('ERROR', 'Sunucuya ulaşılamadı. Lütfen sunucu adresinizi kontrol edin.');
    }
  }, [roomCode, username, connect, setConnectionStatus]);

  useEffect(() => {
    connect();

    return () => {
      stopHeartbeat();
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (socketRef.current) {
        socketRef.current.close();
        isConnectingRef.current = false;
      }
    };
  }, [connect]);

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
      console.warn('[WS] Cannot start game over socket: state is', socketRef.current?.readyState);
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

  const reconnect = () => {
    reconnectAttemptsRef.current = 0;
    if (socketRef.current) socketRef.current.close();
    connect();
  };

  const returnToLobby = () => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'return_to_lobby' }));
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
    updateTotalRounds,
    returnToLobby,
    reconnect
  };
};
