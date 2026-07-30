import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import {
  getSupabaseClient,
  getSupabaseCredentials,
  saveSupabaseCredentials,
  clearSupabaseCredentials,
  isSupabaseConfigured,
} from '../lib/supabaseClient';
import type { UserRole } from '../types/bi';

export interface AppUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  isDemo?: boolean;
}

interface AuthContextType {
  user: AppUser | null;
  session: Session | null;
  loading: boolean;
  isDemoUser: boolean;
  isConfigured: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithEmail: (email: string, password: string, fullName: string, role: UserRole) => Promise<{ error: Error | null }>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  signInWithDemo: (role?: UserRole, name?: string, email?: string) => void;
  signOut: () => Promise<void>;
  updateSupabaseCredentials: (url: string, anonKey: string) => Promise<{ success: boolean; message: string }>;
  clearCredentials: () => void;
}

const DEMO_USER_STORAGE_KEY = 'insightsphere_demo_user';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isDemoUser, setIsDemoUser] = useState<boolean>(false);
  const [isConfigured, setIsConfigured] = useState<boolean>(isSupabaseConfigured());

  const credentials = getSupabaseCredentials();
  const [supabaseUrl, setSupabaseUrl] = useState<string>(credentials.url);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState<string>(credentials.anonKey);

  // Helper to format Supabase user into AppUser
  const mapSupabaseUserToAppUser = (sbUser: User): AppUser => {
    const meta = sbUser.user_metadata || {};
    const role: UserRole = (meta.role as UserRole) || 'admin';
    const fullName = meta.full_name || meta.name || sbUser.email?.split('@')[0] || 'User';

    return {
      id: sbUser.id,
      email: sbUser.email || '',
      fullName,
      role,
      avatarUrl: sbUser.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${sbUser.email || 'User'}`,
      isDemo: false,
    };
  };

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      const client = getSupabaseClient();
      setIsConfigured(client !== null);

      if (client) {
        try {
          const { data: { session: currentSession } } = await client.auth.getSession();
          if (mounted && currentSession?.user) {
            setSession(currentSession);
            setUser(mapSupabaseUserToAppUser(currentSession.user));
            setIsDemoUser(false);
            setLoading(false);
            return;
          }
        } catch (e) {
          console.error('Error fetching Supabase session:', e);
        }
      }

      // Check for saved demo user session if no active Supabase session
      const savedDemo = localStorage.getItem(DEMO_USER_STORAGE_KEY);
      if (savedDemo && mounted) {
        try {
          const parsedUser = JSON.parse(savedDemo) as AppUser;
          setUser(parsedUser);
          setIsDemoUser(true);
        } catch {
          localStorage.removeItem(DEMO_USER_STORAGE_KEY);
        }
      }

      if (mounted) {
        setLoading(false);
      }
    }

    initAuth();

    // Listen to Supabase Auth state changes if configured
    const client = getSupabaseClient();
    let authListener: { unsubscribe: () => void } | null = null;

    if (client) {
      const { data: { subscription } } = client.auth.onAuthStateChange((_event, newSession) => {
        if (mounted) {
          if (newSession?.user) {
            setSession(newSession);
            setUser(mapSupabaseUserToAppUser(newSession.user));
            setIsDemoUser(false);
            localStorage.removeItem(DEMO_USER_STORAGE_KEY);
          } else {
            // Only clear user if it's not a demo user
            if (!localStorage.getItem(DEMO_USER_STORAGE_KEY)) {
              setSession(null);
              setUser(null);
            }
          }
          setLoading(false);
        }
      });
      authListener = subscription;
    }

    return () => {
      mounted = false;
      if (authListener) {
        authListener.unsubscribe();
      }
    };
  }, [supabaseUrl, supabaseAnonKey]);

  const signInWithEmail = async (email: string, password: string): Promise<{ error: Error | null }> => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: new Error('Supabase client is not configured. Please enter your Supabase URL & Anon Key or use Demo Mode.') };
    }

    setLoading(true);
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    
    if (error) {
      setLoading(false);
      return { error };
    }

    if (data.session && data.user) {
      setSession(data.session);
      setUser(mapSupabaseUserToAppUser(data.user));
      setIsDemoUser(false);
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    }

    setLoading(false);
    return { error: null };
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    fullName: string,
    role: UserRole
  ): Promise<{ error: Error | null }> => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: new Error('Supabase client is not configured. Please enter your Supabase URL & Anon Key or use Demo Mode.') };
    }

    setLoading(true);
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role,
        },
      },
    });

    if (error) {
      setLoading(false);
      return { error };
    }

    if (data.session && data.user) {
      setSession(data.session);
      setUser(mapSupabaseUserToAppUser(data.user));
      setIsDemoUser(false);
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    }

    setLoading(false);
    return { error: null };
  };

  const resetPassword = async (email: string): Promise<{ error: Error | null }> => {
    const client = getSupabaseClient();
    if (!client) {
      return { error: new Error('Supabase client is not configured. Please set up your credentials.') };
    }

    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    return { error };
  };

  const signInWithDemo = (role: UserRole = 'admin', name = 'Alex Morgan', email = 'alex.morgan@insightsphere.ai') => {
    const demoUser: AppUser = {
      id: 'demo-user-123',
      email,
      fullName: name,
      role,
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
      isDemo: true,
    };
    setUser(demoUser);
    setIsDemoUser(true);
    setSession(null);
    localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(demoUser));
  };

  const signOut = async () => {
    setLoading(true);
    const client = getSupabaseClient();
    if (client && !isDemoUser) {
      try {
        await client.auth.signOut();
      } catch (e) {
        console.error('Error signing out of Supabase:', e);
      }
    }

    localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    setUser(null);
    setSession(null);
    setIsDemoUser(false);
    setLoading(false);
  };

  const updateSupabaseCredentials = async (
    url: string,
    anonKey: string
  ): Promise<{ success: boolean; message: string }> => {
    const saved = saveSupabaseCredentials(url, anonKey);
    if (!saved) {
      return { success: false, message: 'Invalid URL or Key format.' };
    }

    setSupabaseUrl(url.trim());
    setSupabaseAnonKey(anonKey.trim());
    setIsConfigured(true);

    const client = getSupabaseClient();
    if (!client) {
      return { success: false, message: 'Could not connect to Supabase with provided credentials.' };
    }

    // Try a ping check or auth session test
    try {
      await client.auth.getSession();
      return { success: true, message: 'Successfully connected to Supabase!' };
    } catch (err: any) {
      return { success: false, message: `Connected with warning: ${err?.message || 'Check credentials'}` };
    }
  };

  const clearCredentials = () => {
    clearSupabaseCredentials();
    setSupabaseUrl('');
    setSupabaseAnonKey('');
    setIsConfigured(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isDemoUser,
        isConfigured,
        supabaseUrl,
        supabaseAnonKey,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        signInWithDemo,
        signOut,
        updateSupabaseCredentials,
        clearCredentials,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
