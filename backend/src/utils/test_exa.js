const h = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' };
fetch('https://mcp.exa.ai/mcp', { 
  method: 'POST', 
  headers: h, 
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } } }) 
}).then(r => r.text().then(t => { 
  const sessionId = r.headers.get('mcp-session-id') || (t.match(/"sessionId":"([^"]+)"/) || [])[1]; 
  console.log('Session:', sessionId); 
  
  fetch('https://mcp.exa.ai/mcp', { 
    method: 'POST', 
    headers: { ...h, 'Mcp-Session-Id': sessionId }, 
    body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) 
  }).then(r2 => r2.text().then(t2 => console.log('Tools:', t2))) 
}))
