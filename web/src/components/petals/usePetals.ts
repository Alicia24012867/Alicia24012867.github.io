import { useEffect } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { clickPetals } from './click';

export function usePetals() {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    if (!calm) return clickPetals();
  }, [calm]);
}
