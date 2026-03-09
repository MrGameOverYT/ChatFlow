import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { auth, db } from '../../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp, query, collection, where, getDocs } from 'firebase/firestore';
import { uploadAvatar } from '../../supabase';
import { User } from '../../types';

// Иконки
const TelegramIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.161c-.18 1.897-.962 6.502-1.359 8.627-.168.9-.5 1.201-.82 1.23-.697.064-1.226-.461-1.901-.903-1.056-.692-1.653-1.123-2.678-1.799-1.185-.781-.417-1.21.258-1.911.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.139-5.062 3.345-.479.329-.913.489-1.302.481-.428-.009-1.252-.242-1.865-.442-.752-.244-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.831-2.529 6.998-3.015 3.333-1.386 4.025-1.627 4.477-1.635.099-.002.321.023.465.141.12.099.153.232.168.326.015.094.034.31.019.478z"/>
  </svg>
);

const EmailIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
    <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
  </svg>
);

const AuthScreen: React.FC = () => {
  const { login } = useAuth();
  
  // Состояния
  const [authMethod, setAuthMethod] = useState<'select' | 'telegram' | 'email'>('select');
  const [emailMode, setEmailMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Состояние для настройки профиля
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [firebaseUserId, setFirebaseUserId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // ===== TELEGRAM LOGIN =====
  
  // Telegram Login Widget callback
  useEffect(() => {
    // Создаём глобальную функцию для callback от Telegram
    (window as any).onTelegramAuth = async (telegramUser: any) => {
      console.log('Telegram auth:', telegramUser);
      setIsLoading(true);
      setError('');
      
      try {
        // Проверяем есть ли пользователь в Firestore
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('telegramId', '==', telegramUser.id));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          // Пользователь существует — входим
          const userDoc = querySnapshot.docs[0];
          const userData = userDoc.data() as User;
          login({
            ...userData,
            uid: userDoc.id
          });
        } else {
          // Новый пользователь — создаём профиль
          const userId = `tg_${telegramUser.id}`;
          const newUser: User = {
            uid: userId,
            phoneNumber: '', // Telegram не даёт номер телефона
            displayName: `${telegramUser.first_name}${telegramUser.last_name ? ' ' + telegramUser.last_name : ''}`,
            photoURL: telegramUser.photo_url || null,
            isOnline: true,
            lastSeen: Date.now(),
            createdAt: Date.now(),
            telegramId: telegramUser.id,
            telegramUsername: telegramUser.username || null
          };
          
          // Сохраняем в Firestore
          await setDoc(doc(db, 'users', userId), {
            ...newUser,
            lastSeen: serverTimestamp(),
            createdAt: serverTimestamp()
          });
          
          login(newUser);
        }
      } catch (err: any) {
        console.error('Telegram auth error:', err);
        setError('Ошибка авторизации через Telegram');
      } finally {
        setIsLoading(false);
      }
    };
    
    return () => {
      delete (window as any).onTelegramAuth;
    };
  }, [login]);

  // Загрузка Telegram Widget
  const loadTelegramWidget = () => {
    setAuthMethod('telegram');
    
    // Небольшая задержка для рендера контейнера
    setTimeout(() => {
      const container = document.getElementById('telegram-login-container');
      if (container) {
        container.innerHTML = '';
        
        // Создаём скрипт Telegram Login Widget
        const script = document.createElement('script');
        script.src = 'https://telegram.org/js/telegram-widget.js?22';
        script.setAttribute('data-telegram-login', 'chatflow_auth_bot');
        script.setAttribute('data-size', 'large');
        script.setAttribute('data-radius', '12');
        script.setAttribute('data-onauth', 'onTelegramAuth(user)');
        script.setAttribute('data-request-access', 'write');
        script.async = true;
        
        container.appendChild(script);
      }
    }, 100);
  };

  // ===== EMAIL AUTH =====
  
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);
    
    try {
      if (emailMode === 'reset') {
        // Сброс пароля
        await sendPasswordResetEmail(auth, email);
        setSuccess('Письмо для сброса пароля отправлено на ' + email);
        setIsLoading(false);
        return;
      }
      
      if (emailMode === 'register') {
        // Проверка паролей
        if (password !== confirmPassword) {
          setError('Пароли не совпадают');
          setIsLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('Пароль должен быть минимум 6 символов');
          setIsLoading(false);
          return;
        }
        
        // Регистрация
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        setFirebaseUserId(userCredential.user.uid);
        setShowProfileSetup(true);
      } else {
        // Вход
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        
        // Проверяем профиль в Firestore
        const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
        
        if (userDoc.exists()) {
          // Профиль есть — входим
          const userData = userDoc.data() as User;
          login({
            ...userData,
            uid: userDoc.id
          });
        } else {
          // Профиля нет — показываем настройку
          setFirebaseUserId(userCredential.user.uid);
          setShowProfileSetup(true);
        }
      }
    } catch (err: any) {
      console.error('Email auth error:', err);
      
      // Обработка ошибок Firebase
      switch (err.code) {
        case 'auth/email-already-in-use':
          setError('Email уже зарегистрирован');
          break;
        case 'auth/invalid-email':
          setError('Неверный формат email');
          break;
        case 'auth/user-not-found':
          setError('Пользователь не найден');
          break;
        case 'auth/wrong-password':
          setError('Неверный пароль');
          break;
        case 'auth/invalid-credential':
          setError('Неверный email или пароль');
          break;
        case 'auth/too-many-requests':
          setError('Слишком много попыток. Подождите немного');
          break;
        default:
          setError('Ошибка: ' + err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ===== PROFILE SETUP =====
  
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!displayName.trim()) {
      setError('Введите имя');
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    try {
      let avatarUrl: string | null = null;
      
      // Загружаем аватар в Supabase (передаём base64 строку)
      if (avatarPreview) {
        avatarUrl = await uploadAvatar(firebaseUserId, avatarPreview);
      }
      
      // Создаём профиль пользователя
      const newUser: User = {
        uid: firebaseUserId,
        phoneNumber: '',
        email: email,
        displayName: displayName.trim(),
        photoURL: avatarUrl,
        isOnline: true,
        lastSeen: Date.now(),
        createdAt: Date.now()
      };
      
      // Сохраняем в Firestore
      await setDoc(doc(db, 'users', firebaseUserId), {
        ...newUser,
        lastSeen: serverTimestamp(),
        createdAt: serverTimestamp()
      });
      
      login(newUser);
    } catch (err: any) {
      console.error('Profile setup error:', err);
      setError('Ошибка сохранения профиля');
    } finally {
      setIsLoading(false);
    }
  };

  // ===== RENDER =====
  
  // Экран настройки профиля
  if (showProfileSetup) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">👤</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
              Настройка профиля
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
              Расскажите о себе
            </p>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-6">
            {/* Аватар */}
            <div className="flex flex-col items-center">
              <div 
                className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center overflow-hidden cursor-pointer border-4 border-blue-500 hover:border-purple-500 transition-colors"
                onClick={() => document.getElementById('avatar-input')?.click()}
              >
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl">📷</span>
                )}
              </div>
              <input
                id="avatar-input"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Нажмите чтобы загрузить фото
              </p>
            </div>

            {/* Имя */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Ваше имя
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Как вас зовут?"
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-lg text-red-700 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !displayName.trim()}
              className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Сохранение...
                </>
              ) : (
                'Начать общение'
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Экран выбора метода авторизации
  if (authMethod === 'select') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-md">
          {/* Логотип */}
          <div className="text-center mb-8">
            <img 
              src="https://e.radikal.host/2026/03/05/anon-bob-2_a_SDELAI_KARTINKU_KVAD22540db56c15e183.png" 
              alt="ChatFlow" 
              className="w-20 h-20 mx-auto mb-4 rounded-2xl shadow-lg"
            />
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
              ChatFlow
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
              Выберите способ входа
            </p>
          </div>

          {/* Кнопки авторизации */}
          <div className="space-y-4">
            {/* Telegram */}
            <button
              onClick={loadTelegramWidget}
              className="w-full py-4 bg-[#0088cc] hover:bg-[#0077b5] text-white rounded-xl font-semibold flex items-center justify-center gap-3 transition-colors"
            >
              <TelegramIcon />
              Войти через Telegram
            </button>

            {/* Email */}
            <button
              onClick={() => setAuthMethod('email')}
              className="w-full py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:opacity-90 text-white rounded-xl font-semibold flex items-center justify-center gap-3 transition-opacity"
            >
              <EmailIcon />
              Войти через Email
            </button>
          </div>

          {/* Преимущества */}
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl mb-1">🔒</div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Безопасно</p>
              </div>
              <div>
                <div className="text-2xl mb-1">⚡</div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Быстро</p>
              </div>
              <div>
                <div className="text-2xl mb-1">💬</div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Удобно</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Экран Telegram Login
  if (authMethod === 'telegram') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-md">
          {/* Заголовок */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-[#0088cc] rounded-full flex items-center justify-center mx-auto mb-4 text-white">
              <TelegramIcon />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
              Вход через Telegram
            </h2>
          </div>

          {/* Контейнер для виджета */}
          <div id="telegram-login-container" className="flex justify-center mb-6">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>

          {isLoading && (
            <div className="text-center text-gray-500 dark:text-gray-400">
              Авторизация...
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-lg text-red-700 dark:text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          {/* Кнопка назад */}
          <button
            onClick={() => setAuthMethod('select')}
            className="w-full mt-4 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            ← Назад
          </button>
        </div>
      </div>
    );
  }

  // Экран Email авторизации
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-md">
        {/* Заголовок */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-white">
            <EmailIcon />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
            {emailMode === 'login' && 'Вход в ChatFlow'}
            {emailMode === 'register' && 'Регистрация'}
            {emailMode === 'reset' && 'Сброс пароля'}
          </h2>
        </div>

        {/* Табы Login/Register */}
        {emailMode !== 'reset' && (
          <div className="flex mb-6 bg-gray-100 dark:bg-gray-700 rounded-xl p-1">
            <button
              onClick={() => { setEmailMode('login'); setError(''); setSuccess(''); }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                emailMode === 'login' 
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow' 
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              Вход
            </button>
            <button
              onClick={() => { setEmailMode('register'); setError(''); setSuccess(''); }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                emailMode === 'register' 
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow' 
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              Регистрация
            </button>
          </div>
        )}

        {/* Форма */}
        <form onSubmit={handleEmailSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Пароль (не для сброса) */}
          {emailMode !== 'reset' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Пароль
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          )}

          {/* Подтверждение пароля (только регистрация) */}
          {emailMode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Подтвердите пароль
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          )}

          {/* Сообщения */}
          {error && (
            <div className="p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-lg text-red-700 dark:text-red-400 text-sm">
              {error}
            </div>
          )}
          
          {success && (
            <div className="p-3 bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700 rounded-lg text-green-700 dark:text-green-400 text-sm">
              {success}
            </div>
          )}

          {/* Кнопка отправки */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Загрузка...
              </>
            ) : (
              <>
                {emailMode === 'login' && 'Войти'}
                {emailMode === 'register' && 'Зарегистрироваться'}
                {emailMode === 'reset' && 'Отправить письмо'}
              </>
            )}
          </button>
        </form>

        {/* Ссылки */}
        <div className="mt-4 text-center space-y-2">
          {emailMode === 'login' && (
            <button
              onClick={() => { setEmailMode('reset'); setError(''); setSuccess(''); }}
              className="text-sm text-blue-500 hover:underline"
            >
              Забыли пароль?
            </button>
          )}
          
          {emailMode === 'reset' && (
            <button
              onClick={() => { setEmailMode('login'); setError(''); setSuccess(''); }}
              className="text-sm text-blue-500 hover:underline"
            >
              Вернуться к входу
            </button>
          )}
        </div>

        {/* Кнопка назад */}
        <button
          onClick={() => { setAuthMethod('select'); setError(''); setSuccess(''); }}
          className="w-full mt-4 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          ← Назад
        </button>
      </div>
    </div>
  );
};

export default AuthScreen;
