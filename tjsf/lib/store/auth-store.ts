import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, AuthState,UserState } from '@/types';

export const useAuthStore = create<AuthState & {_hasHydrated:boolean}>()(
  persist(
    (set) => ({
      token: null,
      isAuthenticated: false,
        _hasHydrated:false,
      setToken: (token: string) => set({ token, isAuthenticated: true }),
      logout: () => set({ token: null, isAuthenticated: false }),
    }),
    {
      name: 'auth-storage',
        onRehydrateStorage: () => (state) => {
          state!._hasHydrated=true;
        }
    }
  )
);

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user: User) => set({ user }),
      clearUser: () => set({ user: null }),
    }),
    { name: 'user-storage' }
  )
);