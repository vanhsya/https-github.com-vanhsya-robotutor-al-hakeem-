
export enum Role {
  USER = 'user',
  BOT = 'bot'
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: Date;
  isAudio?: boolean;
}

export interface Lesson {
  title: string;
  arabic: string;
  arglisch: string;
  english: string;
  explanation: string;
}

export interface TutorState {
  isLocked: boolean;
  messages: Message[];
  currentLesson: Lesson | null;
  isThinking: boolean;
}
