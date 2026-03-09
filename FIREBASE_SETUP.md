# Настройка Firebase, Telegram Login и Supabase для ChatFlow

## 📋 Архитектура приложения

ChatFlow использует **несколько сервисов**:

| Сервис | Для чего используется |
|--------|----------------------|
| **Firebase Auth** | Авторизация через Email + пароль |
| **Firebase Firestore** | База данных (пользователи, чаты, сообщения) |
| **Firebase Realtime DB** | Звонки WebRTC, статус онлайн |
| **Supabase Storage** | Хранение файлов (картинки, голосовые, аватары) |
| **Telegram Login** | Авторизация через Telegram |

---

## 🔐 Методы авторизации

ChatFlow поддерживает **два способа входа**:

### 1. 📧 Email + Пароль (Firebase)
- Регистрация с email и паролем
- Сброс пароля через email
- Бесплатно и без ограничений

### 2. 📱 Telegram Login (Telegram)
- Вход одним нажатием через Telegram
- Автоматически получаем имя и фото пользователя
- Полностью бесплатно

---

## 🔥 Часть 1: Настройка Firebase

### Шаг 1: Создание проекта Firebase

1. Перейдите на [Firebase Console](https://console.firebase.google.com)
2. Нажмите **"Добавить проект"**
3. Введите название проекта (например, "ChatFlow")
4. Google Analytics — можно отключить
5. Дождитесь создания проекта

### Шаг 2: Создание веб-приложения

1. На главной странице проекта нажмите на иконку `</>` (Web)
2. Введите название приложения (например, "ChatFlow Web")
3. **НЕ включайте** Firebase Hosting
4. Нажмите "Зарегистрировать приложение"
5. Скопируйте объект `firebaseConfig`:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "chatflow-xxxxx.firebaseapp.com",
  databaseURL: "https://chatflow-xxxxx-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "chatflow-xxxxx",
  storageBucket: "chatflow-xxxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdefghij"
};
```

6. Вставьте эти значения в файл `src/firebase.ts`

### Шаг 3: Включение Email Authentication

1. В левом меню: **Build** → **Authentication**
2. Нажмите **"Get started"**
3. Перейдите на вкладку **Sign-in method**
4. Найдите **Email/Password** и нажмите на него
5. Включите **первый переключатель** (Email/Password)
6. Нажмите **Save**

### Шаг 4: Настройка Cloud Firestore

1. В левом меню: **Build** → **Firestore Database**
2. Нажмите "Create database"
3. Выберите режим:
   - **Start in test mode** — для разработки
4. Выберите регион (рекомендуется: `europe-west1`)
5. Нажмите **Enable**

#### Правила безопасности Firestore:

Перейдите в **Firestore** → **Rules** и вставьте:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Функция проверки авторизации
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Функция проверки владельца
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    // Пользователи
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow write: if isOwner(userId);
    }
    
    // Чаты
    match /chats/{chatId} {
      allow read, write: if isAuthenticated() 
        && request.auth.uid in resource.data.participants;
    }
    
    // Сообщения
    match /messages/{messageId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated() 
        && request.auth.uid == request.resource.data.senderId;
      allow update, delete: if isAuthenticated() 
        && request.auth.uid == resource.data.senderId;
    }
    
    // Заявки в друзья
    match /friendRequests/{requestId} {
      allow read: if isAuthenticated()
        && (request.auth.uid == resource.data.fromUserId 
            || request.auth.uid == resource.data.toUserId);
      allow create: if isAuthenticated()
        && request.auth.uid == request.resource.data.fromUserId;
      allow update: if isAuthenticated()
        && request.auth.uid == resource.data.toUserId;
    }
    
    // Друзья
    match /friends/{friendshipId} {
      allow read, write: if isAuthenticated();
    }
  }
}
```

### Шаг 5: Настройка Realtime Database (для звонков)

1. В левом меню: **Build** → **Realtime Database**
2. Нажмите "Create Database"
3. Выберите регион (рекомендуется: `europe-west1`)
4. Выберите **Start in test mode**
5. Нажмите **Enable**

Скопируйте URL базы данных и добавьте в `databaseURL` в `src/firebase.ts`

#### Правила безопасности Realtime Database:

```json
{
  "rules": {
    "calls": {
      "$callId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    },
    "presence": {
      "$userId": {
        ".read": "auth != null",
        ".write": "auth != null && auth.uid === $userId"
      }
    }
  }
}
```

---

## 📱 Часть 2: Настройка Telegram Login

### Шаг 1: Создание бота

1. Откройте Telegram и найдите **@BotFather**
2. Отправьте команду `/newbot`
3. Введите имя бота (например, "ChatFlow Login")
4. Введите username бота (например, `chatflow_login_bot`)
5. Скопируйте **токен бота** (пригодится позже)

### Шаг 2: Настройка домена

1. Отправьте @BotFather команду `/setdomain`
2. Выберите вашего бота
3. Введите домен вашего сайта:
   - Для локальной разработки: `localhost` (может не работать)
   - Для продакшна: `your-domain.com`

### Шаг 3: Добавление виджета в код

В файле `src/components/Auth/AuthScreen.tsx` найдите функцию `loadTelegramWidget` и замените демо-контент на реальный виджет:

```javascript
// Замените BOT_USERNAME на username вашего бота
const script = document.createElement('script');
script.async = true;
script.src = 'https://telegram.org/js/telegram-widget.js?22';
script.setAttribute('data-telegram-login', 'YOUR_BOT_USERNAME');
script.setAttribute('data-size', 'large');
script.setAttribute('data-onauth', 'onTelegramAuth(user)');
script.setAttribute('data-request-access', 'write');
container.appendChild(script);
```

### ⚠️ Важно о Telegram Login:

- Работает только на HTTPS (кроме localhost)
- Домен должен быть настроен в @BotFather
- Для тестирования используйте "демо-режим" в приложении

---

## 🟢 Часть 3: Настройка Supabase Storage

### Шаг 1: Создание проекта Supabase

1. Перейдите на [Supabase](https://supabase.com)
2. Войдите или зарегистрируйтесь
3. Нажмите "New project"
4. Введите название (например, "ChatFlow")
5. Создайте пароль для базы данных
6. Выберите регион
7. Нажмите "Create new project"

### Шаг 2: Получение конфигурации

1. Перейдите в **Settings** (⚙️) → **API**
2. Скопируйте:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6...`

3. Вставьте в файл `src/supabase.ts`:
```typescript
const supabaseUrl = 'https://xxxxx.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6...';
```

### Шаг 3: Создание бакета

1. В левом меню: **Storage**
2. Нажмите "New bucket"
3. Введите название: `ChatFlow`
4. **ВАЖНО**: Включите "Public bucket" ✅
5. Нажмите "Create bucket"

### Шаг 4: Настройка политик доступа

Перейдите в **SQL Editor** и выполните:

```sql
-- Разрешить всем читать файлы
CREATE POLICY "Allow public read"
ON storage.objects FOR SELECT
USING (bucket_id = 'ChatFlow');

-- Разрешить всем загружать файлы
CREATE POLICY "Allow public upload"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'ChatFlow');

-- Разрешить удаление
CREATE POLICY "Allow public delete"
ON storage.objects FOR DELETE
USING (bucket_id = 'ChatFlow');
```

---

## 📁 Структура данных Firestore

### Коллекция `users`
```javascript
{
  uid: "user_123456789",
  phoneNumber: "",                    // Пустое для Email/Telegram
  email: "user@example.com",          // Для Email авторизации
  displayName: "Иван Петров",
  photoURL: "https://xxx.supabase.co/...",
  isOnline: true,
  lastSeen: 1699999999999,
  createdAt: 1699999999999,
  telegramId: 123456789,              // Для Telegram авторизации
  telegramUsername: "ivan_petrov"     // Для Telegram авторизации
}
```

### Коллекция `chats`
```javascript
{
  id: "chat_123",
  participants: ["user_1", "user_2"],
  lastMessage: { /* объект Message */ },
  createdAt: 1699999999999,
  updatedAt: 1699999999999
}
```

### Коллекция `messages`
```javascript
{
  id: "msg_123",
  chatId: "chat_123",
  senderId: "user_1",
  type: "text" | "image" | "voice",
  content: "Привет!",
  mediaUrl: "https://xxx.supabase.co/...",
  duration: 15,                       // для voice
  status: "sent" | "delivered" | "read",
  createdAt: 1699999999999
}
```

---

## 🚀 Деплой

### Вариант 1: Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# Public directory: dist
# Single-page app: Yes

npm run build
firebase deploy --only hosting
```

### Вариант 2: Vercel

```bash
npm install -g vercel
vercel
```

### Вариант 3: Netlify

1. Зайдите на [Netlify](https://netlify.com)
2. Подключите репозиторий
3. Build command: `npm run build`
4. Publish directory: `dist`

---

## ⚠️ Важные замечания

### Про безопасность:
- **ANON KEY** от Supabase можно использовать в клиентском коде
- **SERVICE_ROLE KEY** — НИКОГДА не использовать в клиенте!
- Токен Telegram бота — хранить в секрете

### Про лимиты бесплатного плана:

**Firebase (Spark):**
- Authentication: Без ограничений
- Firestore: 1 GB хранилище, 50K чтений/день
- RTDB: 1 GB хранилище, 10 GB/мес трафик

**Supabase (Free):**
- Storage: 1 GB
- Bandwidth: 2 GB/месяц

**Telegram Login:**
- Полностью бесплатно
- Без ограничений

---

## 🔧 Отладка

### Проблема: Ошибка при входе через Email
✅ Решение: Проверьте, что Email/Password включён в Firebase Authentication

### Проблема: Telegram Login не работает
✅ Решение: Проверьте, что домен настроен в @BotFather и используется HTTPS

### Проблема: Ошибка загрузки файлов
✅ Решение: Проверьте, что бакет Supabase публичный и политики настроены

### Проблема: Firestore permission denied
✅ Решение: Проверьте правила безопасности Firestore
