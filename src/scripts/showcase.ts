import { showSheetError, streamIntoSheet } from './sheet';

const SAMPLE_TITLE = 'Sample answer';
const SAMPLE_ANSWER = [
  'A sheet shows an answer as it arrives.\n\n',
  '- It is announced politely to screen readers.\n',
  '- With motion off, the text appears in one piece.\n\n',
  'Closing it returns focus to the Button that opened it.',
];
const BETWEEN_PIECES = 350;
const SLOW_START = 4000;

export function sampleStream(pieces: readonly string[], firstAfter: number, between: number): ReadableStream<string> {
  let next = 0;
  return new ReadableStream<string>({
    async pull(controller) {
      await new Promise((resolve) => setTimeout(resolve, next === 0 ? firstAfter : between));
      if (next >= pieces.length) {
        controller.close();
        return;
      }
      controller.enqueue(pieces[next]);
      next += 1;
    },
  });
}

export function demoSheet(opener: HTMLElement): void {
  const kind = opener.dataset.demoSheet;
  if (kind === 'error') {
    showSheetError(SAMPLE_TITLE, opener);
    return;
  }
  const stream = sampleStream(SAMPLE_ANSWER, kind === 'slow' ? SLOW_START : BETWEEN_PIECES, BETWEEN_PIECES);
  void streamIntoSheet({ title: SAMPLE_TITLE, stream, opener });
}
