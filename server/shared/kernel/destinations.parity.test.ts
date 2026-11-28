import { describe, expect, it } from 'vitest';
import { DESTINATIONS as FRONTEND } from '../../../src/domain/guide/data/destinations';
import { DESTINATIONS as BACKEND } from './destinations';

describe('paridade dos destinos frontend × backend (D37)', () => {
  it('mesmos slugs e nomes, na mesma ordem', () => {
    expect(FRONTEND.map(({ slug, name }) => ({ slug, name }))).toEqual([...BACKEND]);
  });
});
