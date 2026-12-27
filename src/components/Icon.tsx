const paths = {
  add: 'M10 4v12M4 10h12',
  check: 'm4.5 10.5 3.500 3.500 7.500-8',
  close: 'M5 5l10 10M15 5 5 15',
  copy: 'M7 7h9v9H7zM13 7V4H4v9h3',
  delete: 'M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10',
  mail: 'M3 5h14v10H3zM3.500 5.500 10 11l6.500-5.500',
  more: 'M5 10h.01M10 10h.01M15 10h.01',
  moon: 'M16 11.800A6.500 6.500 0 0 1 8.200 4 6.500 6.500 0 1 0 16 11.800Z',
  sun: 'M10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM10 2.500v1.500M10 16v1.500M2.500 10H4M16 10h1.500M4.700 4.700l1 1M14.300 14.300l1 1M15.300 4.700l-1 1M5.700 14.300l-1 1',
};

export const Icon = ({ name }: { name: keyof typeof paths }) => (
  <svg
    width="1em"
    height="1em"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth={name === 'more' ? 2.5 : 1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d={paths[name]} />
  </svg>
);
