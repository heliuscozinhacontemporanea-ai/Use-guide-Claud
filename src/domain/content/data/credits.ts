import interLicense from '../../../assets/fonts/Inter-OFL.txt?raw';
import outfitLicense from '../../../assets/fonts/Outfit-OFL.txt?raw';
import type { ThirdPartyCredit } from '../types/content';

/** Autoria de trabalhos de terceiros usados no app, como pede a licença de cada um. */
export const CREDITS: ThirdPartyCredit[] = [
  {
    id: 'hamster',
    workKey: 'appAbout.hamsterWork',
    author: 'Nawsome',
    source: 'Uiverse.io',
    url: 'https://uiverse.io',
    license: 'MIT',
    text: `MIT License

Copyright (c) Nawsome (Uiverse.io)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
  },
  // Fontes servidas pelo app (src/assets/fonts): a OFL pede a licença junto de cada cópia distribuída.
  {
    id: 'inter',
    workKey: 'appAbout.interFontWork',
    author: 'The Inter Project Authors',
    source: 'GitHub',
    url: 'https://github.com/rsms/inter',
    license: 'OFL-1.1',
    text: interLicense.trim(),
  },
  {
    id: 'outfit',
    workKey: 'appAbout.outfitFontWork',
    author: 'The Outfit Project Authors',
    source: 'GitHub',
    url: 'https://github.com/Outfitio/Outfit-Fonts',
    license: 'OFL-1.1',
    text: outfitLicense.trim(),
  },
  // Fotos padrão dos destinos (D37 item 16), da Wikimedia Commons; o admin pode trocar por outra.
  {
    id: 'photo-jericoacoara',
    workKey: 'appAbout.photoJericoacoaraWork',
    author: 'Rosanetur from Rio de Janeiro, Brazil',
    source: 'Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/File:Pedra_Furada_de_Jericoacoara_-_Cear%C3%A1.jpg',
    license: 'CC BY 2.0',
    text: '"Pedra Furada de Jericoacoara - Ceará", de Rosanetur, licença CC BY 2.0 (https://creativecommons.org/licenses/by/2.0/). Reduzida e convertida para WebP.',
  },
  {
    id: 'photo-prea',
    workKey: 'appAbout.photoPreaWork',
    author: 'Fabiobarros',
    source: 'Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/File:Praia_do_prea_-_cruz_-_ceara.jpg',
    license: 'CC BY-SA 4.0',
    text: '"Praia do prea - cruz - ceara", de Fabiobarros, licença CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Reduzida e convertida para WebP; a cópia segue a mesma licença.',
  },
  {
    id: 'photo-barrinha',
    workKey: 'appAbout.photoBarrinhaWork',
    author: 'Helio Bastos Salmon',
    source: 'Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/File:16_-_Praia_da_Barrinha-Pescadores-Jericoacoara,Ce_Helio_Bastos_Salmon130722.jpg',
    license: 'CC BY-SA 4.0',
    text: '"16 - Praia da Barrinha-Pescadores-Jericoacoara,Ce", de Helio Bastos Salmon, licença CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Reduzida e convertida para WebP; a cópia segue a mesma licença.',
  },
];
