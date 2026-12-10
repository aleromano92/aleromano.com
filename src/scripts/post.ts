import { initAiTools } from './ai-tools';
import { initSheet } from './sheet';
import { initToc } from './toc';
import { initZoom } from './zoom';

export function initPost(): void {
  initToc();
  initZoom();
  initSheet();
  void initAiTools();
}
