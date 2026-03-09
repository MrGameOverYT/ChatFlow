import React, { useState, useRef } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

interface ProfileSetupProps {
  onComplete: (name: string, avatar: string | null) => void;
  isLoading: boolean;
}

export const ProfileSetup: React.FC<ProfileSetupProps> = ({ onComplete, isLoading }) => {
  const { isDark } = useTheme();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Обработка выбора файла
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Проверка размера (макс 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Файл слишком большой. Максимум 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Обработка отправки формы
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length >= 2) {
      onComplete(name.trim(), avatar);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center">
        <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Настройка профиля
        </h2>
        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Укажите ваше имя и загрузите фото
        </p>
      </div>

      {/* Выбор аватара */}
      <div className="flex flex-col items-center">
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`relative w-28 h-28 rounded-full cursor-pointer overflow-hidden transition-all hover:opacity-80 ${
            isDark ? 'bg-gray-700' : 'bg-gray-200'
          }`}
        >
          {avatar ? (
            <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className={`w-12 h-12 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          )}
          
          {/* Оверлей с иконкой камеры */}
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-40 opacity-0 hover:opacity-100 transition-opacity">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        
        <p className={`mt-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Нажмите для загрузки фото
        </p>

        {/* Кнопка удаления аватара */}
        {avatar && (
          <button
            type="button"
            onClick={() => setAvatar(null)}
            className="mt-2 text-sm text-red-500 hover:text-red-400"
          >
            Удалить фото
          </button>
        )}
      </div>

      {/* Поле имени */}
      <div>
        <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          Ваше имя
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Введите имя"
          className={`w-full px-4 py-3 rounded-lg border transition-all ${
            isDark
              ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-indigo-500'
              : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-indigo-500'
          }`}
          maxLength={50}
        />
        <p className={`mt-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          Минимум 2 символа
        </p>
      </div>

      {/* Кнопка завершения */}
      <button
        type="submit"
        disabled={name.trim().length < 2 || isLoading}
        className={`w-full py-3 px-4 rounded-lg font-medium transition-all ${
          name.trim().length >= 2 && !isLoading
            ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
            : 'bg-gray-400 text-gray-200 cursor-not-allowed'
        }`}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Сохранение...
          </span>
        ) : (
          'Начать общение'
        )}
      </button>
    </form>
  );
};
