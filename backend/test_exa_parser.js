const { parseMCPResponse } = require('./build/utils/mcpUtils.js');
const h = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' };
fetch('https://mcp.exa.ai/mcp', { 
  method: 'POST', 
  headers: h, 
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } } }) 
}).then(r => r.text().then(t => { 
  const sessionId = r.headers.get('mcp-session-id') || (t.match(/"sessionId":"([^"]+)"/) || [])[1]; 
  
  fetch('https://mcp.exa.ai/mcp', { 
    method: 'POST', 
    headers: { ...h, 'Mcp-Session-Id': sessionId }, 
    body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) 
  }).then(r2 => {
    // Mock the Response object methods used in parseMCPResponse
    const mockResponse = {
      text: () => r2.text(),
      headers: r2.headers
    };
    parseMCPResponse(mockResponse).then(p => {
      console.log('Parsed Tools:', p);
      if (p?.result?.tools) {
         console.log(`Found ${p.result.tools.length} tools`);
      }
    });
  }) 
}))
