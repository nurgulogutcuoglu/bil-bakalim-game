// Configuration file for connecting the frontend to your backend server.

export const DEFAULT_DEV_WS = "ws://localhost:8000";
export const DEFAULT_PROD_WS = import.meta.env.VITE_WS_BASE_URL || "wss://bil-bakalim-ws-nurgul.onrender.com";

// Helper function to resolve the target WebSocket URL
export function getWebSocketUrl(roomCode, customUrl = null) {
  const isProdHost = window.location.hostname.endsWith('onrender.com');

  if (customUrl && customUrl.trim()) {
    let cleanUrl = customUrl.trim().replace(/\/+$/, '');
    const isCustomLocal = cleanUrl.includes('localhost') || cleanUrl.includes('127.0.0.1');

    // Ignore saved localhost custom URLs when running on live production site
    if (!isProdHost || !isCustomLocal) {
      if (!cleanUrl.startsWith('ws://') && !cleanUrl.startsWith('wss://')) {
        cleanUrl = cleanUrl.startsWith('https://') 
          ? cleanUrl.replace('https://', 'wss://') 
          : cleanUrl.replace('http://', 'ws://');
      }
      return `${cleanUrl}/ws/game/${roomCode}/`;
    }
  }

  const isLocal =
    import.meta.env.DEV ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    /^192\.168\.\d+\.\d+$/.test(window.location.hostname) ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+$/.test(window.location.hostname) ||
    /^10\.\d+\.\d+\.\d+$/.test(window.location.hostname) ||
    window.location.hostname.endsWith('.local');

  if (isLocal) {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProtocol}//${window.location.hostname}:8000/ws/game/${roomCode}/`;
  }

  const cleanBase = DEFAULT_PROD_WS.replace(/\/+$/, '');
  return `${cleanBase}/ws/game/${roomCode}/`;
}
