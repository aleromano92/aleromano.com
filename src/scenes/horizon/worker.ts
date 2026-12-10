import { createPainter, frameClock, type FrameScope, type Order } from './painter';

interface PainterScope extends FrameScope {
  onmessage: ((event: { data: Order }) => void) | null;
  postMessage(message: string): void;
}

const scope = self as unknown as PainterScope;
const paint = createPainter(frameClock(scope), Math.random, () => scope.postMessage('painted'));

scope.onmessage = (event) => paint(event.data);
