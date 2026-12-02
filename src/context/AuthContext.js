import { createContext } from "react";

// { user, loading, signOut } — the signed-in Firebase user lives here, not in Redux.
export const AuthContext = createContext(null);
