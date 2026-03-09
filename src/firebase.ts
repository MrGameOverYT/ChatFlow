/**
 * Конфигурация Firebase для ChatFlow
 * 
 * Используется для:
 * - Authentication (авторизация по телефону)
 * - Firestore (база данных чатов, сообщений, пользователей)
 * - Realtime Database (сигнализация звонков, статус онлайн)
 * 
 * ВАЖНО: Хранение файлов (картинки, голосовые) — через Supabase Storage!
 * См. файл src/supabase.ts
 * 
 * Как получить конфигурацию:
 * 1. Перейдите в Firebase Console (https://console.firebase.google.com)
 * 2. Выберите ваш проект
 * 3. Нажмите на шестерёнку → Настройки проекта
 * 4. Прокрутите вниз до раздела "Ваши приложения"
 * 5. Скопируйте объект firebaseConfig
 * 
 * Подробная инструкция: см. файл FIREBASE_SETUP.md
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

// ================================================================
// КОНФИГУРАЦИЯ FIREBASE - ЗАМЕНИТЕ ЗНАЧЕНИЯ НА СВОИ
// ================================================================
const firebaseConfig = {
  apiKey: "AIzaSyALnXV-pTFrpCMmYIt5pIxcTm2vQhsTPVw",
  authDomain: "chatflow-messenger-b9161.firebaseapp.com",
  databaseURL: "https://chatflow-messenger-b9161-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "chatflow-messenger-b9161",
  storageBucket: "chatflow-messenger-b9161.firebasestorage.app",
  messagingSenderId: "1015000245581",
  appId: "1:1015000245581:web:a4a16c5a610d8699540304"
};
// ================================================================

// Инициализация Firebase
const app = initializeApp(firebaseConfig);

// ----------------------------------------------------------------
// Экспорт сервисов Firebase
// ----------------------------------------------------------------

/**
 * Firebase Authentication
 * Используется для авторизации по номеру телефона
 */
export const auth = getAuth(app);

/**
 * Cloud Firestore
 * Основная база данных для хранения пользователей, чатов, сообщений
 */
export const db = getFirestore(app);

/**
 * Realtime Database
 * Используется для сигнализации WebRTC звонков и статуса онлайн
 */
export const rtdb = getDatabase(app);

export default app;
