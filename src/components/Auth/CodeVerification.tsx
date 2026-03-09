import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

interface CodeVerificationProps {
  phoneNumber: string;
  onVerify: (code: string) => void;
  onBack: () => void;
  onResend?: () => void;
  isLoading: boolean;
}

export const CodeVerification: React.FC<CodeVerificationProps> = ({
  phoneNumber,
  onVerify,
  onBack,
  onResend,
  isLoading,
}) => {
  const { isDark } = useTheme();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Фокус на первый input при монтировании
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Таймер для повторной отправки
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendTimer]);

  // Обработка ввода цифры
  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);

    // Переход к следующему input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Автоматическая отправка при заполнении
    if (newCode.every(digit => digit) && newCode.join('').length === 6) {
      onVerify(newCode.join(''));
    }
  };

  // Обработка backspace
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Вставка кода из буфера
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData) {
      const newCode = pastedData.split('').concat(Array(6).fill('')).slice(0, 6);
      setCode(newCode);
      if (newCode.every(digit => digit)) {
        onVerify(newCode.join(''));
      }
    }
  };

  // Повторная отправка SMS
  const handleResend = () => {
    if (canResend && onResend) {
      setCode(['', '', '', '', '', '']);
      setResendTimer(60);
      setCanResend(false);
      onResend();
      inputRefs.current[0]?.focus();
    }
  };

  return (
    <div className="space-y-6">
      {/* Кнопка назад */}
      <button
        onClick={onBack}
        disabled={isLoading}
        className={`flex items-center gap-2 text-sm ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Назад
      </button>

      {/* Информация */}
      <div className="text-center">
        <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Введите код
        </h2>
        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Мы отправили SMS с кодом на номер
        </p>
        <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          {phoneNumber}
        </p>
      </div>

      {/* Поля ввода кода */}
      <div className="flex justify-center gap-2">
        {code.map((digit, index) => (
          <input
            key={index}
            ref={(el) => { inputRefs.current[index] = el; }}
            type="text"
            inputMode="numeric"
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            disabled={isLoading}
            className={`w-12 h-14 text-center text-2xl font-bold rounded-lg border transition-all ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white focus:border-indigo-500'
                : 'bg-white border-gray-300 text-gray-900 focus:border-indigo-500'
            } ${isLoading ? 'opacity-50' : ''}`}
            maxLength={1}
          />
        ))}
      </div>

      {/* Индикатор загрузки */}
      {isLoading && (
        <div className="flex justify-center">
          <svg className="animate-spin h-8 w-8 text-indigo-500" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}

      {/* Повторная отправка */}
      <div className="text-center">
        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Не получили код?{' '}
          {canResend ? (
            <button 
              onClick={handleResend}
              disabled={isLoading}
              className="text-indigo-500 hover:text-indigo-400 font-medium disabled:opacity-50"
            >
              Отправить повторно
            </button>
          ) : (
            <span className={`${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Повторная отправка через {resendTimer} сек.
            </span>
          )}
        </p>
      </div>

      {/* Подсказка */}
      <div className={`p-4 rounded-lg ${isDark ? 'bg-indigo-900/20 border border-indigo-700' : 'bg-indigo-50 border border-indigo-200'}`}>
        <p className={`text-sm ${isDark ? 'text-indigo-400' : 'text-indigo-700'}`}>
          <strong>💡 Подсказка:</strong> Код придёт в течение 1-2 минут. Проверьте папку "Спам" если не нашли SMS.
        </p>
      </div>
    </div>
  );
};
