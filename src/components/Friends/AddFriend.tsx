import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { countryCodes } from '../../data/countryCodes';
import { CountryCode } from '../../types';

interface AddFriendProps {
  onSendRequest: (phoneNumber: string) => Promise<{ success: boolean; message: string }>;
  onClose: () => void;
}

export const AddFriend: React.FC<AddFriendProps> = ({ onSendRequest, onClose }) => {
  const { isDark } = useTheme();
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(
    countryCodes.find(c => c.code === 'RU') || countryCodes[0]
  );
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber.length < 6) return;

    setIsLoading(true);
    setResult(null);

    const fullNumber = selectedCountry.dialCode + phoneNumber.replace(/\D/g, '');
    const res = await onSendRequest(fullNumber);
    
    setResult(res);
    setIsLoading(false);

    if (res.success) {
      setPhoneNumber('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className={`w-full max-w-md mx-4 rounded-2xl shadow-xl animate-slide-up ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
        {/* Заголовок */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Добавить друга
          </h2>
          <button
            onClick={onClose}
            className={`p-2 rounded-full ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
          >
            <svg className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Контент */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Введите номер телефона пользователя, которого хотите добавить в друзья
          </p>

          {/* Выбор страны */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowCountryPicker(!showCountryPicker)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border ${
                isDark
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-gray-50 border-gray-300 text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xl">{selectedCountry.flag}</span>
                <span>{selectedCountry.dialCode}</span>
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {selectedCountry.name}
                </span>
              </div>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showCountryPicker && (
              <div className={`absolute z-10 w-full mt-2 rounded-lg shadow-xl border max-h-48 overflow-y-auto ${
                isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'
              }`}>
                {countryCodes.map((country) => (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => {
                      setSelectedCountry(country);
                      setShowCountryPicker(false);
                    }}
                    className={`w-full flex items-center gap-2 px-4 py-2 ${
                      isDark ? 'hover:bg-gray-600 text-white' : 'hover:bg-gray-100 text-gray-900'
                    }`}
                  >
                    <span>{country.flag}</span>
                    <span className="w-12">{country.dialCode}</span>
                    <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {country.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Номер телефона */}
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
            placeholder="Номер телефона"
            className={`w-full px-4 py-3 rounded-lg border ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-500'
            }`}
            maxLength={15}
          />

          {/* Результат */}
          {result && (
            <div className={`p-3 rounded-lg ${
              result.success
                ? 'bg-green-500/10 border border-green-500/20 text-green-500'
                : 'bg-red-500/10 border border-red-500/20 text-red-500'
            }`}>
              <p className="text-sm">{result.message}</p>
            </div>
          )}

          {/* Кнопка */}
          <button
            type="submit"
            disabled={phoneNumber.length < 6 || isLoading}
            className={`w-full py-3 px-4 rounded-lg font-medium transition-all ${
              phoneNumber.length >= 6 && !isLoading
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
                Поиск...
              </span>
            ) : (
              'Отправить заявку'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
