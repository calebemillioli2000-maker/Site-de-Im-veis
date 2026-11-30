import React, { useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { AlertCircle, ArrowLeft, CheckCircle2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { auth } from '../lib/firebase';
import { checkIsAdminUser, recordAuditLog } from '../services/firestoreService';

interface AdminLoginPageProps {
  onBackToSite: () => void;
  onAuthenticated: () => void;
  initialUnauthorizedEmail?: string | null;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onBackToSite,
  onAuthenticated,
  initialUnauthorizedEmail,
}) => {
  const [emailInput, setEmailInput] = useState('');
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    initialUnauthorizedEmail
      ? `A conta "${initialUnauthorizedEmail}" não possui permissão administrativa.`
      : null,
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [unverifiedUser, setUnverifiedUser] = useState<User | null>(null);

  const finalizeSignIn = async (user: User) => {
    if (!user.emailVerified) {
      setUnverifiedUser(user);
      setErrorMsg(
        'Seu e-mail ainda não foi verificado. Envie e confirme o link de verificação para acessar o painel.',
      );
      return;
    }

    const isAdmin = await checkIsAdminUser(user);
    if (!isAdmin) {
      await signOut(auth);
      setErrorMsg(
        `A conta ${user.email ?? ''} não está autorizada para acessar o Millioli Imóveis Admin.`,
      );
      return;
    }

    setUnverifiedUser(null);
    await recordAuditLog(
      user,
      'admin_login',
      'auth',
      `Acesso administrativo realizado por ${user.email}`,
    ).catch(() => undefined);
    onAuthenticated();
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      await setPersistence(
        auth,
        rememberSession ? browserLocalPersistence : browserSessionPersistence,
      );
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      await finalizeSignIn(result.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Janela de login fechada antes da conclusão.');
      } else {
        setErrorMsg('Não foi possível autenticar com o Google. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmedEmail = emailInput.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Informe o e-mail administrativo cadastrado (ex.: millioli.imoveis.consultoria@outlook.com).');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Informe sua senha administrativa.');
      return;
    }

    setLoading(true);
    try {
      await setPersistence(
        auth,
        rememberSession ? browserLocalPersistence : browserSessionPersistence,
      );
      const result = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      await finalizeSignIn(result.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'O login por e-mail/senha ainda não está habilitado no Console do Firebase. Utilize "Entrar com Google" ou ative o provedor E-mail/Senha no Firebase Authentication.',
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setErrorMsg('E-mail ou senha inválidos. Verifique os dados ou use "Recuperar senha".');
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg('Muitas tentativas seguidas. Aguarde alguns instantes antes de tentar novamente.');
      } else {
        setErrorMsg('Erro ao realizar autenticação. Verifique seus dados.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const targetEmail = emailInput.trim() || 'millioli.imoveis.consultoria@outlook.com';
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      setInfoMsg(
        `Se o e-mail ${targetEmail} estiver cadastrado no login por senha do Firebase, um link de redefinição foi enviado.`,
      );
    } catch {
      setErrorMsg(
        'Não foi possível enviar o e-mail de recuperação. Confirme se o provedor E-mail/Senha está ativo no Firebase.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendVerification = async () => {
    if (!unverifiedUser) return;
    setLoading(true);
    try {
      await sendEmailVerification(unverifiedUser);
      setInfoMsg('E-mail de verificação enviado! Confirme o link na sua caixa de entrada e entre novamente.');
    } catch {
      setErrorMsg('Falha ao enviar o e-mail de verificação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F2] flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto my-auto space-y-6">
        <button
          type="button"
          onClick={onBackToSite}
          className="min-h-[40px] inline-flex items-center gap-2 text-sm font-semibold text-[#3F1C20] hover:text-[#6A1424] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Voltar para o site público</span>
        </button>

        <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <img
              src="/assets/millioli-emblem.png"
              alt="Emblema Millioli Imóveis"
              width={56}
              height={56}
              className="w-14 h-14 object-contain"
            />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#3F1C20]">
                Millioli Imóveis Admin
              </h1>
              <p className="text-xs sm:text-sm text-[#6E5451] mt-1">
                Acesso restrito para administração de imóveis, contatos e configurações.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#941529]/10 border border-[#941529]/30 text-xs sm:text-sm text-[#520D1A]"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#941529]" aria-hidden="true" />
              <div className="space-y-2">
                <p>{errorMsg}</p>
                {unverifiedUser && (
                  <button
                    type="button"
                    onClick={handleSendVerification}
                    disabled={loading}
                    className="underline font-semibold text-[#6A1424]"
                  >
                    Reenviar e-mail de verificação
                  </button>
                )}
              </div>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#F7F5F2] border border-[#6A1424]/25 text-xs sm:text-sm text-[#3F1C20]"
            >
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#6A1424]" aria-hidden="true" />
              <p>{infoMsg}</p>
            </div>
          )}

          {/* Primary Instant Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="min-h-[48px] w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] disabled:opacity-60 rounded-md transition-colors"
          >
            <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{loading ? 'Autenticando...' : 'Entrar com conta Google autorizada'}</span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#E4DDD8]" />
            <span className="px-3 text-xs text-[#6E5451]">ou acesso com e-mail e senha</span>
            <div className="flex-grow border-t border-[#E4DDD8]" />
          </div>

          <form onSubmit={handleEmailPasswordLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
              >
                E-mail administrativo
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#6E5451] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="millioli.imoveis.consultoria@outlook.com"
                  className="w-full min-h-[44px] pl-10 pr-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-[#3F1C20] focus:outline-none focus:border-[#6A1424]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
              >
                Senha
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#6E5451] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] pl-10 pr-3 py-2 text-sm bg-[#F7F5F2] border border-[#E4DDD8] rounded-md text-[#3F1C20] focus:outline-none focus:border-[#6A1424]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-2 text-[#3F1C20] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="accent-[#6A1424] w-4 h-4"
                />
                <span>Manter sessão conectada</span>
              </label>

              <button
                type="button"
                onClick={handlePasswordReset}
                disabled={loading}
                className="font-semibold text-[#6A1424] hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full px-4 py-2.5 text-sm font-semibold text-[#3F1C20] bg-[#F7F5F2] hover:bg-[#F1ECE8] border border-[#E4DDD8] disabled:opacity-60 rounded-md transition-colors"
            >
              Entrar com e-mail e senha
            </button>
          </form>

          <p className="text-[11px] text-center text-[#6E5451] pt-2 border-t border-[#E4DDD8]">
            Cadastro público de administradores desativado. Acesso exclusivo à equipe autorizada.
          </p>
        </div>
      </div>
    </div>
  );
};
