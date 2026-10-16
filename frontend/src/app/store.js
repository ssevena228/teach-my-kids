import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice.js";
import portalReducer from "../features/portal/portalSlice.js";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    portal: portalReducer,
  },
});
