import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { Chat, User, Message } from '../../types';

interface ChatListProps {
  chats: Chat[];
  friends: User[];
  selectedChatId: string | null;
  onSelectChat: (chatId: string, friend: User) => void;
  currentUserId: string;
}

export const ChatList: React.FC<ChatListProps> = ({
  chats,
  friends,
  selectedChatId,
  onSelectChat,
  currentUserId,
}) => {
  const { isDark } = useTheme();

  // Получить друга по chatId
  const getFriendForChat = (chat: Chat): User | undefined => {
    const friendId = chat.participants.find(id => id !== currentUserId);
    return friends.find(f => f.uid === friendId);
  };

  // Форматирование времени
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Вчера';
    } else if (days < 7) {
      return date.toLocaleDateString('ru', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('ru', { day: 'numeric', month: 'short' });
    }
  };

  // Получить превью сообщения
  const getMessagePreview = (message?: Message): string => {
    if (!message) return 'Нет сообщений';
    
    switch (message.type) {
      case 'image':
        return '📷 Фото';
      case 'voice':
        return '🎤 Голосовое сообщение';
      default:
        return message.content.length > 40 
          ? message.content.substring(0, 40) + '...' 
          : message.content;
    }
  };

  // Иконка статуса сообщения
  const getStatusIcon = (status: Message['status']) => {
    switch (status) {
      case 'sending':
        return (
          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" strokeWidth="2" strokeDasharray="31" />
          </svg>
        );
      case 'sent':
        return (
          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        );
      case 'delivered':
        return (
          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        );
      case 'read':
        return (
          <svg className="w-4 h-4 text-indigo-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        );
    }
  };

  if (chats.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
          <svg className={`w-10 h-10 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Нет чатов
        </h3>
        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Добавьте друзей, чтобы начать общение
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {chats.map((chat) => {
        const friend = getFriendForChat(chat);
        if (!friend) return null;

        const isSelected = selectedChatId === chat.id;
        const isMyLastMessage = chat.lastMessage?.senderId === currentUserId;

        return (
          <div
            key={chat.id}
            onClick={() => onSelectChat(chat.id, friend)}
            className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
              isSelected
                ? isDark ? 'bg-gray-700' : 'bg-indigo-50'
                : isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-50'
            }`}
          >
            {/* Аватар */}
            <div className="relative">
              {friend.photoURL ? (
                <img
                  src={friend.photoURL}
                  alt={friend.displayName}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-medium ${
                  isDark ? 'bg-indigo-600' : 'bg-indigo-500'
                } text-white`}>
                  {friend.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              {/* Индикатор онлайн */}
              {friend.isOnline && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900" />
              )}
            </div>

            {/* Информация о чате */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {friend.displayName}
                </h3>
                {chat.lastMessage && (
                  <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    {formatTime(chat.lastMessage.createdAt)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                {isMyLastMessage && chat.lastMessage && getStatusIcon(chat.lastMessage.status)}
                <p className={`text-sm truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {getMessagePreview(chat.lastMessage)}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
