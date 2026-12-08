import React, { createContext, useContext, useState, useEffect } from 'react';
import API, { invalidateDoctorBootstrapCache } from '../api';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const syncTokens = (accessToken, userObj) => {
    if (accessToken) {
      localStorage.setItem('medpulse_token', accessToken);
      localStorage.setItem('medplus_token', accessToken);
      if (userObj) {
        localStorage.setItem('medpulse_user', JSON.stringify(userObj));
      }
    } else {
      localStorage.removeItem('medpulse_token');
      localStorage.removeItem('medplus_token');
      localStorage.removeItem('medpulse_user');
      localStorage.removeItem('medplus_user');
    }
  };

  const fetchProfile = async (supabaseUser) => {
    if (!supabaseUser || !supabase) {
      setUser(null);
      setProfileLoaded(true);
      return null;
    }
    try {
      const { data: profile, error } = await supabase
        .from('users')
        .select('id, email, full_name, phone, role, doctor_id, hospital, department_name, medical_license, avatar_url')
        .eq('id', supabaseUser.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching user profile:', error.message);
      }

      const merged = {
        id: supabaseUser.id,
        email: supabaseUser.email,
        emailVerified: Boolean(supabaseUser.email_confirmed_at),
        fullName: profile?.full_name || supabaseUser.user_metadata?.full_name || '',
        phone: profile?.phone || supabaseUser.user_metadata?.phone || '',
        role: profile?.role || 'ROLE_PATIENT',
        doctorId: profile?.doctor_id || null,
        hospital: profile?.hospital || null,
        departmentName: profile?.department_name || null,
        medicalLicense: profile?.medical_license || null,
        avatarUrl: profile?.avatar_url || null,
      };
      setUser(merged);
      setProfileLoaded(true);
      return merged;
    } catch (err) {
      console.error('Profile fetch error:', err);
      setUser(null);
      setProfileLoaded(true);
      return null;
    }
  };

  useEffect(() => {
    let mounted = true;

    if (!isSupabaseConfigured || !supabase) {
      // Fallback: restore local backend JWT session if present
      const savedToken = localStorage.getItem('medpulse_token');
      const savedUserRaw = localStorage.getItem('medpulse_user');
      if (savedToken && savedUserRaw) {
        try {
          const parsed = JSON.parse(savedUserRaw);
          setUser({ ...parsed, emailVerified: true });
          setSession({ access_token: savedToken });
        } catch {
          syncTokens(null, null);
        }
      }
      setProfileLoaded(true);
      setLoading(false);
      return () => {
        mounted = false;
      };
    }

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      syncTokens(currentSession?.access_token, currentSession?.user);
      if (currentSession?.user) {
        fetchProfile(currentSession.user).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setUser(null);
        setProfileLoaded(true);
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession);
        syncTokens(nextSession?.access_token, nextSession?.user);
        if (nextSession?.user) {
          await fetchProfile(nextSession.user);
        } else {
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const register = async (registrationPayload) => {
    setLoading(true);
    const {
      fullName,
      email,
      password,
      phone,
      role = 'ROLE_PATIENT',
      hospital,
      city,
      address,
      specialty,
      qualifications,
      designation,
      experienceYears,
      consultationFee,
      availableDays,
      availableTimeSlots,
      medicalLicense,
    } = registrationPayload;
    const cleanEmail = email.trim().toLowerCase();
    try {
      if (!isSupabaseConfigured || !supabase) {
        const res = await API.post('/api/auth/register', {
          fullName: fullName.trim(),
          email: cleanEmail,
          password,
          phone: phone?.trim() || '',
          role,
          hospital: hospital?.trim() || null,
          city: city?.trim() || null,
          address: address?.trim() || null,
          specialty: specialty?.trim() || null,
          qualifications: qualifications?.trim() || null,
          designation: designation?.trim() || null,
          experienceYears: experienceYears ? Number(experienceYears) : null,
          consultationFee: consultationFee ? Number(consultationFee) : null,
          availableDays: availableDays?.trim() || null,
          availableTimeSlots: availableTimeSlots?.trim() || null,
          medicalLicense: medicalLicense?.trim() || null,
        });
        if (role === 'ROLE_DOCTOR') {
          invalidateDoctorBootstrapCache();
        }
        return {
          success: true,
          needsEmailVerification: false,
          user: res.data,
          message: 'Account created! Signing you in...',
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim(), phone: phone?.trim() || '', role: 'ROLE_PATIENT' },
          emailRedirectTo: `${window.location.origin}`,
        },
      });

      if (error) throw new Error(error.message);

      const authUser = data.user;
      if (!authUser) throw new Error('Registration failed — no user returned.');

      if (data.session) {
        const { error: profileError } = await supabase.from('users').upsert({
          id: authUser.id,
          email: cleanEmail,
          full_name: fullName.trim(),
          phone: phone?.trim() || '',
          role: 'ROLE_PATIENT',
          created_at: new Date().toISOString(),
        });
        if (profileError && profileError.code !== '23505') {
          console.warn('Profile insert warning:', profileError.message);
        }
      }

      return {
        success: true,
        needsEmailVerification: !authUser.email_confirmed_at,
        message: 'Registration successful! Please check your email to verify your account before logging in.',
      };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || err.message || 'Registration failed.' };
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      if (!isSupabaseConfigured || !supabase) {
        const res = await API.post('/api/auth/login', { email: cleanEmail, password });
        const data = res.data;
        const userObj = { ...data, emailVerified: true };
        syncTokens(data.token, userObj);
        setSession({ access_token: data.token });
        setUser(userObj);
        setProfileLoaded(true);
        return { success: true, user: userObj };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        if (error.message?.toLowerCase().includes('email not confirmed')) {
          return {
            success: false,
            needsEmailVerification: true,
            error: 'Please verify your email before logging in. Check your inbox for the verification link.',
          };
        }
        // Fall back to Spring Boot backend auth if account lives in PostgreSQL backend
        if (error.message?.toLowerCase().includes('invalid login credentials')) {
          const res = await API.post('/api/auth/login', { email: cleanEmail, password });
          const backendData = res.data;
          const userObj = { ...backendData, emailVerified: true };
          syncTokens(backendData.token, userObj);
          setSession({ access_token: backendData.token });
          setUser(userObj);
          setProfileLoaded(true);
          return { success: true, user: userObj };
        }
        throw new Error(error.message);
      }

      const supabaseUser = data.user;
      if (!supabaseUser.email_confirmed_at) {
        await supabase.auth.signOut();
        return {
          success: false,
          needsEmailVerification: true,
          error: 'Your email is not verified yet. Please check your inbox and click the verification link.',
        };
      }

      syncTokens(data.session?.access_token, supabaseUser);
      setSession(data.session);
      const profile = await fetchProfile(supabaseUser);
      return { success: true, user: profile };
    } catch (err) {
      return {
        success: false,
        error: err.response?.data?.message || err.message || 'Login failed. Check your credentials.',
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    syncTokens(null, null);
    setUser(null);
    setSession(null);
  };

  const resendVerification = async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, error: 'Email verification is handled by Supabase when configured.' };
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
    });
    if (error) return { success: false, error: error.message };
    return { success: true, message: 'Verification email resent. Please check your inbox.' };
  };

  const updateUserLocal = (updatedUser) => {
    if (!updatedUser) return;
    setUser((prev) => {
      const merged = { ...prev, ...updatedUser, emailVerified: true };
      const activeToken = session?.access_token || localStorage.getItem('medpulse_token');
      if (activeToken) {
        syncTokens(activeToken, merged);
      }
      return merged;
    });
  };

  const isDoctor = user?.role === 'ROLE_DOCTOR';
  const isNurse = user?.role === 'ROLE_TRIAGE_NURSE';
  const isPatient = user?.role === 'ROLE_PATIENT';
  const isHospital = user?.role === 'ROLE_HOSPITAL';
  const isAdmin = user?.role === 'ROLE_ADMIN';
  const isClinicalStaff = isDoctor || isNurse || isAdmin || isHospital;

  const token = session?.access_token || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        session,
        loading,
        profileLoaded,
        login,
        register,
        logout,
        resendVerification,
        updateUserLocal,
        isDoctor,
        isNurse,
        isPatient,
        isHospital,
        isAdmin,
        isClinicalStaff,
        isAuthenticated: Boolean(session && user?.emailVerified),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
