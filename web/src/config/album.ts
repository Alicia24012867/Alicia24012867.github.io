import { shareBases, sharePath } from './sharing.mjs';

export const albumSlug = 'moments';
export const albumPath = sharePath(shareBases.blog, albumSlug);
export const albumUrl = albumPath + '#album';
export const isAlbumHash = (hash: string) => /^#album(?:\/[\w-]+)?$/.test(hash);
