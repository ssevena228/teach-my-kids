import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getApiError } from "../../services/api.js";
import { getSession, login, logout } from "./api.js";

export const checkSession = createAsyncThunk(
  "auth/checkSession",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await getSession();
      return data.user;
    } catch (error) {
      return rejectWithValue(getApiError(error, "Your session could not be verified."));
    }
  },
  {
    condition: (_, { getState }) => getState().auth.status === "idle",
  },
);

export const loginAdmin = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await login(credentials);
      return data.user;
    } catch (error) {
      return rejectWithValue(getApiError(error, "Unable to sign in."));
    }
  },
);

export const logoutAdmin = createAsyncThunk("auth/logout", async () => {
  try {
    await logout();
  } catch {
    // Clear local session state even if the server is temporarily unavailable.
  }
});

const initialState = {
  user: null,
  status: "idle",
  loginStatus: "idle",
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
      state.loginStatus = "idle";
    },
    expireSession: (state) => {
      state.status = "unauthenticated";
      state.user = null;
      state.loginStatus = "idle";
      state.error = "Your one-hour admin session has expired. Please sign in again.";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkSession.pending, (state) => {
        state.status = "loading";
      })
      .addCase(checkSession.fulfilled, (state, action) => {
        state.status = "authenticated";
        state.user = action.payload;
      })
      .addCase(checkSession.rejected, (state) => {
        state.status = "unauthenticated";
        state.user = null;
      })
      .addCase(loginAdmin.pending, (state) => {
        state.loginStatus = "loading";
        state.error = null;
      })
      .addCase(loginAdmin.fulfilled, (state, action) => {
        state.status = "authenticated";
        state.loginStatus = "succeeded";
        state.user = action.payload;
      })
      .addCase(loginAdmin.rejected, (state, action) => {
        state.status = "unauthenticated";
        state.loginStatus = "failed";
        state.error = action.payload || "Unable to sign in.";
      })
      .addCase(logoutAdmin.fulfilled, (state) => {
        state.status = "unauthenticated";
        state.loginStatus = "idle";
        state.user = null;
        state.error = null;
      });
  },
});

export const { clearAuthError, expireSession } = authSlice.actions;
export const selectAuth = (state) => state.auth;
export default authSlice.reducer;
