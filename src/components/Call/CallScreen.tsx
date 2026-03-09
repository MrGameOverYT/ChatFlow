import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { User, Call } from '../../types';

interface CallScreenProps {
  call: Call;
  friend: User;
  isIncoming: boolean;
  onAccept: () => void;
  onReject: () => void;
  onEnd: () => void;
}

export const CallScreen: React.FC<CallScreenProps> = ({
  call,
  friend,
  isIncoming,
  onAccept,
  onReject,
  onEnd,
}) => {
  useTheme(); // для консистентности темы
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);

  // Таймер звонка
  useEffect(() => {
    let interval: number | undefined;
    
    if (call.status === 'connected') {
      interval = window.setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [call.status]);

  // Форматирование длительности
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Статус звонка
  const getStatusText = () => {
    switch (call.status) {
      case 'calling':
        return 'Вызов...';
      case 'ringing':
        return 'Звонок...';
      case 'connected':
        return formatDuration(callDuration);
      case 'ended':
        return 'Завершён';
      case 'missed':
        return 'Пропущен';
      case 'rejected':
        return 'Отклонён';
      default:
        return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-gradient-to-b from-indigo-900 to-gray-900 p-8">
      {/* Верхняя часть */}
      <div className="flex-1 flex flex-col items-center justify-center">
        {/* Аватар */}
        <div className="relative mb-6">
          {friend.photoURL ? (
            <img
              src={friend.photoURL}
              alt={friend.displayName}
              className={`w-32 h-32 rounded-full object-cover border-4 ${
                call.status === 'connected' ? 'border-green-500' : 'border-indigo-400'
              }`}
            />
          ) : (
            <div className={`w-32 h-32 rounded-full bg-indigo-600 flex items-center justify-center text-white text-4xl font-bold border-4 ${
              call.status === 'connected' ? 'border-green-500' : 'border-indigo-400'
            }`}>
              {friend.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          
          {/* Анимация звонка */}
          {(call.status === 'calling' || call.status === 'ringing') && (
            <>
              <div className="absolute inset-0 rounded-full border-4 border-indigo-400 animate-ping opacity-20" />
              <div className="absolute inset-0 rounded-full border-4 border-indigo-400 animate-pulse opacity-40" />
            </>
          )}
        </div>

        {/* Имя */}
        <h2 className="text-white text-2xl font-semibold mb-2">
          {friend.displayName}
        </h2>

        {/* Статус */}
        <p className="text-indigo-300 text-lg">
          {getStatusText()}
        </p>

        {/* Тип звонка */}
        {isIncoming && call.status === 'ringing' && (
          <p className="text-indigo-400 text-sm mt-2">
            Входящий звонок
          </p>
        )}
      </div>

      {/* Кнопки управления */}
      <div className="pb-8">
        {/* Входящий звонок - принять/отклонить */}
        {isIncoming && call.status === 'ringing' && (
          <div className="flex items-center gap-12">
            <button
              onClick={onReject}
              className="w-16 h-16 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110"
            >
              <svg className="w-8 h-8 text-white transform rotate-135" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>
            <button
              onClick={onAccept}
              className="w-16 h-16 bg-green-600 hover:bg-green-700 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110"
            >
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>
          </div>
        )}

        {/* Активный звонок */}
        {(call.status === 'calling' || call.status === 'connected') && (
          <div className="flex items-center gap-6">
            {/* Mute */}
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                isMuted ? 'bg-white text-gray-900' : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              {isMuted ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              )}
            </button>

            {/* Завершить */}
            <button
              onClick={onEnd}
              className="w-16 h-16 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110"
            >
              <svg className="w-8 h-8 text-white transform rotate-135" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>

            {/* Speaker */}
            <button
              onClick={() => setIsSpeaker(!isSpeaker)}
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                isSpeaker ? 'bg-white text-gray-900' : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
