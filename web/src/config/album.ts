import { shareBases, sharePath } from './sharing.mjs';

export const albumSlug = 'moments';
export const albumUrl = sharePath(shareBases.blog, albumSlug) + '#album';
