// Highlight interface equivalent for JavaScript
// In TypeScript this would be:
// export interface Highlight {
//   id: string;
//   text: string;
//   color: string;
//   note?: string;
//   articleId: number | string;
//   startOffset?: number;
//   endOffset?: number;
//   createdAt: Date;
// }

export const createHighlight = (
  id,
  text,
  color,
  articleId,
  note = "",
  startOffset,
  endOffset,
  createdAt = new Date()
) => ({
  id,
  text,
  color,
  note,
  articleId,
  startOffset,
  endOffset,
  createdAt,
});
