// screens/CompanyOnboardingScreen.tsx
import React, {useState, useCallback, useRef} from 'react';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useForm, FormProvider} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';

import {AuthStackParamList} from '@app-types/navigation';
import {useAuthStore} from '@store/authStore';
import {useBrandingStore} from '@store/brandingStore';
import {apiClient, extractErrorMessage} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';

import {OnboardingLayout} from '../Onboarding/OnboardingLayout';
import {StepPersonalInfo} from '../Onboarding/StepPersonalInfo';
import {StepUsername} from '../Onboarding/StepUsername';
import {StepEmail} from '@screens/Onboarding/StepEmail';
import {StepEmailVerify} from '@screens/Onboarding/StepEmailVerify';
import {StepPassword} from '@screens/Onboarding/StepPassword';
import {StepCompanyIdentity} from '@screens/Onboarding/StepCompanyIdentity';
import {StepCompanyLocation} from '@screens/Onboarding/StepCompanyLocation';
import {StepCompanyDetails} from '@screens/Onboarding/StepCompanyDetails';
import {StepWarehouse} from '@screens/Onboarding/StepWarehouse';
import {StepReview} from '@screens/Onboarding/StepReview';

const usernameRegex = /^[a-z0-9@_]+$/;

const schema = z.object({
  first_name: z.string().trim().min(1, 'Le prénom est requis').max(150, '150 caractères maximum'),
  last_name: z.string().trim().min(1, 'Le nom est requis').max(150, '150 caractères maximum'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Nom d'utilisateur d'au moins 3 caractères")
    .max(150, '150 caractères maximum')
    .regex(usernameRegex, 'Minuscules, chiffres, @ et _ uniquement'),
  email: z.string().trim().toLowerCase().email('Adresse e-mail valide requise'),
  password: z.string().min(6, 'Mot de passe de 6 caractères minimum'),
  company_name: z.string().trim().min(2, "Le nom de l'entreprise est requis").max(160, '160 caractères maximum'),
  company_username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Identifiant d'au moins 3 caractères")
    .max(100, '100 caractères maximum')
    .regex(usernameRegex, 'Minuscules, chiffres, @ et _ uniquement')
    .optional()
    .or(z.literal('')),
  country: z.string().refine(value => ['KM', 'FR', 'MA'].includes(value), 'Choisissez un pays pris en charge'),
  city: z.string().trim().min(1, 'Sélectionnez une ville').max(120, '120 caractères maximum'),
  region: z.string().trim().min(1, 'La région ou commune est requise').max(120, '120 caractères maximum'),
  island: z.string().trim().max(100, '100 caractères maximum').optional(),
  sector: z.string().trim().max(120, '120 caractères maximum').optional(),
  storefront_description: z
    .string()
    .trim()
    .min(10, 'La description doit contenir au moins 10 caractères')
    .max(500, '500 caractères maximum'),
  contact_phone: z.string().trim().max(30, '30 caractères maximum').optional(),
  contact_email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Adresse e-mail invalide')
    .or(z.literal(''))
    .optional(),
  address: z.string().trim().max(500, '500 caractères maximum').optional(),
  website: z
    .string()
    .trim()
    .max(255, '255 caractères maximum')
    .url('URL invalide (ex : https://exemple.com)')
    .or(z.literal(''))
    .optional(),
  warehouse_name: z.string().trim().min(2, "Le nom de l'entrepôt est requis").max(120, '120 caractères maximum'),
});

export type OnboardingFormData = z.infer<typeof schema>;

// Définition des étapes : chaque étape = 1 écran dédié
type StepId =
  | 'personal'
  | 'username'
  | 'email'
  | 'email_verify'
  | 'password'
  | 'company_identity'
  | 'company_location'
  | 'company_details'
  | 'warehouse'
  | 'review';

interface StepConfig {
  id: StepId;
  title: string;
  subtitle: string;
  fields: (keyof OnboardingFormData)[];
  canGoBack: boolean;
}

const STEPS: StepConfig[] = [
  {
    id: 'personal',
    title: 'Comment vous appelez-vous ?',
    subtitle: 'Ces informations apparaîtront sur vos documents professionnels.',
    fields: ['first_name', 'last_name'],
    canGoBack: true,
  },
  {
    id: 'username',
    title: "Choisissez votre nom d'utilisateur",
    subtitle: 'Il sera unique et vous servira à vous connecter.',
    fields: ['username'],
    canGoBack: true,
  },
  {
    id: 'email',
    title: 'Votre adresse e-mail',
    subtitle: 'Nous y enverrons un code de vérification sécurisé.',
    fields: ['email'],
    canGoBack: true,
  },
  {
    id: 'email_verify',
    title: 'Vérifions votre e-mail',
    subtitle: 'Entrez le code à 6 chiffres que nous venons d\u2019envoyer.',
    fields: [],
    canGoBack: true,
  },
  {
    id: 'password',
    title: 'Sécurisez votre compte',
    subtitle: 'Choisissez un mot de passe fort pour protéger votre entreprise.',
    fields: ['password'],
    canGoBack: true,
  },
  {
    id: 'company_identity',
    title: 'Votre entreprise',
    subtitle: 'Raison sociale et identité de marque.',
    fields: ['company_name', 'company_username'],
    canGoBack: true,
  },
  {
    id: 'company_location',
    title: 'Où se trouve votre entreprise ?',
    subtitle: 'Choisissez le pays, puis recherchez votre ville ou région.',
    fields: ['country', 'city', 'region'],
    canGoBack: true,
  },
  {
    id: 'company_details',
    title: 'Présentez votre activité',
    subtitle: 'Ces informations seront visibles par vos clients.',
    fields: [
      'storefront_description',
      'sector',
      'contact_phone',
      'contact_email',
      'address',
      'website',
    ],
    canGoBack: true,
  },
  {
    id: 'warehouse',
    title: 'Votre premier entrepôt',
    subtitle: 'Configurez votre dépôt de stockage initial.',
    fields: ['warehouse_name'],
    canGoBack: true,
  },
  {
    id: 'review',
    title: 'Tout est prêt',
    subtitle: 'Vérifiez vos informations avant de créer votre espace.',
    fields: [],
    canGoBack: true,
  },
];

export function CompanyOnboardingScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList, 'CompanyOnboarding'>>();
  const {registerCompany, isSubmitting, error, clearError} = useAuthStore();
  const setBranding = useBrandingStore(s => s.setBranding);
  const markConfigured = useBrandingStore(s => s.markConfigured);

  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [stepError, setStepError] = useState<string | null>(null);
  const [companyLogoUri, setCompanyLogoUri] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [stepLoading, setStepLoading] = useState(false);
  const stepLoadingRef = useRef(false);

  const currentStep = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;
  const methods = useForm<OnboardingFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: '',
      last_name: '',
      username: '',
      email: '',
      password: '',
      company_name: '',
      company_username: '',
      country: '',
      city: '',
      region: '',
      island: '',
      sector: '',
      storefront_description: '',
      contact_phone: '',
      contact_email: '',
      address: '',
      website: '',
      warehouse_name: 'Entrepôt Central',
    },
    mode: 'onChange',
  });

  const {trigger, getValues, handleSubmit, watch} = methods;
  const currentEmail = watch('email').trim().toLowerCase();
  const emailVerified = !!currentEmail && verifiedEmail === currentEmail;

  const goNext = useCallback(async () => {
    if (stepLoadingRef.current || isSubmitting) return;
    stepLoadingRef.current = true;
    setStepLoading(true);
    setStepError(null);
    clearError();

    try {
      // Validation des champs de l'étape courante
      if (currentStep.fields.length > 0) {
        const valid = await trigger(currentStep.fields);
        if (!valid) return;
      }

      // Contrôles spécifiques par étape
      if (currentStep.id === 'username') {
        const ok = await checkUsernameAvailability(getValues('username'));
        if (!ok) return;
      }

      if (currentStep.id === 'email') {
        const ok = await checkEmailAndSendCode(getValues('email'));
        if (!ok) return;
      }

      if (currentStep.id === 'company_identity') {
        const companyUsername = getValues('company_username')?.trim();
        if (companyUsername) {
          const ok = await checkCompanyUsernameAvailability(companyUsername);
          if (!ok) return;
        }
      }

      if (currentStep.id === 'email_verify' && !emailVerified) {
        setStepError('Veuillez valider le code avant de continuer.');
        return;
      }

      setDirection('forward');
      setStepIndex(i => Math.min(i + 1, STEPS.length - 1));
    } finally {
      stepLoadingRef.current = false;
      setStepLoading(false);
    }
  }, [currentStep, trigger, getValues, emailVerified, clearError, isSubmitting]);

  const goBack = useCallback(() => {
    setStepError(null);
    clearError();
    if (stepIndex === 0) {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('Login');
      }
      return;
    }
    setDirection('backward');
    setStepIndex(i => i - 1);
  }, [clearError, navigation, stepIndex]);

  const checkUsernameAvailability = async (username: string) => {
    try {
      const response = await apiClient.post<{available: boolean; message?: string}>(
        ENDPOINTS.securitySendCode,
        {
          target: username.trim().toLowerCase(),
          type: 'USERNAME',
          check_only: true,
        },
      );
      if (!response.data.available) {
        setStepError(response.data.message || "Ce nom d'utilisateur est déjà pris.");
        return false;
      }
      return true;
    } catch (err) {
      setStepError(extractErrorMessage(err, "Ce nom d'utilisateur est déjà pris."));
      return false;
    }
  };

  const checkEmailAndSendCode = async (email: string) => {
    try {
      const response = await apiClient.post<{available: boolean; message?: string}>(
        ENDPOINTS.securitySendCode,
        {
        target: email.trim().toLowerCase(),
        type: 'EMAIL',
        check_only: true,
        },
      );
      if (!response.data.available) {
        setStepError(response.data.message || 'Cette adresse e-mail est déjà utilisée.');
        return false;
      }
      await apiClient.post(ENDPOINTS.securitySendCode, {
        target: email.trim().toLowerCase(),
        type: 'EMAIL',
      });
      return true;
    } catch (err) {
      setStepError(
        extractErrorMessage(err, 'Cette adresse e-mail est déjà utilisée ou invalide.'),
      );
      return false;
    }
  };

  const checkCompanyUsernameAvailability = async (username: string) => {
    try {
      const response = await apiClient.post<{available: boolean; message?: string}>(
        ENDPOINTS.securitySendCode,
        {
          target: username.trim().toLowerCase(),
          type: 'COMPANY_USERNAME',
          check_only: true,
        },
      );
      if (!response.data.available) {
        setStepError(response.data.message || "Cet identifiant d'entreprise est déjà utilisé.");
        return false;
      }
      return true;
    } catch (err) {
      setStepError(
        extractErrorMessage(err, "Impossible de vérifier l'identifiant de l'entreprise."),
      );
      return false;
    }
  };

  const onSubmit = async (values: OnboardingFormData) => {
    setStepError(null);
    clearError();

    if (!emailVerified) {
      setStepError('Veuillez valider votre adresse e-mail avant de créer votre entreprise.');
      return;
    }

    const ok = await registerCompany({
      company_name: values.company_name.trim(),
      company_username: values.company_username?.trim().toLowerCase() || undefined,
      country: values.country,
      city: values.city.trim(),
      region: values.region.trim(),
      island: values.island?.trim() || '',
      username: values.username.trim().toLowerCase(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      contact_phone: values.contact_phone?.trim() || '',
      contact_email: values.contact_email?.trim() || '',
      sector: values.sector?.trim() || '',
      storefront_description: values.storefront_description?.trim() || '',
      address: values.address?.trim() || '',
      website: values.website?.trim() || '',
      warehouse_name: values.warehouse_name.trim(),
      ...(companyLogoUri ? {logo_uri: companyLogoUri} : {}),
    });

    if (ok) {
      setBranding({companyName: values.company_name.trim(), logoUri: companyLogoUri});
      markConfigured();
    }
  };

  const renderStep = () => {
    switch (currentStep.id) {
      case 'personal':
        return <StepPersonalInfo />;
      case 'username':
        return <StepUsername />;
      case 'email':
        return <StepEmail />;
      case 'email_verify':
        return (
          <StepEmailVerify
            key={currentEmail}
            email={currentEmail}
            onVerified={() => setVerifiedEmail(currentEmail)}
            verified={emailVerified}
          />
        );
      case 'password':
        return <StepPassword />;
      case 'company_identity':
        return (
          <StepCompanyIdentity
            logoUri={companyLogoUri}
            onPickLogo={setCompanyLogoUri}
          />
        );
      case 'company_location':
        return <StepCompanyLocation />;
      case 'company_details':
        return <StepCompanyDetails />;
      case 'warehouse':
        return <StepWarehouse />;
      case 'review':
        return <StepReview logoUri={companyLogoUri} emailVerified={emailVerified} />;
    }
  };

  return (
    <FormProvider {...methods}>
      <OnboardingLayout
        stepIndex={stepIndex}
        title={currentStep.title}
        subtitle={currentStep.subtitle}
        direction={direction}
        canGoBack={currentStep.canGoBack}
        onBack={goBack}
        onNext={isLast ? handleSubmit(onSubmit) : goNext}
        nextLabel={isLast ? 'Créer mon entreprise' : 'Continuer'}
        nextLoading={isLast ? isSubmitting : stepLoading}
        nextDisabled={isLast && !emailVerified}
        error={error || stepError}
      >
        {renderStep()}
      </OnboardingLayout>
    </FormProvider>
  );
}