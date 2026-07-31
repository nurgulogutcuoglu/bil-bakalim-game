// Configuration file for connecting the frontend to your own API / Backend server.
// Replace the values below with your own production or development endpoints.

// 1. HTTP Endpoint (for REST API calls, lobby setups, etc.)
export const API_BASE_URL = "http://localhost:8000";

// 2. WebSocket Endpoint (for real-time game state, lobby chat, avatar selection, etc.)
// For local testing: ws://localhost:8000
// For secure production (HTTPS/WSS): wss://your-domain.com
export const WS_BASE_URL = "ws://localhost:8000";
