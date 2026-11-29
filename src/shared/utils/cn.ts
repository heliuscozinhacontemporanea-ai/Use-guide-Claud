import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// A escala de texto do DESIGN.md (P3) são tamanhos, não cores: sem isso, `text-caption` some ao lado de
// `text-success` (o tailwind-merge acha que as duas são cor).
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        { text: ['display', 'heading', 'title', 'body', 'control', 'meta', 'caption'] },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
