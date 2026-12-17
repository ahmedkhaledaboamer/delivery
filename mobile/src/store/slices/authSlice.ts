import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { DriverDocumentsInput } from "@/api/types";

export type Role = "customer" | "store" | "driver";

export type User = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: Role;
  storeName?: string;
  avatar?: string;
};

type AuthState = {
  hasOnboarded: boolean;
  role: Role; // selected on the sign-in / sign-up tabs
  pendingPhone: string | null; // phone waiting for OTP verification
  pendingMode: "sign-in" | "sign-up" | null;
  user: User | null;
  token: string | null;
  isGuest: boolean;
  /** Documents typed on the rider sign-up form, sent once the phone number is verified. */
  pendingDriverDocs?: DriverDocumentsInput | null;
};

const initialState: AuthState = {
  hasOnboarded: false,
  role: "customer",
  pendingPhone: null,
  pendingMode: null,
  user: null,
  token: null,
  isGuest: false,
  pendingDriverDocs: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    completeOnboarding(state) {
      state.hasOnboarded = true;
    },
    setRole(state, action: PayloadAction<Role>) {
      state.role = action.payload;
    },
    startVerification(state, action: PayloadAction<{ phone: string; mode: "sign-in" | "sign-up" }>) {
      state.pendingPhone = action.payload.phone;
      state.pendingMode = action.payload.mode;
    },
    setCredentials(state, action: PayloadAction<{ user: User; token: string }>) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.role = action.payload.user.role;
      state.isGuest = false;
      state.pendingPhone = null;
      state.pendingMode = null;
    },
    setPendingDriverDocs(state, action: PayloadAction<DriverDocumentsInput | null>) {
      state.pendingDriverDocs = action.payload;
    },
    updateUser(state, action: PayloadAction<Partial<User>>) {
      if (state.user) Object.assign(state.user, action.payload);
    },
    continueAsGuest(state) {
      state.isGuest = true;
      state.user = null;
      state.token = null;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.isGuest = false;
    },
  },
});

export const {
  completeOnboarding,
  setRole,
  startVerification,
  setCredentials,
  setPendingDriverDocs,
  updateUser,
  continueAsGuest,
  logout,
} = authSlice.actions;
export default authSlice.reducer;
