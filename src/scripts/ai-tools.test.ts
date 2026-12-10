import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { downloadMessage, enabledFeatures, postText } from './ai-tools';

describe('downloadMessage', () => {
  it('adds the share that has arrived', () => {
    expect(downloadMessage('Downloading…', 30, 120)).toBe('Downloading… 25%');
    expect(downloadMessage('Downloading…', 120, 120)).toBe('Downloading… 100%');
  });

  it('gives the plain message when the size is unknown', () => {
    expect(downloadMessage('Downloading…', 30, 0)).toBe('Downloading…');
  });
});

describe('enabledFeatures', () => {
  it('lists what the browser can do', () => {
    expect(enabledFeatures({ summarize: true, translate: true, targetLang: 'it', targetLangName: 'Italian' })).toBe(
      'summarize,translate:it',
    );
    expect(enabledFeatures({ summarize: true, translate: false, targetLang: null, targetLangName: null })).toBe(
      'summarize',
    );
    expect(enabledFeatures({ summarize: false, translate: false, targetLang: null, targetLangName: null })).toBe('');
  });
});

describe('postText', () => {
  it('joins the blocks of the post and leaves the closing line out', () => {
    const { document } = parseHTML(
      '<div class="prose"><p> First <strong>block</strong>. </p><pre>code()</pre><p></p><p class="art-end">Share it.</p></div>',
    );
    expect(postText(document.querySelector('.prose'))).toBe('First block.\n\ncode()');
  });

  it('is empty without a post', () => {
    expect(postText(null)).toBe('');
  });
});
