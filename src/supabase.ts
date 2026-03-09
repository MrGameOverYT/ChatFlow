/**
 * Конфигурация Supabase Storage для ChatFlow
 * 
 * Используется ТОЛЬКО для хранения файлов:
 * - Картинки (images/)
 * - Голосовые сообщения (voice/)
 * 
 * Авторизация и база данных остаются на Firebase
 */

import { createClient } from '@supabase/supabase-js';

// ================================================================
// КОНФИГУРАЦИЯ SUPABASE
// ================================================================
const supabaseUrl = 'https://xrhuaznvqvnlmlytmzed.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhyaHVhem52cXZubG1seXRtemVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3MTAzNDMsImV4cCI6MjA4ODI4NjM0M30.6SyXSIbEXiFIJXIzqGxvxjLsaYSyOXpWbV4KF1GImbM';

// Название бакета
const BUCKET_NAME = 'ChatFlow';
// ================================================================

// Создаём клиент Supabase
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Генерация уникального имени файла
 */
const generateFileName = (userId: string, extension: string): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${userId}_${timestamp}_${random}.${extension}`;
};

/**
 * Загрузка изображения в Supabase Storage
 * @param userId - ID пользователя (из Firebase Auth)
 * @param imageData - Base64 строка изображения или Blob
 * @returns URL загруженного изображения
 */
export const uploadImage = async (
  userId: string,
  imageData: string | Blob
): Promise<string> => {
  try {
    let file: Blob;
    let extension = 'jpg';

    if (typeof imageData === 'string') {
      // Если это base64 строка, конвертируем в Blob
      const matches = imageData.match(/^data:image\/(\w+);base64,/);
      if (matches) {
        extension = matches[1];
      }
      const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      file = new Blob([byteArray], { type: `image/${extension}` });
    } else {
      file = imageData;
    }

    const fileName = generateFileName(userId, extension);
    const filePath = `images/${fileName}`;

    // Загружаем файл
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        contentType: `image/${extension}`,
        upsert: false
      });

    if (error) {
      throw error;
    }

    // Получаем публичный URL
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  } catch (error) {
    console.error('Ошибка загрузки изображения:', error);
    throw error;
  }
};

/**
 * Загрузка голосового сообщения в Supabase Storage
 * @param userId - ID пользователя (из Firebase Auth)
 * @param audioBlob - Blob аудиозаписи
 * @returns URL загруженного аудио
 */
export const uploadVoiceMessage = async (
  userId: string,
  audioBlob: Blob
): Promise<string> => {
  try {
    const fileName = generateFileName(userId, 'webm');
    const filePath = `voice/${fileName}`;

    // Загружаем файл
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, audioBlob, {
        contentType: 'audio/webm',
        upsert: false
      });

    if (error) {
      throw error;
    }

    // Получаем публичный URL
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  } catch (error) {
    console.error('Ошибка загрузки голосового сообщения:', error);
    throw error;
  }
};

/**
 * Загрузка аватара пользователя
 * @param userId - ID пользователя
 * @param imageData - Base64 строка изображения
 * @returns URL аватара
 */
export const uploadAvatar = async (
  userId: string,
  imageData: string
): Promise<string> => {
  try {
    // Извлекаем расширение и данные
    const matches = imageData.match(/^data:image\/(\w+);base64,/);
    const extension = matches ? matches[1] : 'jpg';
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
    
    // Конвертируем base64 в Blob
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const file = new Blob([byteArray], { type: `image/${extension}` });

    // Имя файла для аватара (перезаписываемое)
    const filePath = `avatars/${userId}.${extension}`;

    // Удаляем старый аватар если есть
    await supabase.storage
      .from(BUCKET_NAME)
      .remove([filePath]);

    // Загружаем новый
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        contentType: `image/${extension}`,
        upsert: true
      });

    if (error) {
      throw error;
    }

    // Получаем публичный URL с timestamp для сброса кэша
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return `${urlData.publicUrl}?t=${Date.now()}`;
  } catch (error) {
    console.error('Ошибка загрузки аватара:', error);
    throw error;
  }
};

/**
 * Удаление файла из Storage
 * @param filePath - Путь к файлу в бакете
 */
export const deleteFile = async (filePath: string): Promise<void> => {
  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([filePath]);

    if (error) {
      throw error;
    }
  } catch (error) {
    console.error('Ошибка удаления файла:', error);
    throw error;
  }
};

export default supabase;
