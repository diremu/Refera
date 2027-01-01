export type User = {
  id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  joinedDate: string;
  savedReferencesCount: number;
  searchHistoryCount: number;
  createdAt: string;
};

export interface SignInInput {
  email: string;
  password: string;
  remember?: boolean;
}

export interface SignUpInput {
  username: string;
  email: string;
  password: string;
  name?: string;
}

export type ProfileUpdates = Partial<
  Pick<User, 'username' | 'name' | 'email' | 'role' | 'bio'>
>;

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface AuthResponse {
  user: User;
}

export interface ApiFailure {
  message: string;
  status?: number;
}
