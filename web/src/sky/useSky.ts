import { useSyncExternalStore } from 'react';
import { follow, skyMinute, skyTime } from './clock';

/** The time, new with each minute. */
export const useNow = () => useSyncExternalStore(follow, () => skyTime().now);

/** The minute of the day in the sky, that of the clock. While a day goes by, every tenth is told. */
export const useSkyMinute = () => useSyncExternalStore(follow, skyMinute);
