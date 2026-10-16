import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getApiError } from "../../services/api.js";
import { getPortalSession, portalLogin, portalLogout } from "./api.js";

export const checkPortalSession = createAsyncThunk("portal/checkSession", async (_, { rejectWithValue }) => {
  try { return (await getPortalSession()).data.user; }
  catch (error) { return rejectWithValue(getApiError(error, "Portal session unavailable.")); }
}, { condition: (_, { getState }) => getState().portal.status === "idle" });
export const loginPortal = createAsyncThunk("portal/login", async (form, { rejectWithValue }) => {
  try { return (await portalLogin(form)).data.user; }
  catch (error) { return rejectWithValue(getApiError(error, "Unable to sign in.")); }
});
export const logoutPortal = createAsyncThunk("portal/logout", async () => { try { await portalLogout(); } catch { /* local logout still proceeds */ } });

const slice = createSlice({
  name: "portal", initialState: { user: null, status: "idle", loginStatus: "idle", error: null },
  reducers: {
    clearPortalError(state) { state.error = null; state.loginStatus = "idle"; },
    expirePortalSession(state) { state.user = null; state.status = "unauthenticated"; state.error = "Your portal session has expired."; },
  },
  extraReducers: (builder) => builder
    .addCase(checkPortalSession.pending, (state) => { state.status = "loading"; })
    .addCase(checkPortalSession.fulfilled, (state, action) => { state.status = "authenticated"; state.user = action.payload; })
    .addCase(checkPortalSession.rejected, (state) => { state.status = "unauthenticated"; state.user = null; })
    .addCase(loginPortal.pending, (state) => { state.loginStatus = "loading"; state.error = null; })
    .addCase(loginPortal.fulfilled, (state, action) => { state.status = "authenticated"; state.loginStatus = "succeeded"; state.user = action.payload; })
    .addCase(loginPortal.rejected, (state, action) => { state.status = "unauthenticated"; state.loginStatus = "failed"; state.error = action.payload; })
    .addCase(logoutPortal.fulfilled, (state) => { state.status = "unauthenticated"; state.user = null; state.error = null; state.loginStatus = "idle"; }),
});
export const { clearPortalError, expirePortalSession } = slice.actions;
export const selectPortal = (state) => state.portal;
export default slice.reducer;
