// Test WebSocket connection in browser console
// Run this in the browser console when on the frontend to test WebSocket connectivity

const testWebSocket = () => {
  const ws = new WebSocket('ws://localhost:8000/ws/interactions/INT000001/');
  
  ws.onopen = () => {
    console.log('✅ WebSocket connected successfully');
    
    // Send a ping message
    ws.send(JSON.stringify({
      type: 'ping',
      timestamp: Date.now()
    }));
  };
  
  ws.onmessage = (event) => {
    console.log('📨 Received message:', JSON.parse(event.data));
  };
  
  ws.onclose = (event) => {
    console.log('❌ WebSocket closed:', event.code, event.reason);
  };
  
  ws.onerror = (error) => {
    console.error('🚨 WebSocket error:', error);
  };
  
  // Close connection after 30 seconds
  setTimeout(() => {
    console.log('🔌 Closing test connection...');
    ws.close();
  }, 30000);
  
  return ws;
};

// Run the test
console.log('🧪 Starting WebSocket test...');
const testConnection = testWebSocket();
