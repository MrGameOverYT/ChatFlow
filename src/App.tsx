import React, { useState, useEffect } from 'react';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthScreen from './components/Auth/AuthScreen';
import { ChatList } from './components/Chat/ChatList';
import { ChatWindow } from './components/Chat/ChatWindow';
import { AddFriend } from './components/Friends/AddFriend';
import { FriendRequests } from './components/Friends/FriendRequests';
import { CallScreen } from './components/Call/CallScreen';
import { User, Chat, Message, FriendRequest, Call } from './types';
// Импортируем функции загрузки из Supabase Storage
import { uploadImage, uploadVoiceMessage } from './supabase';

// Главный компонент мессенджера
const Messenger: React.FC = () => {
  const { isDark, toggleTheme } = useTheme();
  const { currentUser, logout } = useAuth();
  
  // Состояния
  const [friends, setFriends] = useState<User[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<{ [chatId: string]: Message[] }>({});
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<User | null>(null);
  const [activeCall, setActiveCall] = useState<Call | null>(null);
  
  // UI состояния
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showFriendRequests, setShowFriendRequests] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 768);
  const [isUploading, setIsUploading] = useState(false);

  // Отслеживание размера окна
  useEffect(() => {
    const handleResize = () => setIsMobileView(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Демо данные для тестирования
  useEffect(() => {
    // Добавляем демо-друга через 2 секунды
    const timer = setTimeout(() => {
      const demoFriend: User = {
        uid: 'demo_friend_1',
        phoneNumber: '+79001234567',
        displayName: 'Демо Друг',
        photoURL: null,
        isOnline: true,
        lastSeen: Date.now(),
        createdAt: Date.now() - 86400000,
      };

      // Демо-заявка в друзья
      const demoRequest: FriendRequest = {
        id: 'req_1',
        fromUserId: 'demo_user_2',
        toUserId: currentUser?.uid || '',
        fromUserName: 'Иван Петров',
        fromUserPhone: '+79009876543',
        fromUserPhoto: null,
        status: 'pending',
        createdAt: Date.now() - 3600000,
      };

      setFriends([demoFriend]);
      setFriendRequests([demoRequest]);

      // Создаем демо-чат
      const demoChat: Chat = {
        id: 'chat_1',
        participants: [currentUser?.uid || '', demoFriend.uid],
        createdAt: Date.now() - 3600000,
        updatedAt: Date.now(),
      };

      setChats([demoChat]);

      // Демо-сообщения
      setMessages({
        chat_1: [
          {
            id: 'msg_1',
            chatId: 'chat_1',
            senderId: demoFriend.uid,
            type: 'text',
            content: 'Привет! Как дела? 👋',
            status: 'read',
            createdAt: Date.now() - 3600000,
          },
          {
            id: 'msg_2',
            chatId: 'chat_1',
            senderId: currentUser?.uid || '',
            type: 'text',
            content: 'Привет! Всё отлично, спасибо! 😊',
            status: 'read',
            createdAt: Date.now() - 3500000,
          },
          {
            id: 'msg_3',
            chatId: 'chat_1',
            senderId: demoFriend.uid,
            type: 'text',
            content: 'Классно! Что нового?',
            status: 'read',
            createdAt: Date.now() - 3400000,
          },
        ],
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [currentUser?.uid]);

  // Выбор чата
  const handleSelectChat = (chatId: string, friend: User) => {
    setSelectedChatId(chatId);
    setSelectedFriend(friend);
  };

  // Отправка текстового сообщения
  const handleSendText = (text: string) => {
    if (!selectedChatId || !currentUser) return;

    const newMessage: Message = {
      id: 'msg_' + Date.now(),
      chatId: selectedChatId,
      senderId: currentUser.uid,
      type: 'text',
      content: text,
      status: 'sent',
      createdAt: Date.now(),
    };

    setMessages(prev => ({
      ...prev,
      [selectedChatId]: [...(prev[selectedChatId] || []), newMessage],
    }));

    // Обновляем последнее сообщение в чате
    setChats(prev =>
      prev.map(chat =>
        chat.id === selectedChatId
          ? { ...chat, lastMessage: newMessage, updatedAt: Date.now() }
          : chat
      )
    );

    // Симуляция доставки и прочтения
    setTimeout(() => {
      setMessages(prev => ({
        ...prev,
        [selectedChatId]: prev[selectedChatId].map(msg =>
          msg.id === newMessage.id ? { ...msg, status: 'delivered' } : msg
        ),
      }));
    }, 1000);

    setTimeout(() => {
      setMessages(prev => ({
        ...prev,
        [selectedChatId]: prev[selectedChatId].map(msg =>
          msg.id === newMessage.id ? { ...msg, status: 'read' } : msg
        ),
      }));
    }, 2000);
  };

  // Отправка изображения — теперь через Supabase Storage
  const handleSendImage = async (imageData: string) => {
    if (!selectedChatId || !currentUser) return;

    setIsUploading(true);

    try {
      // Загружаем изображение в Supabase Storage
      const imageUrl = await uploadImage(currentUser.uid, imageData);

      const newMessage: Message = {
        id: 'msg_' + Date.now(),
        chatId: selectedChatId,
        senderId: currentUser.uid,
        type: 'image',
        content: '',
        mediaUrl: imageUrl, // URL из Supabase
        status: 'sent',
        createdAt: Date.now(),
      };

      setMessages(prev => ({
        ...prev,
        [selectedChatId]: [...(prev[selectedChatId] || []), newMessage],
      }));

      setChats(prev =>
        prev.map(chat =>
          chat.id === selectedChatId
            ? { ...chat, lastMessage: newMessage, updatedAt: Date.now() }
            : chat
        )
      );

      // Симуляция доставки
      setTimeout(() => {
        setMessages(prev => ({
          ...prev,
          [selectedChatId]: prev[selectedChatId].map(msg =>
            msg.id === newMessage.id ? { ...msg, status: 'delivered' } : msg
          ),
        }));
      }, 1000);
    } catch (error) {
      console.error('Ошибка загрузки изображения:', error);
      alert('Не удалось загрузить изображение. Попробуйте снова.');
    } finally {
      setIsUploading(false);
    }
  };

  // Отправка голосового сообщения — теперь через Supabase Storage
  const handleSendVoice = async (audioBlob: Blob, duration: number) => {
    if (!selectedChatId || !currentUser) return;

    setIsUploading(true);

    try {
      // Загружаем голосовое в Supabase Storage
      const audioUrl = await uploadVoiceMessage(currentUser.uid, audioBlob);

      const newMessage: Message = {
        id: 'msg_' + Date.now(),
        chatId: selectedChatId,
        senderId: currentUser.uid,
        type: 'voice',
        content: '',
        mediaUrl: audioUrl, // URL из Supabase
        duration,
        status: 'sent',
        createdAt: Date.now(),
      };

      setMessages(prev => ({
        ...prev,
        [selectedChatId]: [...(prev[selectedChatId] || []), newMessage],
      }));

      setChats(prev =>
        prev.map(chat =>
          chat.id === selectedChatId
            ? { ...chat, lastMessage: newMessage, updatedAt: Date.now() }
            : chat
        )
      );

      // Симуляция доставки
      setTimeout(() => {
        setMessages(prev => ({
          ...prev,
          [selectedChatId]: prev[selectedChatId].map(msg =>
            msg.id === newMessage.id ? { ...msg, status: 'delivered' } : msg
          ),
        }));
      }, 1000);
    } catch (error) {
      console.error('Ошибка загрузки голосового сообщения:', error);
      alert('Не удалось загрузить голосовое сообщение. Попробуйте снова.');
    } finally {
      setIsUploading(false);
    }
  };

  // Отправка заявки в друзья
  const handleSendFriendRequest = async (phoneNumber: string): Promise<{ success: boolean; message: string }> => {
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Проверяем, не является ли это собственным номером
    if (phoneNumber === currentUser?.phoneNumber) {
      return { success: false, message: 'Нельзя добавить себя в друзья' };
    }

    // Проверяем, есть ли уже такой друг
    const existingFriend = friends.find(f => f.phoneNumber === phoneNumber);
    if (existingFriend) {
      return { success: false, message: 'Этот пользователь уже в вашем списке друзей' };
    }

    // Симуляция поиска пользователя (50% шанс найти)
    const userExists = Math.random() > 0.5;

    if (!userExists) {
      return { success: false, message: 'Пользователь не найден. Пригласите его в ChatFlow!' };
    }

    return { success: true, message: 'Заявка отправлена!' };
  };

  // Принятие заявки в друзья
  const handleAcceptRequest = (requestId: string) => {
    const request = friendRequests.find(r => r.id === requestId);
    if (!request) return;

    // Добавляем друга
    const newFriend: User = {
      uid: request.fromUserId,
      phoneNumber: request.fromUserPhone,
      displayName: request.fromUserName,
      photoURL: request.fromUserPhoto,
      isOnline: Math.random() > 0.5,
      lastSeen: Date.now(),
      createdAt: Date.now(),
    };

    setFriends(prev => [...prev, newFriend]);

    // Создаем чат
    const newChat: Chat = {
      id: 'chat_' + Date.now(),
      participants: [currentUser?.uid || '', newFriend.uid],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setChats(prev => [...prev, newChat]);

    // Обновляем заявку
    setFriendRequests(prev =>
      prev.map(r => (r.id === requestId ? { ...r, status: 'accepted' as const } : r))
    );
  };

  // Отклонение заявки
  const handleRejectRequest = (requestId: string) => {
    setFriendRequests(prev =>
      prev.map(r => (r.id === requestId ? { ...r, status: 'rejected' as const } : r))
    );
  };

  // Начать звонок
  const handleStartCall = () => {
    if (!selectedFriend || !currentUser) return;

    const newCall: Call = {
      id: 'call_' + Date.now(),
      callerId: currentUser.uid,
      receiverId: selectedFriend.uid,
      callerName: currentUser.displayName,
      callerPhoto: currentUser.photoURL,
      type: 'voice',
      status: 'calling',
      startedAt: Date.now(),
    };

    setActiveCall(newCall);

    // Симуляция ответа через 3 секунды
    setTimeout(() => {
      setActiveCall(prev => prev ? { ...prev, status: 'connected' } : null);
    }, 3000);
  };

  // Завершить звонок
  const handleEndCall = () => {
    setActiveCall(prev =>
      prev ? { ...prev, status: 'ended', endedAt: Date.now() } : null
    );
    setTimeout(() => setActiveCall(null), 1000);
  };

  // Количество непрочитанных заявок
  const pendingRequestsCount = friendRequests.filter(r => r.status === 'pending').length;

  return (
    <div className={`h-screen flex ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Индикатор загрузки файлов */}
      {isUploading && (
        <div className="fixed top-4 right-4 z-50 bg-indigo-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span>Загрузка файла...</span>
        </div>
      )}

      {/* Активный звонок */}
      {activeCall && selectedFriend && (
        <CallScreen
          call={activeCall}
          friend={selectedFriend}
          isIncoming={activeCall.receiverId === currentUser?.uid}
          onAccept={() => setActiveCall(prev => prev ? { ...prev, status: 'connected' } : null)}
          onReject={() => {
            setActiveCall(prev => prev ? { ...prev, status: 'rejected' } : null);
            setTimeout(() => setActiveCall(null), 1000);
          }}
          onEnd={handleEndCall}
        />
      )}

      {/* Боковая панель */}
      <div
        className={`${
          isMobileView && selectedChatId ? 'hidden' : 'flex'
        } flex-col w-full md:w-80 lg:w-96 border-r ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}
      >
        {/* Шапка */}
        <div className={`flex items-center justify-between px-4 py-3 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center gap-3">
            <img
              src="https://e.radikal.host/2026/03/05/anon-bob-2_a_SDELAI_KARTINKU_KVAD22540db56c15e183.png"
              alt="ChatFlow Logo"
              className="w-8 h-8 rounded-lg"
            />
            <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              ChatFlow
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {/* Переключатель темы */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-full ${isDark ? 'hover:bg-gray-700 text-yellow-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              {isDark ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                </svg>
              )}
            </button>

            {/* Заявки в друзья */}
            <button
              onClick={() => setShowFriendRequests(true)}
              className={`relative p-2 rounded-full ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {pendingRequestsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {pendingRequestsCount}
                </span>
              )}
            </button>

            {/* Добавить друга */}
            <button
              onClick={() => setShowAddFriend(true)}
              className={`p-2 rounded-full ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </button>

            {/* Профиль */}
            <button
              onClick={() => setShowProfile(!showProfile)}
              className="relative"
            >
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-medium">
                  {currentUser?.displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Dropdown профиля */}
        {showProfile && (
          <div className={`absolute top-14 right-4 w-56 rounded-lg shadow-xl border z-50 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className={`px-4 py-3 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {currentUser?.displayName}
              </p>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {currentUser?.phoneNumber}
              </p>
            </div>
            <button
              onClick={() => {
                logout();
                setShowProfile(false);
              }}
              className={`w-full px-4 py-2 text-left text-red-500 hover:bg-red-500/10 transition-colors`}
            >
              Выйти
            </button>
          </div>
        )}

        {/* Поиск */}
        <div className="px-4 py-2">
          <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
            <svg className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Поиск..."
              className={`flex-1 bg-transparent text-sm ${isDark ? 'text-white placeholder-gray-400' : 'text-gray-900 placeholder-gray-500'}`}
            />
          </div>
        </div>

        {/* Список чатов */}
        <ChatList
          chats={chats}
          friends={friends}
          selectedChatId={selectedChatId}
          onSelectChat={handleSelectChat}
          currentUserId={currentUser?.uid || ''}
        />
      </div>

      {/* Область чата */}
      <div className={`flex-1 ${isMobileView && !selectedChatId ? 'hidden' : 'flex'} flex-col`}>
        {selectedChatId && selectedFriend ? (
          <ChatWindow
            friend={selectedFriend}
            messages={messages[selectedChatId] || []}
            currentUserId={currentUser?.uid || ''}
            onSendText={handleSendText}
            onSendImage={handleSendImage}
            onSendVoice={handleSendVoice}
            onCall={handleStartCall}
            onBack={() => {
              setSelectedChatId(null);
              setSelectedFriend(null);
            }}
          />
        ) : (
          <div className={`flex-1 flex flex-col items-center justify-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <img
              src="https://e.radikal.host/2026/03/05/anon-bob-2_a_SDELAI_KARTINKU_KVAD22540db56c15e183.png"
              alt="ChatFlow Logo"
              className="w-24 h-24 rounded-2xl mb-6 opacity-50"
            />
            <h2 className={`text-xl font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Добро пожаловать в ChatFlow
            </h2>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Выберите чат, чтобы начать общение
            </p>
          </div>
        )}
      </div>

      {/* Модальные окна */}
      {showAddFriend && (
        <AddFriend
          onSendRequest={handleSendFriendRequest}
          onClose={() => setShowAddFriend(false)}
        />
      )}

      {showFriendRequests && (
        <FriendRequests
          requests={friendRequests}
          onAccept={handleAcceptRequest}
          onReject={handleRejectRequest}
          onClose={() => setShowFriendRequests(false)}
        />
      )}
    </div>
  );
};

// Корневой компонент приложения
const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
};

// Компонент с логикой авторизации
const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="flex flex-col items-center">
          <img
            src="https://e.radikal.host/2026/03/05/anon-bob-2_a_SDELAI_KARTINKU_KVAD22540db56c15e183.png"
            alt="ChatFlow Logo"
            className="w-16 h-16 rounded-xl mb-4 animate-pulse"
          />
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
        </div>
      </div>
    );
  }

  return isAuthenticated ? <Messenger /> : <AuthScreen />;
};

export default App;
