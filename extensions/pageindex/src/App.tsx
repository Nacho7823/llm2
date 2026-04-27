import { useState, useEffect, useCallback } from 'react';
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

export default function App() {
  const [docs, setDocs] = useState<IndexedDoc[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<IndexedDoc | null>(null);
  const [treeData, setTreeData] = useState<TreeNode | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'index' | 'query'>('index');

  const callApi = useCallback(async (method: string, args: any) => {
    const response = await fetch(`/api/extensions/${EXTENSION_ID}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, args })
    });
    return response.json();
  }, []);

  const listMCPTools = useCallback(async () => {
    const res = await callApi('mcp.listTools', {});
    return res.result?.tools || [];
  }, [callApi]);

  const callMCPTool = useCallback(async (toolName: string, args: any) => {
    const res = await callApi('mcp.callTool', { toolName, arguments: args });
    return res.result;
  }, [callApi]);

  const loadDocs = useCallback(async () => {
    try {
      const res = await callApi('filesystem.list', { path: '.' });
      if (res.result) {
        const files = (res.result as string[]).filter(f => 
          f.endsWith('.json') && f.includes('pageindex')
        );
        const loadedDocs: IndexedDoc[] = [];
        for (const file of files) {
          try {
            const contentRes = await callApi('filesystem.read', { path: file });
            if (contentRes.result) {
              const data = JSON.parse(contentRes.result);
              if (data.tree) {
                loadedDocs.push({
                  name: file.replace('.json', ''),
                  path: file,
                  indexPath: file,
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
  }, [callApi, selectedDoc]);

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

  const indexDocument = useCallback(async (file: File) => {
    setIsLoading(true);
    try {
      const tools = await listMCPTools();
      console.log('Available tools:', tools);
      
      // Try to find index_pdf or similar tool
      const indexTool = tools.find((t: any) => 
        t.name?.includes('index') || t.name?.includes('pdf')
      );
      
      if (indexTool) {
        const result = await callMCPTool(indexTool.name, { pdf_path: file.name });
        console.log('Index result:', result);
      } else {
        // If no MCP tool available, save file info for manual indexing
        alert('No indexing tool found in MCP. Please ensure PageIndex MCP is running.');
      }
    } catch (e: any) {
      console.error('Error indexing:', e);
      alert('Error: ' + (e.message || 'Failed to index document'));
    } finally {
      setIsLoading(false);
    }
  }, [listMCPTools, callMCPTool]);

  const saveIndex = useCallback(async (name: string, tree: TreeNode) => {
    const fileName = `pageindex-${name}.json`;
    const content = JSON.stringify({
      tree,
      createdAt: new Date().toISOString()
    }, null, 2);
    
    try {
      await callApi('filesystem.write', { path: fileName, content });
      await loadDocs();
    } catch (e) {
      console.error('Error saving index:', e);
    }
  }, [callApi, loadDocs]);

  const deleteIndex = useCallback(async (doc: IndexedDoc) => {
    if (!confirm(`Delete index "${doc.name}"?`)) return;
    try {
      await callApi('bash.exec', { command: `del "${doc.path}"` });
      await loadDocs();
    } catch (e) {
      console.error('Error deleting index:', e);
    }
  }, [callApi, loadDocs]);

  const queryIndex = useCallback(async (question: string) => {
    if (!selectedDoc) return null;
    
    try {
      const tools = await listMCPTools();
      const queryTool = tools.find((t: any) => 
        t.name?.includes('query') || t.name?.includes('search')
      );
      
      if (queryTool) {
        return await callMCPTool(queryTool.name, { 
          question,
          index_path: selectedDoc.path 
        });
      }
      
      // Fallback: try general chat
      const chatTool = tools.find((t: any) => 
        t.name?.includes('chat') || t.name?.includes('ask')
      );
      
      if (chatTool) {
        return await callMCPTool(chatTool.name, { 
          question,
          document: selectedDoc.name 
        });
      }
      
      return { error: 'No query tool available in MCP' };
    } catch (e: any) {
      return { error: e.message || 'Query failed' };
    }
  }, [selectedDoc, listMCPTools, callMCPTool]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  useEffect(() => {
    if (selectedDoc) {
      loadTree(selectedDoc);
    }
  }, [selectedDoc, loadTree]);

  if (!selectedDoc && docs.length > 0) {
    setSelectedDoc(docs[0]);
  }

  return (
    <div className="app">
      <Header onIndex={indexDocument} isLoading={isLoading} />
      
      <div className="main">
        <Sidebar 
          docs={docs} 
          selectedDoc={selectedDoc}
          onSelect={setSelectedDoc}
          onDelete={deleteIndex}
          onRefresh={loadDocs}
        />
        
        <div className="content">
          <div className="tabs">
            <button 
              className={`tab ${activeTab === 'index' ? 'active' : ''}`}
              onClick={() => setActiveTab('index')}
            >
              Tree Index
            </button>
            <button 
              className={`tab ${activeTab === 'query' ? 'active' : ''}`}
              onClick={() => setActiveTab('query')}
            >
              Query
            </button>
          </div>
          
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
      </div>

      <style>{`
        .app {
          display: flex;
          flex-direction: column;
          width: 100vw;
          height: 100vh;
          background: #f8fafc;
        }
        .main {
          display: flex;
          flex: 1;
          overflow: hidden;
        }
        .content {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .tabs {
          display: flex;
          gap: 4px;
          padding: 12px 16px;
          border-bottom: 1px solid #e2e8f0;
          background: #fff;
        }
        .tab {
          padding: 8px 16px;
          border: none;
          background: transparent;
          color: #64748b;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          border-radius: 8px;
          transition: all 0.2s;
        }
        .tab:hover {
          background: #f1f5f9;
        }
        .tab.active {
          background: #3b82f6;
          color: #fff;
        }
      `}</style>
    </div>
  );
}