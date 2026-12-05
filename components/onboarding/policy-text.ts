// The leave policy as HR saved it, split for the policy dialog (006 Story 12 check 40). Nothing here
// knows what the policy says: a blank line starts a new paragraph, and lines that start with "- ",
// "* " or "• " are a list. Any other line break inside a paragraph is kept as it is.

export type PolicyBlock = { kind: "paragraph"; text: string } | { kind: "list"; items: string[] };

const BULLET = /^\s*(?:[-*•])\s+/;

export function policyBlocks(text: string): PolicyBlock[] {
  const blocks: PolicyBlock[] = [];
  for (const chunk of text.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").filter((line) => line.trim() !== "");
    let paragraph: string[] = [];
    let list: string[] = [];
    const flush = () => {
      if (paragraph.length > 0) blocks.push({ kind: "paragraph", text: paragraph.join("\n").trim() });
      if (list.length > 0) blocks.push({ kind: "list", items: list });
      paragraph = [];
      list = [];
    };
    for (const line of lines) {
      if (BULLET.test(line)) {
        if (paragraph.length > 0) {
          blocks.push({ kind: "paragraph", text: paragraph.join("\n").trim() });
          paragraph = [];
        }
        list.push(line.replace(BULLET, "").trim());
      } else {
        if (list.length > 0) {
          blocks.push({ kind: "list", items: list });
          list = [];
        }
        paragraph.push(line.trim());
      }
    }
    flush();
  }
  return blocks;
}
