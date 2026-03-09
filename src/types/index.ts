// Типы для приложения ChatFlow

export interface User {
  uid: string;
  phoneNumber: string;
  email?: string;
  displayName: string;
  photoURL: string | null;
  isOnline: boolean;
  lastSeen: number;
  createdAt: number;
  // Дополнительные поля для Telegram Login
  telegramId?: number;
  telegramUsername?: string | null;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  type: 'text' | 'image' | 'voice';
  content: string;
  mediaUrl?: string;
  duration?: number;
  status: 'sending' | 'sent' | 'delivered' | 'read';
  createdAt: number;
  readAt?: number;
}

export interface Chat {
  id: string;
  participants: string[];
  lastMessage?: Message;
  createdAt: number;
  updatedAt: number;
}

export interface Friend {
  odId: string;
  odPhoneNumber: string;
  odDisplayName: string;
  odPhotoURL: string | null;
  addedAt: number;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromUserName: string;
  fromUserPhone: string;
  fromUserPhoto: string | null;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: number;
}

export interface Call {
  id: string;
  callerId: string;
  receiverId: string;
  callerName: string;
  callerPhoto: string | null;
  type: 'voice' | 'video';
  status: 'calling' | 'ringing' | 'connected' | 'ended' | 'missed' | 'rejected';
  startedAt: number;
  endedAt?: number;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  iceCandidates?: RTCIceCandidateInit[];
}

export interface CountryCode {
  name: string;
  code: string;
  dialCode: string;
  flag: string;
}
