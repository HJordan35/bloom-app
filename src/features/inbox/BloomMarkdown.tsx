import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import type { Bro } from "../../api/bros/bros.types";
import { colors, fonts, space } from "../../theme/tokens.stylex";
import { MessageText } from "./mentions";

type Named = Pick<Bro, "id" | "first_name">;

/**
 * The little markdown a Bloom post understands (bro messages stay plain):
 * - `## Heading` (or `#`), and `### Small heading` for a mono label
 * - lines starting `- `, `— ` or `• ` make a list
 * - `**bold**` and `*italic*` / `_italic_`
 * - blank lines between paragraphs; @mentions and links work inside all of it
 */
type Block =
  | { kind: "heading"; text: string }
  | { kind: "label"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "paragraph"; lines: string[] };

const HEADING = /^#{1,2}\s+(.*)$/;
const LABEL = /^###\s+(.*)$/;
const ITEM = /^[-—•]\s+(.*)$/;
const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/;

function parse(body: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    const last = blocks.at(-1);
    if (!line) {
      blocks.push({ kind: "paragraph", lines: [] }); // a break: the next line starts afresh
      continue;
    }
    const label = line.match(LABEL);
    const heading = line.match(HEADING);
    const item = line.match(ITEM);
    if (label) blocks.push({ kind: "label", text: label[1] });
    else if (heading) blocks.push({ kind: "heading", text: heading[1] });
    else if (item) {
      if (last?.kind === "list") last.items.push(item[1]);
      else blocks.push({ kind: "list", items: [item[1]] });
    } else if (last?.kind === "paragraph") last.lines.push(line);
    else blocks.push({ kind: "paragraph", lines: [line] });
  }
  return blocks.filter((block) => block.kind !== "paragraph" || block.lines.length > 0);
}

/** Bold and italic, with mentions and links inside each piece. */
function Inline({ text, bros }: { text: string; bros: Named[] }): ReactNode {
  return text.split(INLINE).map((part, index) => {
    // Pieces never reorder, so their place is their key
    const key = `${index}`;
    if (index % 2 === 0) return <MessageText key={key} body={part} bros={bros} />;
    if (part.startsWith("**")) {
      return (
        <strong key={key} {...stylex.props(styles.strong)}>
          <MessageText body={part.slice(2, -2)} bros={bros} />
        </strong>
      );
    }
    return (
      <em key={key} {...stylex.props(styles.em)}>
        <MessageText body={part.slice(1, -1)} bros={bros} />
      </em>
    );
  });
}

/** A Bloom post's body, laid out from its markdown. */
export function BloomMarkdown({ body, bros }: { body: string; bros: Named[] }) {
  return (
    <div {...stylex.props(styles.body)}>
      {parse(body).map((block, index) => {
        const key = `${index}`;
        if (block.kind === "heading") {
          return (
            <h3 key={key} {...stylex.props(styles.heading)}>
              <Inline text={block.text} bros={bros} />
            </h3>
          );
        }
        if (block.kind === "label") {
          return (
            <h4 key={key} {...stylex.props(styles.label)}>
              {block.text}
            </h4>
          );
        }
        if (block.kind === "list") {
          return (
            <ul key={key} {...stylex.props(styles.list)}>
              {block.items.map((item, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a post's items never reorder
                <li key={i} {...stylex.props(styles.item)}>
                  <Inline text={item} bros={bros} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={key} {...stylex.props(styles.paragraph)}>
            <Inline text={block.lines.join("\n")} bros={bros} />
          </p>
        );
      })}
    </div>
  );
}

/** The body as plain text (for a push or a quote): the markdown marks taken out. */
export function plainBloom(body: string) {
  return body
    .split("\n")
    .map((line) =>
      line
        .trim()
        .replace(/^#{1,3}\s+/, "")
        .replace(/^[-—•]\s+/, "— "),
    )
    .join("\n")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/[*_]([^*_]+)[*_]/g, "$1");
}

const styles = stylex.create({
  body: {
    display: "flex",
    flexDirection: "column",
    gap: space.sm,
    fontSize: 15,
    lineHeight: 1.5,
    overflowWrap: "anywhere",
  },
  // The one place the display face appears: a post's own headline
  heading: {
    fontFamily: fonts.display,
    fontWeight: 500,
    fontSize: 20,
    lineHeight: 1.25,
    color: colors.text,
  },
  // Like a Section label: small mono caps
  label: {
    marginTop: space.xs,
    fontFamily: fonts.mono,
    fontWeight: 400,
    fontSize: 10,
    letterSpacing: "0.2em",
    textTransform: "uppercase",
    color: colors.muted,
  },
  paragraph: {
    whiteSpace: "pre-wrap",
    color: colors.text,
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    listStyle: "none",
  },
  // A brass dash hanging in the margin
  item: {
    position: "relative",
    paddingLeft: 18,
    color: colors.text,
    "::before": {
      content: '"—"',
      position: "absolute",
      left: 0,
      color: colors.brass,
    },
  },
  strong: {
    fontWeight: 600,
  },
  em: {
    fontStyle: "italic",
    color: colors.muted,
  },
});
