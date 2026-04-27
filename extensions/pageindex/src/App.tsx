import { useState, useEffect, useCallback, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { DocViewer } from './components/DocViewer';
import { ChatPanel } from './components/ChatPanel';
import { Header } from './components/Header';

const EXTENSION_ID = 'pageindex';

export interface IndexedDoc {
  name: string;
  path: string;
  indexPath?: string;
  createdAt?: string;
}

export interface TreeNode {
  title: string;
  node_id: string;
  start_index: number;
  end_index: number;
  summary?: string;
  nodes?: TreeNode[];
}

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: any;
}

export default function App() {
  const [docs, setDocs] = useState<IndexedDoc[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<IndexedDoc | null>(null);
  const [treeData, setTreeData] = useState<TreeNode | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'index' | 'query'>('index');
  const [availableTools, setAvailableTools] = useState<MCPTool[]>([]);
  const [mcpStatus, setMcpStatus] = useState<'online' | 'offline' | 'loading'>('loading');

  const callApi = useCallback(async (method: string, args: any) => {
    try {
      const response = await fetch(`/api/extensions/${EXTENSION_ID}/call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method, args })
      });
      if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
      return await response.json();
    } catch (e) {
      console.error(`Error calling ${method}:`, e);
      throw e;
    }
  }, []);

  const refreshTools = useCallback(async () => {
    setMcpStatus('loading');
    try {
      const res = await callApi('mcp.listTools', {});
      const tools = res.result?.tools || [];
      setAvailableTools(tools);
      setMcpStatus(tools.length > 0 ? 'online' : 'offline');
      return tools;
    } catch (e) {
      setMcpStatus('offline');
      return [];
    }
  }, [callApi]);

  const callMCPTool = useCallback(async (toolName: string, args: any) => {
    const res = await callApi('mcp.callTool', { toolName, arguments: args });
    return res.result;
  }, [callApi]);

  const getOpenDir = useCallback(async () => {
    const configRes = await callApi('config.get', { key: 'openDirectory' });
    return configRes?.result || '.';
  }, [callApi]);

  const loadDocs = useCallback(async () => {
    try {
      const openDir = await getOpenDir();
      const res = await callApi('filesystem.list', { path: openDir });
      if (res.result) {
        const files = (res.result as string[]).filter(f => 
          f.endsWith('.json') && f.includes('pageindex')
        );
        const loadedDocs: IndexedDoc[] = [];
        for (const file of files) {
          try {
            const filePath = `${openDir}/${file}`;
            const contentRes = await callApi('filesystem.read', { path: filePath });
            if (contentRes.result) {
              const data = JSON.parse(contentRes.result);
              if (data.tree) {
                loadedDocs.push({
                  name: file.replace('pageindex_', '').replace('.json', ''),
                  path: filePath,
                  indexPath: filePath,
                  createdAt: data.createdAt || new Date().toISOString()
                });
              }
            }
          } catch (e) {
            console.warn(`Skipping invalid index: ${file}`);
          }
        }
        setDocs(loadedDocs);
        if (loadedDocs.length > 0 && !selectedDoc) {
          setSelectedDoc(loadedDocs[0]);
        }
      }
    } catch (e) {
      console.error("Error loading docs:", e);
    }
  }, [callApi, selectedDoc, getOpenDir]);

  const loadTree = useCallback(async (doc: IndexedDoc) => {
    try {
      const res = await callApi('filesystem.read', { path: doc.path });
      if (res.result) {
        const data = JSON.parse(res.result);
        setTreeData(data.tree || data);
      }
    } catch (e) {
      console.error("Error loading tree:", e);
    }
  }, [callApi]);

  const findTool = useCallback((keywords: string[], requiredParams: string[]) => {
    return availableTools.find(tool => {
      const nameMatch = keywords.some(k => tool.name.toLowerCase().includes(k));
      const schema = tool.inputSchema?.properties || {};
      const schemaKeys = Object.keys(schema);
      const paramMatch = requiredParams.every(p => 
        schemaKeys.some(k => k.toLowerCase().includes(p.toLowerCase()))
      );
      return nameMatch || paramMatch;
    });
  }, [availableTools]);

  const indexDocument = useCallback(async (file: File) => {
    setIsLoading(true);
    try {
      const openDir = await getOpenDir();
      const tools = await refreshTools();
      const indexTool = findTool(['index', 'pdf', 'process'], ['path']);
      
      if (indexTool) {
        const reader = new FileReader();
        const fileContentPromise = new Promise<string>((resolve, reject) => {
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            resolve(base64);
          };
          reader.onerror = reject;
        });
        reader.readAsDataURL(file);
        const base64Content = await fileContentPromise;

        const targetPath = `${openDir}/${file.name}`;
        await callApi('filesystem.write', { 
          path: targetPath, 
          content: base64Content,
          encoding: 'base64'
        });

        const pathRes = await callApi('filesystem.getAbsolutePath', { path: targetPath });
        const absolutePath = pathRes?.result?.path || targetPath;
        
        const schema = indexTool.inputSchema?.properties || {};
        const pathKey = Object.keys(schema).find(k => k.toLowerCase().includes('path')) || 'pdf_path';
        
        const result = await callMCPTool(indexTool.name, { [pathKey]: absolutePath });
        
        let toolResult = result;
        if (result?.content?.[0]?.text) {
          try {
            toolResult = JSON.parse(result.content[0].text);
          } catch (e) {
            toolResult = { text: result.content[0].text };
          }
        }

        if (result?.isError || result?.error || toolResult?.error || (toolResult?.text && toolResult.text.startsWith('Error'))) {
          const errMsg = result?.error || toolResult?.error || toolResult?.text || 'Indexing failed';
          throw new Error(typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg));
        }

        const indexData = {
          tree: toolResult,
          createdAt: new Date().toISOString(),
          sourcePath: absolutePath
        };
        
        const indexPath = `${openDir}/pageindex_${file.name}.json`;
        await callApi('filesystem.write', { 
          path: indexPath, 
          content: JSON.stringify(indexData, null, 2) 
        });
        
        alert('Indexing successful!');
        await loadDocs();
      } else {
        alert('No compatible indexing tool found. Please ensure your MCP server is online.');
      }
    } catch (e: any) {
      console.error('Error indexing:', e);
      alert('Error: ' + (e.message || 'Failed to index document'));
    } finally {
      setIsLoading(false);
    }
  }, [refreshTools, findTool, callApi, callMCPTool, loadDocs, getOpenDir]);

  const deleteIndex = useCallback(async (doc: IndexedDoc) => {
    if (!confirm(`Delete index "${doc.name}"?`)) return;
    try {
      await callApi('filesystem.delete', { path: doc.path });
      await loadDocs();
    } catch (e) {
      console.error('Error deleting index:', e);
    }
  }, [callApi, loadDocs]);

  const queryIndex = useCallback(async (question: string) => {
    if (!selectedDoc) return null;
    
    try {
      await refreshTools();
      const queryTool = findTool(['query', 'search', 'ask'], ['question', 'query']);
      
      if (queryTool) {
        const schema = queryTool.inputSchema?.properties || {};
        const queryKey = Object.keys(schema).find(k => k.toLowerCase().includes('query') || k.toLowerCase().includes('question')) || 'question';
        const indexKey = Object.keys(schema).find(k => k.toLowerCase().includes('index') || k.toLowerCase().includes('path')) || 'index_path';

        return await callMCPTool(queryTool.name, { 
          [queryKey]: question,
          [indexKey]: selectedDoc.path 
        });
      }
      
      return { error: 'No compatible query tool found' };
    } catch (e: any) {
      return { error: e.message || 'Query failed' };
    }
  }, [selectedDoc, refreshTools, findTool, callMCPTool]);

  useEffect(() => {
    refreshTools();
    loadDocs();
  }, []);

  useEffect(() => {
    if (selectedDoc) {
      loadTree(selectedDoc);
    }
  }, [selectedDoc, loadTree]);

  return (
    <div className="app-container">
      <Header onIndex={indexDocument} isLoading={isLoading} mcpStatus={mcpStatus} />
      
      <main className="app-main">
        <Sidebar 
          docs={docs} 
          selectedDoc={selectedDoc}
          onSelect={setSelectedDoc}
          onDelete={deleteIndex}
          onRefresh={loadDocs}
        />
        
        <section className="app-content">
          <header className="content-header">
            <div className="tab-group">
              <button 
                className={`tab-btn ${activeTab === 'index' ? 'active' : ''}`}
                onClick={() => setActiveTab('index')}
              >
                Structure View
              </button>
              <button 
                className={`tab-btn ${activeTab === 'query' ? 'active' : ''}`}
                onClick={() => setActiveTab('query')}
              >
                Smart Query
              </button>
            </div>
            {mcpStatus === 'offline' && (
              <div className="status-badge offline">MCP Offline</div>
            )}
          </header>
          
          <div className="view-container">
            {activeTab === 'index' ? (
              <DocViewer tree={treeData} isLoading={isLoading} />
            ) : (
              <ChatPanel 
                doc={selectedDoc}
                onQuery={queryIndex}
                isLoading={isLoading}
              />
            )}
          </div>
        </section>
      </main>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');

        :root {
          --primary: #3b82f6;
          --primary-hover: #2563eb;
          --bg: #0f172a;
          --surface: rgba(30, 41, 59, 0.7);
          --border: rgba(255, 255, 255, 0.08);
          --text: #f8fafc;
          --text-muted: #94a3b8;
          --accent: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
          --glass: rgba(255, 255, 255, 0.03);
        }

        .app-container {
          display: flex;
          flex-direction: column;
          width: 100vw;
          height: 100vh;
          background: var(--bg);
          background-image: 
            radial-gradient(at 0% 0%, rgba(59, 130, 246, 0.15) 0px, transparent 50%),
            radial-gradient(at 100% 100%, rgba(37, 99, 235, 0.1) 0px, transparent 50%);
          font-family: 'Outfit', sans-serif;
          color: var(--text);
        }

        .app-main {
          display: flex;
          flex: 1;
          overflow: hidden;
          padding: 12px;
          gap: 12px;
        }

        .app-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: var(--surface);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid var(--border);
          border-radius: 24px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        }

        .content-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          border-bottom: 1px solid var(--border);
          background: var(--glass);
        }

        .tab-group {
          display: flex;
          gap: 6px;
          background: rgba(0, 0, 0, 0.2);
          padding: 4px;
          border-radius: 14px;
          border: 1px solid var(--border);
        }

        .tab-btn {
          padding: 10px 20px;
          border: none;
          background: transparent;
          color: var(--text-muted);
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          border-radius: 10px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .tab-btn:hover {
          color: var(--text);
          background: rgba(255, 255, 255, 0.05);
        }

        .tab-btn.active {
          background: var(--accent);
          color: #fff;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
        }

        .status-badge {
          font-size: 10px;
          font-weight: 700;
          padding: 6px 12px;
          border-radius: 20px;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.2);
        }

        .view-container {
          flex: 1;
          overflow: hidden;
          position: relative;
        }

        ::-webkit-scrollbar {
          width: 6px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}