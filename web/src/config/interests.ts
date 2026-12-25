/**
 * What Alicia is exploring: a sentence for each on the page about Alicia; in the observatory, beside
 * the texts on it, a few more and where to go on.
 */
export const interests = [
  {
    id: 'hpc',
    name: 'High-performance computing',
    description: 'How algorithms meet hardware — parallelism, memory movement, and GPU execution.',
    detail:
      'GPU programming and parallel workloads: memory hierarchy, concurrency, and mapping numerical work cleanly onto hardware.',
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
      'Turning physical equations into stable, accurate simulations, from circuit solvers up.',
    detail:
      'How mathematical models become working solvers — numerical stability, time-stepping, accuracy, and computational cost.',
    links: [
      { label: 'Learn NumPy', url: 'https://numpy.org/learn/' },
      { label: 'SciPy documentation', url: 'https://docs.scipy.org/doc/scipy/' },
    ],
  },
  {
    id: 'ml',
    name: 'Machine learning',
    description:
      'The systems and compute behind modern models, and how they meet parallel hardware.',
    detail:
      'ML systems and AI infrastructure: the compute kernels, data flow, and runtime beneath a model, bridged with high-performance computing.',
    links: [
      { label: 'PyTorch tutorials', url: 'https://pytorch.org/tutorials/' },
      { label: 'Python documentation', url: 'https://docs.python.org/3/' },
    ],
  },
];
