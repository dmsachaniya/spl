import { Fragment } from "react";

/** A heading whose words rise into place and tighten from wide to narrow. */
export function Headline({ as: Tag = "h2", children, className = "" }: { as?: "h1" | "h2" | "h3"; children: string; className?: string }) {
  return (
    <Tag className={`big ${className}`} data-headline>
      {children.split(" ").map((word, i) => (
        <Fragment key={i}>
          <span className="w"><span>{word}</span></span>{" "}
        </Fragment>
      ))}
    </Tag>
  );
}
