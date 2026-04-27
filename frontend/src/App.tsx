import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { ChatPage, ExtensionsPage, SettingsPage, ExtensionUIPage } from './pages';
import { SideBarHistory, ToastContainer } from './components';
import { useChat, useConfig } from './hooks';

function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { chats, activeChatId, createNewChat, setActiveChat, deleteChat } = useChat();
  useConfig(); // Load config from backend on startup

  const handleNewChat = async () => {
    await createNewChat();
    navigate('/');
  };

  const handleSelectChat = (id: string) => {
    setActiveChat(id);
    navigate('/');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg)]">
      <SideBarHistory
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={deleteChat}
        onOpenSettings={() => navigate('/settings')}
        onOpenExtensions={() => navigate('/extensions')}
      />
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {children}
      </main>
      <ToastContainer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout><ChatPage /></Layout>} />
        <Route path="/extensions" element={<Layout><ExtensionsPage /></Layout>} />
        <Route path="/extensions/:id" element={<Layout><ExtensionUIPage /></Layout>} />
        <Route path="/settings" element={<Layout><SettingsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;