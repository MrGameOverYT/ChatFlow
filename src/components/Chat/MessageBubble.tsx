import React, { useState, useRef } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { Message } from '../../types';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isOwn }) => {
  const { isDark } = useTheme();
  const [isPlaying, setIsPlaying] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Форматирование времени
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('ru', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Форматирование длительности аудио
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Воспроизведение/пауза аудио
  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  // Иконка статуса
  const renderStatusIcon = () => {
    if (!isOwn) return null;

    switch (message.status) {
      case 'sending':
        return (
          <svg className="w-3.5 h-3.5 text-gray-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" strokeWidth="2" />
          </svg>
        );
      case 'sent':
        return (
          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        );
      case 'delivered':
        return (
          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'read':
        return (
          <svg className="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  // Рендер содержимого в зависимости от типа
  const renderContent = () => {
    switch (message.type) {
      case 'image':
        return (
          <>
            <img
              src={message.mediaUrl || message.content}
              alt="Изображение"
              className="max-w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => setShowFullImage(true)}
              style={{ maxHeight: '300px' }}
            />
            {message.content && message.content !== message.mediaUrl && (
              <p className="mt-2 text-sm">{message.content}</p>
            )}
          </>
        );

      case 'voice':
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <button
              onClick={toggleAudio}
              className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                isOwn ? 'bg-white/20' : isDark ? 'bg-gray-600' : 'bg-gray-200'
              }`}
            >
              {isPlaying ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
              )}
            </button>
            
            {/* Волна */}
            <div className="flex-1">
              <div className="voice-wave">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="voice-wave-bar"
                    style={{
                      height: `${Math.random() * 20 + 5}px`,
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    }}
                  />
                ))}
              </div>
            </div>

            <span className="text-xs opacity-70">
              {formatDuration(message.duration || 0)}
            </span>

            {message.mediaUrl && (
              <audio
                ref={audioRef}
                src={message.mediaUrl}
                onEnded={() => setIsPlaying(false)}
              />
            )}
          </div>
        );

      default:
        return <p className="whitespace-pre-wrap break-words">{message.content}</p>;
    }
  };

  return (
    <>
      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} animate-slide-up`}>
        <div
          className={`message-bubble px-4 py-2 rounded-2xl ${
            isOwn
              ? 'bg-indigo-600 text-white rounded-br-md'
              : isDark
              ? 'bg-gray-700 text-white rounded-bl-md'
              : 'bg-gray-200 text-gray-900 rounded-bl-md'
          }`}
        >
          {renderContent()}
          
          <div className={`flex items-center justify-end gap-1 mt-1 ${
            isOwn ? 'text-white/70' : isDark ? 'text-gray-400' : 'text-gray-500'
          }`}>
            <span className="text-xs">{formatTime(message.createdAt)}</span>
            {renderStatusIcon()}
          </div>
        </div>
      </div>

      {/* Полноразмерный просмотр изображения */}
      {showFullImage && message.type === 'image' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90"
          onClick={() => setShowFullImage(false)}
        >
          <button
            className="absolute top-4 right-4 p-2 text-white hover:bg-white/10 rounded-full"
            onClick={() => setShowFullImage(false)}
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <img
            src={message.mediaUrl || message.content}
            alt="Полноразмерное изображение"
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};
