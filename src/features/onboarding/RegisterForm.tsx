/**
 * Acceso por correo: comprueba si existe → inicio de sesión o registro.
 */

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { HabeasDataModal } from './HabeasDataModal';
import { checkEmail, login, register } from '@/lib/api';
import { useSessionStore } from '@/store/sessionStore';
import { cn } from '@/lib/utils';

const emailSchema = z.object({
  email: z.string().min(1, 'El correo es obligatorio').email('Ingresa un correo válido'),
});

const registerSchema = z.object({
  nombre: z
    .string()
    .min(2, 'Mínimo 2 caracteres')
    .max(80, 'Máximo 80 caracteres')
    .regex(/^[A-Za-záéíóúÁÉÍÓÚüÜñÑ' -]+$/, 'Solo letras y espacios'),
  apellido: z
    .string()
    .min(2, 'Mínimo 2 caracteres')
    .max(80, 'Máximo 80 caracteres')
    .regex(/^[A-Za-záéíóúÁÉÍÓÚüÜñÑ' -]+$/, 'Solo letras y espacios'),
  acepta_habeas_data: z.literal(true, {
    errorMap: () => ({
      message: 'Debes aceptar la política de tratamiento de datos para continuar.',
    }),
  }),
});

type EmailFormData = z.infer<typeof emailSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

type Step = 'email' | 'login' | 'register';

interface RegisterFormProps {
  onSuccess: (isNew: boolean) => void;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ onSuccess }) => {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [habeasModalOpen, setHabeasModalOpen] = useState(false);
  const setSession = useSessionStore((s) => s.setSession);

  const emailForm = useForm<EmailFormData>({
    resolver: zodResolver(emailSchema),
    mode: 'onChange',
  });

  const regForm = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    mode: 'onChange',
  });

  const aceptaHabeas = regForm.watch('acepta_habeas_data');

  const finishSession = (response: {
    is_new: boolean;
    user_id: string;
    email: string;
    nombre: string;
    ultimo_libro: string | null;
  }) => {
    setSession({
      email: response.email,
      userId: response.user_id,
      nombre: response.nombre,
      isNew: response.is_new,
      ultimoLibro: response.ultimo_libro,
    });
    onSuccess(response.is_new);
  };

  const onEmailSubmit = async (data: EmailFormData) => {
    setIsLoading(true);
    setServerError(null);
    try {
      const result = await checkEmail(data.email);
      setEmail(result.email);
      setStep(result.exists ? 'login' : 'register');
    } catch {
      setServerError('No pudimos verificar el correo. Intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  const onLogin = async () => {
    setIsLoading(true);
    setServerError(null);
    try {
      const response = await login(email);
      finishSession(response);
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'No pudimos iniciar sesión.';
      setServerError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const onRegisterSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);
    setServerError(null);
    try {
      const response = await register({
        email,
        nombre: data.nombre,
        apellido: data.apellido,
        acepta_habeas_data: true,
      });
      finishSession(response);
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'No pudimos crear tu cuenta.';
      setServerError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const goBack = () => {
    setServerError(null);
    setStep('email');
    regForm.reset();
  };

  return (
    <>
      {step === 'email' && (
        <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-5" noValidate>
          <p className="text-sm text-ink-muted leading-relaxed">
            Ingresa tu correo. Si ya tienes carné digital, iniciarás sesión; si no, te guiamos al
            registro.
          </p>
          <FormField label="Correo electrónico" htmlFor="email" error={emailForm.formState.errors.email?.message}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="ejemplo@correo.com"
              className={cn(inputClass, emailForm.formState.errors.email && inputErrorClass)}
              {...emailForm.register('email')}
            />
          </FormField>
          {serverError && <Alert>{serverError}</Alert>}
          <SubmitButton
            loading={isLoading}
            disabled={!emailForm.formState.isValid || isLoading}
            label="Continuar"
          />
        </form>
      )}

      {step === 'login' && (
        <div className="space-y-5">
          <p className="text-sm text-ink-muted">
            Encontramos una cuenta con{' '}
            <strong className="text-ink font-medium">{email}</strong>. Pulsa para entrar y retomar
            tus conversaciones.
          </p>
          {serverError && <Alert>{serverError}</Alert>}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onLogin}
              disabled={isLoading}
              className={primaryBtnClass}
            >
              {isLoading ? 'Entrando...' : 'Iniciar sesión'}
            </button>
            <button type="button" onClick={goBack} className={ghostBtnClass}>
              Usar otro correo
            </button>
          </div>
        </div>
      )}

      {step === 'register' && (
        <form onSubmit={regForm.handleSubmit(onRegisterSubmit)} className="space-y-5" noValidate>
          <p className="text-sm text-ink-muted">
            Correo nuevo: <strong className="text-ink">{email}</strong>. Completa tus datos para
            crear tu carné.
          </p>
          <motion.button
            type="button"
            className="text-xs text-terracota underline"
            onClick={goBack}
          >
            Cambiar correo
          </motion.button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Nombre" htmlFor="nombre" error={regForm.formState.errors.nombre?.message}>
              <input
                id="nombre"
                type="text"
                autoComplete="given-name"
                className={cn(inputClass, regForm.formState.errors.nombre && inputErrorClass)}
                {...regForm.register('nombre')}
              />
            </FormField>
            <FormField label="Apellido" htmlFor="apellido" error={regForm.formState.errors.apellido?.message}>
              <input
                id="apellido"
                type="text"
                autoComplete="family-name"
                className={cn(inputClass, regForm.formState.errors.apellido && inputErrorClass)}
                {...regForm.register('apellido')}
              />
            </FormField>
          </div>
          <div className="border border-ink-light/20 rounded-xl p-4 bg-paper-dark/40">
            <div className="flex items-start gap-3">
              <input
                id="acepta_habeas_data"
                type="checkbox"
                className="mt-0.5 w-4 h-4 accent-terracota cursor-pointer flex-shrink-0"
                checked={aceptaHabeas === true}
                onChange={(e) => {
                  if (e.target.checked) {
                    regForm.setValue('acepta_habeas_data', true, { shouldValidate: true });
                  } else {
                    // @ts-expect-error – inválido a propósito para zod
                    regForm.setValue('acepta_habeas_data', false, { shouldValidate: true });
                  }
                }}
              />
              <label htmlFor="acepta_habeas_data" className="text-sm text-ink-soft cursor-pointer leading-relaxed">
                Autorizo el tratamiento de mis datos conforme a la{' '}
                <strong className="text-ink font-medium">Ley 1581 de 2012</strong>.{' '}
                <button
                  type="button"
                  onClick={() => setHabeasModalOpen(true)}
                  className="text-terracota underline underline-offset-2"
                >
                  Ver más
                </button>
              </label>
            </div>
            {regForm.formState.errors.acepta_habeas_data && (
              <p className="mt-1.5 text-xs text-terracota">{regForm.formState.errors.acepta_habeas_data.message}</p>
            )}
          </div>
          {serverError && <Alert>{serverError}</Alert>}
          <SubmitButton
            loading={isLoading}
            disabled={!regForm.formState.isValid || isLoading}
            label="Crear mi carné"
          />
        </form>
      )}

      <HabeasDataModal
        isOpen={habeasModalOpen}
        onClose={() => setHabeasModalOpen(false)}
        onAccept={() => {
          regForm.setValue('acepta_habeas_data', true, { shouldValidate: true });
          setHabeasModalOpen(false);
        }}
      />
    </>
  );
};

const inputClass = cn(
  'w-full px-3.5 py-2.5 text-base sm:text-sm bg-white dark:bg-paper-dark border border-ink-light/30 rounded-lg',
  'text-ink placeholder:text-ink-muted/60',
  'focus:outline-none focus:border-terracota focus:ring-1 focus:ring-terracota/30',
);

const inputErrorClass = 'border-terracota/60';
const primaryBtnClass = cn(
  'w-full py-3 px-6 rounded-xl font-medium text-sm bg-ink text-paper hover:bg-ink-soft transition-colors',
);
const ghostBtnClass = 'text-sm text-ink-muted hover:text-ink py-2';

const Alert: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.p
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    role="alert"
    className="text-sm text-terracota bg-terracota/5 border border-terracota/20 rounded-lg px-3 py-2"
  >
    {children}
  </motion.p>
);

const SubmitButton: React.FC<{ loading: boolean; disabled: boolean; label: string }> = ({
  loading,
  disabled,
  label,
}) => (
  <button
    type="submit"
    disabled={disabled}
    className={cn(
      primaryBtnClass,
      disabled && 'bg-ink-light/40 text-ink-muted cursor-not-allowed hover:bg-ink-light/40',
    )}
    aria-busy={loading}
  >
    {loading ? 'Un momento...' : label}
  </button>
);

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}

const FormField: React.FC<FormFieldProps> = ({ label, htmlFor, error, children }) => (
  <div className="space-y-1.5">
    <label htmlFor={htmlFor} className="block text-xs font-medium text-ink-soft uppercase tracking-wider">
      {label}
    </label>
    {children}
    {error && (
      <p role="alert" className="text-xs text-terracota font-medium">
        {error}
      </p>
    )}
  </div>
);