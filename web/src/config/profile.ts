// Edit the homepage's personal information here.

/** A place where Alicia has worked. */
export interface Job {
  /** 'Jul–Sep 2026', or '2026–now'. */
  period: string;
  place: string;
  url?: string;
  role: string;
  /** What it was about, in a few words. */
  work?: string;
}

export const profile = {
  name: 'Alicia',
  github: 'https://github.com/Alicia24012867',
  handle: '@Alicia24012867',
  email: 'alicia24012867@gmail.com',
  intro: 'A student of numerical and parallel computing.',
  /** What it is all about, in the one sentence that the homepage has for it. */
  interests:
    'Learning numerical and parallel computing properly, from a circuit simulator’s time steps to a processor’s pipeline.',
  /** And how, on the page about Alicia. */
  approach:
    'I prefer sitting with a problem until I truly understand it, then writing down what stays clear.',
  skills: ['C / C++', 'CUDA', 'Python'],
  education: [
    {
      period: '2024–2028',
      school: 'Tsinghua University',
      url: 'https://www.tsinghua.edu.cn/en/',
      degree: 'Bachelor of Science / Engineering',
    },
  ],
  /** The latest first. The page about Alicia has no Experience until there is one. */
  experience: [] as Job[],
};
