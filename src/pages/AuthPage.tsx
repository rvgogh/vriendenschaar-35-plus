import React, { useState, useEffect } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/sonner';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { isAuthError } from '@supabase/supabase-js';

const emailSchema = z.string().trim().email('Ongeldig emailadres').max(255, 'Email te lang');
const passwordSchema = z.string().min(8, 'Minimaal 8 karakters').max(72, 'Maximaal 72 karakters');

// Messages here must not tell anyone whether an account exists for an email address.
const LOGIN_FAILED_MESSAGE = 'Inloggen is niet gelukt. Controleer je e-mailadres en wachtwoord.';
const TOO_MANY_ATTEMPTS = 'Te veel pogingen. Wacht even en probeer het dan opnieuw.';
const REGISTER_DONE_MESSAGE =
  'Bijna klaar. Je ontvangt een e-mail om je adres te bevestigen. Daarna koppelt een beheerder je account aan je speler; pas dan kun je inloggen.';

const isRateLimited = (error: unknown) =>
  isAuthError(error) && (error.status === 429 || error.code === 'over_request_rate_limit' || error.code === 'over_email_send_rate_limit');

const isExistingAccount = (error: unknown) =>
  isAuthError(error) && (error.code === 'user_already_exists' || error.code === 'email_exists');

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isUpdatePassword, setIsUpdatePassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    // Check hash parameters for password recovery
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');
    const type = hashParams.get('type');
    
    // If user comes from password reset email (Supabase redirects with hash params)
    if (type === 'recovery' && accessToken && refreshToken) {
      // First, set the session using the recovery tokens
      supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken
      }).then(({ error }) => {
        if (error) {
          toast.error('Deze link werkt niet meer. Vraag een nieuwe wachtwoordlink aan.');
        } else {
          setIsUpdatePassword(true);
          setIsForgotPassword(false);
          setIsLogin(false);
          toast.info('Voer je nieuwe wachtwoord in');
        }
      });
      return;
    }
    
    // Handle email verification redirect
    const handleEmailVerification = async () => {
      const token = searchParams.get('token');
      const type = searchParams.get('type');
      
      if (token && type === 'email') {
        try {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: token,
            type: 'email'
          });
          
          if (error) {
            toast.error('Deze bevestigingslink werkt niet meer. Probeer opnieuw in te loggen of te registreren.');
          } else {
            toast.success('Email succesvol geverifieerd!');
            navigate('/');
          }
        } catch (error) {
          toast.error('Deze bevestigingslink werkt niet meer. Probeer opnieuw in te loggen of te registreren.');
        }
      }
    };

    handleEmailVerification();
  }, [searchParams, navigate]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      toast.error(emailResult.error.issues[0].message);
      setLoading(false);
      return;
    }
    const passResult = passwordSchema.safeParse(password);
    if (!passResult.success) {
      toast.error(passResult.error.issues[0].message);
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast.success('Succesvol ingelogd!');
      navigate('/');
    } catch (error) {
      // Never pass on Supabase's own message: it can reveal whether an account exists.
      toast.error(isRateLimited(error) ? TOO_MANY_ATTEMPTS : LOGIN_FAILED_MESSAGE);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      toast.error(emailResult.error.issues[0].message);
      setLoading(false);
      return;
    }
    const passResult = passwordSchema.safeParse(password);
    if (!passResult.success) {
      toast.error(passResult.error.issues[0].message);
      setLoading(false);
      return;
    }

    try {
      // Use the correct production URL for email redirect
      const redirectUrl = 'https://vriendenschaar-35-plus.lovable.app/';
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl
        }
      });

      // An address that is already registered gets the same answer as a new one,
      // so the form cannot be used to find out who has an account.
      if (error && !isExistingAccount(error)) throw error;

      toast.success(REGISTER_DONE_MESSAGE, { duration: 10000 });
      // Reset de form
      setEmail('');
      setPassword('');
    } catch (error) {
      toast.error(
        isRateLimited(error) ? TOO_MANY_ATTEMPTS
          : isAuthError(error) && error.code === 'weak_password' ? 'Kies een sterker wachtwoord.'
          : 'Registreren is niet gelukt. Probeer het later opnieuw.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const redirectUrl = 'https://vriendenschaar-35-plus.lovable.app/auth';
      
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl
      });

      if (isRateLimited(error)) throw error;

      // Same answer whether or not the address is known.
      toast.success('Als dit e-mailadres bij ons bekend is, ontvang je een e-mail om je wachtwoord opnieuw in te stellen.', { duration: 10000 });
      setIsForgotPassword(false);
      setIsLogin(true);
    } catch (error) {
      toast.error(isRateLimited(error) ? TOO_MANY_ATTEMPTS : 'Er ging iets mis. Probeer het later opnieuw.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const passResult = passwordSchema.safeParse(newPassword);
    if (!passResult.success) {
      toast.error(passResult.error.issues[0].message);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      toast.success('Wachtwoord succesvol gewijzigd!');
      
      // Clear the hash from URL to remove recovery tokens
      window.history.replaceState(null, '', window.location.pathname);
      
      // Navigate immediately - the user is already authenticated
      navigate('/');
    } catch (error) {
      toast.error(
        isAuthError(error) && error.code === 'weak_password' ? 'Kies een sterker wachtwoord.'
          : isAuthError(error) && error.code === 'same_password' ? 'Kies een ander wachtwoord dan je huidige.'
          : 'Wachtwoord wijzigen is niet gelukt. Vraag zo nodig een nieuwe link aan.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    if (isUpdatePassword) return 'Nieuw wachtwoord instellen';
    if (isForgotPassword) return 'Wachtwoord vergeten';
    return isLogin ? 'Inloggen' : 'Registreren';
  };

  const getDescription = () => {
    if (isUpdatePassword) return 'Voer je nieuwe wachtwoord in';
    if (isForgotPassword) return 'Voer je email in om je wachtwoord te resetten';
    return isLogin 
      ? 'Log in met je account om door te gaan' 
      : 'Maak een account aan om toegang te krijgen';
  };

  const getSubmitHandler = () => {
    if (isUpdatePassword) return handleUpdatePassword;
    if (isForgotPassword) return handleForgotPassword;
    return isLogin ? handleLogin : handleRegister;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-primary">
            {getTitle()}
          </CardTitle>
          <CardDescription>
            {getDescription()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={getSubmitHandler()} className="space-y-4">
            {isUpdatePassword ? (
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nieuw wachtwoord</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Minimaal 6 karakters"
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                
                {!isForgotPassword && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Wachtwoord</Label>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                    />
                  </div>
                )}
              </>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Bezig...' : (
                isUpdatePassword ? 'Wachtwoord wijzigen' :
                isForgotPassword ? 'Reset wachtwoord' : 
                (isLogin ? 'Inloggen' : 'Registreren')
              )}
            </Button>
          </form>

          <div className="mt-4 text-center space-y-2">
            {!isForgotPassword && !isUpdatePassword && (
              <>
                {isLogin && (
                  <Button
                    variant="link"
                    onClick={() => setIsForgotPassword(true)}
                    className="text-sm w-full"
                  >
                    Wachtwoord vergeten?
                  </Button>
                )}
                <Button
                  variant="link"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-sm"
                >
                  {isLogin 
                    ? 'Nog geen account? Registreer hier' 
                    : 'Al een account? Log hier in'
                  }
                </Button>
              </>
            )}
            
            {isForgotPassword && (
              <Button
                variant="link"
                onClick={() => {
                  setIsForgotPassword(false);
                  setIsLogin(true);
                }}
                className="text-sm"
              >
                Terug naar inloggen
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthPage;
