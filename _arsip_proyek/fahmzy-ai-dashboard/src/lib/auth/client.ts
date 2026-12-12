export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: 'admin' | 'student';
  streakDays: number;
  lastActiveDate: string;
  completedTasks: number;
}

const STORAGE_KEY = 'fahmzy_google_session';

export function signInWithGoogleMock(email = 'fahmzy.dev@gmail.com'): UserProfile {
  const today = new Date().toISOString().split('T')[0];
  const existingRaw = localStorage.getItem(STORAGE_KEY);
  let streak = 1;

  if (existingRaw) {
    const prev: UserProfile = JSON.parse(existingRaw);
    if (prev.lastActiveDate !== today) {
      streak = prev.streakDays + 1;
    } else {
      streak = prev.streakDays;
    }
  }

  const user: UserProfile = {
    uid: 'google-oauth-fahmzy-01',
    name: email.split('@')[0].toUpperCase(),
    email,
    avatarUrl: 'https://ui-avatars.com/api/?name=Fahmzy+AI&background=d97706&color=fff',
    role: email.includes('fahmzy') ? 'admin' : 'student',
    streakDays: streak,
    lastActiveDate: today,
    completedTasks: 14,
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  return user;
}

export function getCurrentUser(): UserProfile | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function signOutGoogle(): void {
  localStorage.removeItem(STORAGE_KEY);
}