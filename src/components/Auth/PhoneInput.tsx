import React, { useState, useRef, useEffect } from 'react';
import { CountryCode } from '../../types';
import { countryCodes } from '../../data/countryCodes';
import { useTheme } from '../../contexts/ThemeContext';

interface PhoneInputProps {
  onSubmit: (phoneNumber: string) => void;
  isLoading: boolean;
}

export const PhoneInput: React.FC<PhoneInputProps> = ({ onSubmit, isLoading }) => {
  const { isDark } = useTheme();
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(
    countryCodes.find(c => c.code === 'RU') || countryCodes[0]
  );
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Закрытие dropdown при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Фильтрация стран по поиску
  const filteredCountries = countryCodes.filter(
    country =>
      country.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      country.dialCode.includes(searchQuery)
  );

  // Обработка отправки формы
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber.length >= 6) {
      const fullNumber = selectedCountry.dialCode + phoneNumber.replace(/\D/g, '');
      onSubmit(fullNumber);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="relative" ref={dropdownRef}>
        <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          Код страны
        </label>
        
        {/* Кнопка выбора страны */}
        <button
          type="button"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border transition-all ${
            isDark
              ? 'bg-gray-700 border-gray-600 text-white hover:border-indigo-500'
              : 'bg-white border-gray-300 text-gray-900 hover:border-indigo-500'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">{selectedCountry.flag}</span>
            <span className="font-medium">{selectedCountry.dialCode}</span>
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {selectedCountry.name}
            </span>
          </div>
          <svg
            className={`w-5 h-5 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Выпадающий список стран */}
        {isDropdownOpen && (
          <div
            className={`absolute z-50 w-full mt-2 rounded-lg shadow-xl border max-h-60 overflow-hidden ${
              isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
          >
            {/* Поиск */}
            <div className={`p-2 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <input
                type="text"
                placeholder="Поиск страны..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full px-3 py-2 rounded-md text-sm ${
                  isDark
                    ? 'bg-gray-700 text-white placeholder-gray-400'
                    : 'bg-gray-100 text-gray-900 placeholder-gray-500'
                }`}
              />
            </div>
            
            {/* Список стран */}
            <div className="overflow-y-auto max-h-48">
              {filteredCountries.map((country) => (
                <button
                  key={country.code}
                  type="button"
                  onClick={() => {
                    setSelectedCountry(country);
                    setIsDropdownOpen(false);
                    setSearchQuery('');
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2 transition-colors ${
                    isDark
                      ? 'hover:bg-gray-700 text-white'
                      : 'hover:bg-gray-100 text-gray-900'
                  } ${selectedCountry.code === country.code ? (isDark ? 'bg-gray-700' : 'bg-indigo-50') : ''}`}
                >
                  <span className="text-xl">{country.flag}</span>
                  <span className="font-medium w-14">{country.dialCode}</span>
                  <span className={`text-sm truncate ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {country.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Поле номера телефона */}
      <div>
        <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          Номер телефона
        </label>
        <input
          type="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
          placeholder="999 123 45 67"
          className={`w-full px-4 py-3 rounded-lg border text-lg tracking-wider transition-all ${
            isDark
              ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-indigo-500'
              : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-indigo-500'
          }`}
          maxLength={15}
        />
      </div>

      {/* Кнопка отправки */}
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
            Отправка...
          </span>
        ) : (
          'Получить код'
        )}
      </button>
    </form>
  );
};
