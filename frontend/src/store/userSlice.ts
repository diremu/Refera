import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import { authApi } from '../api/auth';
import { ApiError } from '../api/client';
import { loadPersistedUser } from './persistence';
import type { RootState } from './index';
import type {
  ApiFailure,
  ProfileUpdates,
  SignInInput,
  SignUpInput,
  User,
} from '../shared/types';

interface UserState {
  user: User | null;
  isAuthenticated: boolean;
  hydrated: boolean;
  loading: boolean;
  error: string | null;
}

const cachedUser = loadPersistedUser();

const initialState: UserState = {
  user: cachedUser,
  isAuthenticated: Boolean(cachedUser),
  hydrated: false,
  loading: false,
  error: null,
};

function toFailure(err: unknown): ApiFailure {
  if (err instanceof ApiError)
    return { message: err.message, status: err.status };
  return {
    message: err instanceof Error ? err.message : 'Something went wrong',
  };
}

function authFailure(state: UserState, action: { payload?: ApiFailure }) {
  state.loading = false;
  state.error = action.payload?.message ?? 'Something went wrong';
}

type ThunkConfig = { rejectValue: ApiFailure };

export const fetchCurrentUser = createAsyncThunk<User, void, ThunkConfig>(
  'user/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const { user } = await authApi.me();
      return user;
    } catch (err) {
      return rejectWithValue(toFailure(err));
    }
  }
);

export const signInUser = createAsyncThunk<User, SignInInput, ThunkConfig>(
  'user/signIn',
  async ({ email, password, remember = false }, { rejectWithValue }) => {
    try {
      const { user } = await authApi.signIn({ email, password, remember });
      return user;
    } catch (err) {
      return rejectWithValue(toFailure(err));
    }
  }
);

export const signUpUser = createAsyncThunk<User, SignUpInput, ThunkConfig>(
  'user/signUp',
  async ({ username, email, password, name }, { rejectWithValue }) => {
    try {
      const { user } = await authApi.signUp({
        username,
        email,
        password,
        name,
      });
      return user;
    } catch (err) {
      return rejectWithValue(toFailure(err));
    }
  }
);

export const signOutUser = createAsyncThunk<boolean, void>(
  'user/signOut',
  async () => {
    try {
      await authApi.signOut();
    } catch {
      // Even if the API call fails, clear the local session state.
    }
    return true;
  }
);

export const saveProfile = createAsyncThunk<User, ProfileUpdates, ThunkConfig>(
  'user/saveProfile',
  async (updates, { rejectWithValue }) => {
    try {
      const { user } = await authApi.updateProfile(updates);
      return user;
    } catch (err) {
      return rejectWithValue(toFailure(err));
    }
  }
);

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
      state.error = null;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.loading = false;
        state.hydrated = true;
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.loading = false;
        state.hydrated = true;
        if (action.payload?.status === 401) {
          state.user = null;
          state.isAuthenticated = false;
        } else if (action.payload?.message) {
          state.error = action.payload.message;
        }
      })

      .addCase(signInUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signInUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.loading = false;
        state.hydrated = true;
        state.error = null;
      })
      .addCase(signInUser.rejected, authFailure)

      .addCase(signUpUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signUpUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.loading = false;
        state.hydrated = true;
        state.error = null;
      })
      .addCase(signUpUser.rejected, authFailure)

      .addCase(signOutUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(signOutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.loading = false;
        state.hydrated = true;
        state.error = null;
      })

      .addCase(saveProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(saveProfile.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
        state.error = null;
      })
      .addCase(saveProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message ?? 'Could not save profile';
      });
  },
});

export const { setUser, setError, clearError, logout } = userSlice.actions;

export const selectUser = (state: RootState) => state.user.user;
export const selectIsAuthenticated = (state: RootState) =>
  state.user.isAuthenticated;
export const selectUserLoading = (state: RootState) => state.user.loading;
export const selectUserHydrated = (state: RootState) => state.user.hydrated;
export const selectUserError = (state: RootState) => state.user.error;

export default userSlice.reducer;
