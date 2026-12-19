import { createContext, useContext, type MutableRefObject } from 'react';

export const VelocityContext = createContext<MutableRefObject<number>>({ current: 0 });

export function useLenisVelocity(): MutableRefObject<number> {
  return useContext(VelocityContext);
}
