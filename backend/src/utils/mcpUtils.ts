export async function parseMCPResponse(response: Response): Promise<any> {
  const text = await response.text();
  const contentType = response.headers.get('content-type') || '';

  // Detect SSE: either by header or by content prefix
  const isSSE = contentType.includes('text/event-stream') || 
                text.startsWith('event:') || 
                text.startsWith('data:');

  if (isSSE) {
    const lines = text.split('\n');
    let dataBuffer = '';
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('data:')) {
        // Support both "data: " and "data:"
        const content = trimmed.startsWith('data: ') ? trimmed.slice(6) : trimmed.slice(5);
        dataBuffer += content;
      } else if (trimmed === '' && dataBuffer) {
        // End of SSE event (double newline)
        try {
          const parsed = JSON.parse(dataBuffer);
          if (parsed) return parsed;
        } catch {
          // If this block isn't valid JSON yet, it might be part of a larger one or just invalid
          dataBuffer = '';
        }
      }
    }
    
    // Final attempt if buffer isn't empty
    if (dataBuffer) {
      try {
        return JSON.parse(dataBuffer);
      } catch {
        // Last resort
      }
    }
  }

  // Try parsing the whole thing as plain JSON
  try {
    return JSON.parse(text);
  } catch (err) {
    return null;
  }
}
