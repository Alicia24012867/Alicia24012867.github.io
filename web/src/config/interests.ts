/**
 * What Alicia is exploring: a sentence for each on the page about Alicia; in the observatory, beside
 * the texts on it, a few more and where to go on.
 */
export const interests = [
  {
    id: 'hpc',
    name: 'High-performance computing',
    description:
      'From a single line of code to thousands of parallel threads, exploring how hardware and algorithms work together.',
    detail:
      'I am exploring high-performance numerical computing and GPU programming, with a focus on parallelism, data access, and performance. I start by understanding the workload, then learn how to make computing resources work together.',
    links: [
      {
        label: 'CUDA Programming Guide',
        url: 'https://docs.nvidia.com/cuda/cuda-programming-guide/',
      },
      { label: 'OpenMP resources', url: 'https://www.openmp.org/resources/' },
    ],
  },
  {
    id: 'science',
    name: 'Scientific computing',
    description:
      'Connecting equations to the real world, using algorithms to reveal patterns we cannot see.',
    detail:
      'I am interested in how mathematical models become computable problems, and how accuracy, stability, and computational cost shape the results.',
    links: [
      { label: 'Learn NumPy', url: 'https://numpy.org/learn/' },
      { label: 'SciPy documentation', url: 'https://docs.scipy.org/doc/scipy/' },
    ],
  },
  {
    id: 'ml',
    name: 'Machine learning',
    description:
      'Curious about the models, and the systems and infrastructure that make them work.',
    detail:
      'I am learning about ML systems and AI infrastructure: the computing, data, and runtime behind a model. I hope to connect this with high-performance computing to understand the whole system.',
    links: [
      { label: 'PyTorch tutorials', url: 'https://pytorch.org/tutorials/' },
      { label: 'Python documentation', url: 'https://docs.python.org/3/' },
    ],
  },
];
