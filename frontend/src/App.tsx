import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { ChatPage, ExtensionsPage, SettingsPage } from './pages';
import { SideBarHistory } from './components';
import { ToastContainer } from './components/Toast';
import { useChat } from './hooks';

function AppLayout() {
  const navigate = useNavigate();
  const { chats, activeChatId, createNewChat, setActiveChat, deleteChat } = useChat();

  const handleNewChat = async () => {
    await createNewChat();
  };

  const handleSelectChat = (id: string) => {
    setActiveChat(id);
    navigate('/');
  };

  const handleOpenSettings = () => {
    navigate('/settings');
  };

  const handleOpenExtensions = () => {
    navigate('/extensions');
  };

  return (
    <div className="flex h-screen">
      <SideBarHistory
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={deleteChat}
        onOpenSettings={handleOpenSettings}
        onOpenExtensions={handleOpenExtensions}
      />
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        <ChatPage />
      </main>
      <ToastContainer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />} />
        <Route path="/extensions" element={<ExtensionsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;