import { describe, expect, it } from 'vitest';
import { personStructuredData } from './person';

describe('structured data of the About page', () => {
  it('points to the page of its own language', () => {
    expect(personStructuredData('en', 'About', '/p.jpg').url).toBe('https://aleromano.com');
    expect(personStructuredData('it', 'Chi sono', '/p.jpg').url).toBe('https://aleromano.com/it');
  });

  it('turns the portrait path into an absolute address', () => {
    expect(personStructuredData('en', 'About', '/_astro/portrait.abc.jpg').image).toBe(
      'https://aleromano.com/_astro/portrait.abc.jpg',
    );
  });

  it('describes the person in the language of the page', () => {
    const italian = personStructuredData('it', 'Chi sono', '/p.jpg');

    expect(italian.description).toBe('Chi sono');
    expect(italian.knowsAbout).toContain('Ingegneria del Software');
    expect(italian.knowsAbout).toContain('TypeScript');
    expect(italian.address.addressRegion).toBe('Lombardia');
    expect(italian.speaks.map((spoken) => spoken.name)).toEqual(['Italiano', 'Inglese']);
  });
});
