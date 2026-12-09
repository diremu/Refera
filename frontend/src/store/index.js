import { configureStore } from '@reduxjs/toolkit';
import userReducer from './userSlice';
import { clearPersistedUser, persistUser } from './persistence';

export const store = configureStore({
  reducer: {
    user: userReducer,
  },
});

let lastPersistedUser = store.getState().user.user;

store.subscribe(() => {
  const { user, isAuthenticated } = store.getState().user;
  if (user === lastPersistedUser) return;
  lastPersistedUser = user;

  if (isAuthenticated && user) persistUser(user);
  else clearPersistedUser();
});

export default store;
