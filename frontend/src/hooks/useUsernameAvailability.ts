// screens/onboarding/hooks/useUsernameAvailability.ts
import {useEffect, useState} from 'react';
import axios from 'axios';
import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';

export type AvailabilityStatus =
  | 'idle'
  | 'invalid'
  | 'checking'
  | 'available'
  | 'taken'
  | 'error';

const REGEX = /^[a-z0-9@_]{3,}$/;

type UsernameCheckType = 'USERNAME' | 'COMPANY_USERNAME';

export function useUsernameAvailability(
  username: string,
  type: UsernameCheckType = 'USERNAME',
): AvailabilityStatus {
  const [status, setStatus] = useState<AvailabilityStatus>('idle');

  useEffect(() => {
    const value = username.trim().toLowerCase();
    if (!value) {
      setStatus('idle');
      return;
    }
    const maxLength = type === 'COMPANY_USERNAME' ? 100 : 150;
    if (!REGEX.test(value) || value.length > maxLength) {
      setStatus('invalid');
      return;
    }

    setStatus('checking');
    let active = true;
    const timeout = setTimeout(async () => {
      try {
        const response = await apiClient.post<{available: boolean}>(
          ENDPOINTS.securitySendCode,
          {
            target: value,
            type,
            check_only: true,
          },
        );
        if (active) setStatus(response.data.available ? 'available' : 'taken');
      } catch (error) {
        if (!active) return;
        setStatus(
          axios.isAxiosError(error) && error.response?.status === 400
            ? 'invalid'
            : 'error',
        );
      }
    }, 450);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [username, type]);

  return status;
}