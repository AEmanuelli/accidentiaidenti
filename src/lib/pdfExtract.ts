import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PositionedText {
  x: number;
  y: number;
  str: string;
}

/**
 * Extracts text from a PDF file entirely in the browser while preserving
 * line breaks based on each text item's vertical position.
 */
export async function extractTextFromPDF(
  file: File
): Promise<{ text: string; numPages: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  try {
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const items: PositionedText[] = [];

      for (const item of content.items) {
        if ('str' in item && item.str.trim()) {
          const transform = item.transform;
          items.push({
            x: transform[4] ?? 0,
            y: transform[5] ?? 0,
            str: item.str,
          });
        }
      }

      // Group items sharing roughly the same baseline (y coordinate)
      items.sort((a, b) => {
        if (Math.abs(b.y - a.y) > 4) return b.y - a.y;
        return a.x - b.x;
      });

      const lines: Array<{ y: number; parts: PositionedText[] }> = [];
      for (const item of items) {
        const last = lines[lines.length - 1];
        if (last && Math.abs(last.y - item.y) <= 4) {
          last.parts.push(item);
        } else {
          lines.push({ y: item.y, parts: [item] });
        }
      }

      const pageText = lines
        .map((line) =>
          line.parts
            .sort((a, b) => a.x - b.x)
            .map((p) => p.str)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
        )
        .filter(Boolean)
        .join('\n');

      if (pageText) {
        pages.push(pageText);
      }
    }

    return {
      text: pages.join('\n\n'),
      numPages: pdf.numPages,
    };
  } finally {
    await loadingTask.destroy();
  }
}
