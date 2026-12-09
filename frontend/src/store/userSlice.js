import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authApi } from '../api/auth.js';
import { loadPersistedUser } from './persistence.js';

const cachedUser = loadPersistedUser();

const initialState = {
  user: cachedUser,
  isAuthenticated: Boolean(cachedUser),
  hydrated: false,
  loading: false,
  error: null,
};

function authFailure(state, action) {
  state.loading = false;
  state.error = action.payload?.message ?? 'Something went wrong';
}

export const fetchCurrentUser = createAsyncThunk(
  'user/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const { user } = await authApi.me();
      return user;
    } catch (err) {
      return rejectWithValue({ message: err.message, status: err.status });
    }
  },
);

export const signInUser = createAsyncThunk(
  'user/signIn',
  async ({ email, password, remember = false }, { rejectWithValue }) => {
    try {
      const { user } = await authApi.signIn({ email, password, remember });
      return user;
    } catch (err) {
      return rejectWithValue({ message: err.message, status: err.status });
    }
  },
);

export const signUpUser = createAsyncThunk(
  'user/signUp',
  async ({ username, email, password, name }, { rejectWithValue }) => {
    try {
      const { user } = await authApi.signUp({ username, email, password, name });
      return user;
    } catch (err) {
      return rejectWithValue({ message: err.message, status: err.status });
    }
  },
);

export const signOutUser = createAsyncThunk('user/signOut', async () => {
  try {
    await authApi.signOut();
  } catch {
    // Even if the API call fails, clear the local session state.
  }
  return true;
});

export const saveProfile = createAsyncThunk(
  'user/saveProfile',
  async (updates, { rejectWithValue }) => {
    try {
      const { user } = await authApi.updateProfile(updates);
      return user;
    } catch (err) {
      return rejectWithValue({ message: err.message, status: err.status });
    }
  },
);

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
      state.error = null;
    },
    setError: (state, action) => {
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

export const selectUser = (state) => state.user.user;
export const selectIsAuthenticated = (state) => state.user.isAuthenticated;
export const selectUserLoading = (state) => state.user.loading;
export const selectUserHydrated = (state) => state.user.hydrated;
export const selectUserError = (state) => state.user.error;

export default userSlice.reducer;
