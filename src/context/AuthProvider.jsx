import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { AuthContext } from './authContext';

const translateSupabaseError = (error) => {
  const msg = (error?.message || '').toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Debes confirmar tu correo electrónico antes de iniciar sesión. Revisa tu bandeja de entrada o spam.';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Este correo ya está registrado. Intenta iniciar sesión o usa Continuar con Google.';
  }
  if (msg.includes('password should be at least') || msg.includes('weak_password')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid email')) {
    return 'Ingresa un correo electrónico válido.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('for security purposes')) {
    return 'Demasiados intentos en poco tiempo. Espera unos segundos antes de volver a intentarlo.';
  }
  if (msg.includes('network') || msg.includes('failed to fetch')) {
    return 'No se pudo conectar con el servicio de autenticación. Verifica tu conexión.';
  }

  return error?.message || 'Ocurrió un error al autenticar. Intenta de nuevo.';
};

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(() => isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession } }) => {
        if (active) {
          setSession(initialSession ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setSession(null);
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession ?? null);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = useCallback(async (email, password) => {
    if (!supabase) {
      return { ok: false, error: 'El servicio de autenticación no está configurado.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { ok: false, error: translateSupabaseError(error) };
    }

    return { ok: true, session: data.session };
  }, []);

  const signUpWithEmail = useCallback(async (email, password) => {
    if (!supabase) {
      return { ok: false, error: 'El servicio de autenticación no está configurado.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/juegos/meowl`,
      },
    });

    if (error) {
      return { ok: false, error: translateSupabaseError(error) };
    }

    // Cuando la confirmación de correo está activa y el correo ya existe,
    // Supabase devuelve un usuario sin identidades para evitar enumeración.
    if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
      return {
        ok: false,
        error: 'Este correo ya está registrado. Intenta iniciar sesión o usa Continuar con Google.',
      };
    }

    const requiresConfirmation = !data.session;
    return {
      ok: true,
      session: data.session,
      requiresConfirmation,
      message: requiresConfirmation
        ? 'Cuenta creada. Revisa tu correo electrónico para confirmar tu cuenta y luego inicia sesión.'
        : '¡Cuenta creada e iniciada correctamente!',
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      return { ok: false, error: 'El servicio de autenticación no está configurado.' };
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/juegos/meowl`,
      },
    });

    if (error) {
      return { ok: false, error: translateSupabaseError(error) };
    }

    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      isConfigured: isSupabaseConfigured,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signOut,
    }),
    [session, loading, signInWithEmail, signUpWithEmail, signInWithGoogle, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
