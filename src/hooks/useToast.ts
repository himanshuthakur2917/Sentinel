'use client';

import { useToastStore, ToastType } from '@/store/toastStore';

interface ToastOptions {
  title: string;
  description?: string;
  duration?: number;
}

export const useToast = () => {
  const addToast = useToastStore((state) => state.addToast);

  const toast = {
    success: ({ title, description, duration }: ToastOptions) => {
      addToast({
        title,
        description,
        type: 'success',
        duration,
      });
    },
    
    error: ({ title, description, duration }: ToastOptions) => {
      addToast({
        title,
        description,
        type: 'error',
        duration,
      });
    },
    
    info: ({ title, description, duration }: ToastOptions) => {
      addToast({
        title,
        description,
        type: 'info',
        duration,
      });
    },
    
    warning: ({ title, description, duration }: ToastOptions) => {
      addToast({
        title,
        description,
        type: 'warning',
        duration,
      });
    },
    
    custom: (options: ToastOptions & { type: ToastType }) => {
      addToast(options);
    },
  };

  return toast;
};
