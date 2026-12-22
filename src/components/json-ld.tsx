type Node = Record<string, unknown>;

/**
 * Structured data for search and answer engines. Pass one node or several;
 * several are emitted as a single @graph so they can reference each other by @id.
 */
export function JsonLd({ data }: { data: Node | Node[] }) {
  const payload = Array.isArray(data)
    ? { "@context": "https://schema.org", "@graph": data }
    : { "@context": "https://schema.org", ...data };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload).replace(/</g, "\\u003c") }}
    />
  );
}
