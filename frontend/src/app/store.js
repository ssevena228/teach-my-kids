import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice.js";

export const rootReducer = {
  auth: authReducer,
};

export const store = configureStore({
  reducer: rootReducer,
  devTools: import.meta.env.MODE !== "production",
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
      thunk: true,
    }),
});

export const selectAuthState = (state) => state.auth;
