import guide from '@alpzen/react-components/llms.txt?raw';

/** The guide for AI tools, from the installed version of the library. */
export const GET = () =>
  new Response(guide, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
