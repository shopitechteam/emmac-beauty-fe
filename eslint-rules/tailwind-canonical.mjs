export function tailwindCanonicalRule(designSystem) {
  const cache = new Map();

  function canonical(candidate) {
    if (!cache.has(candidate)) {
      cache.set(
        candidate,
        designSystem.canonicalizeCandidates([candidate], { rem: 16 })[0] ?? candidate,
      );
    }
    return cache.get(candidate);
  }

  return {
    meta: {
      type: "suggestion",
      docs: { description: "Use Tailwind's canonical utility classes" },
      fixable: "code",
      schema: [],
      messages: { canonical: "Use Tailwind's canonical utility classes." },
    },
    create(context) {
      const sourceCode = context.sourceCode;

      function isClassContext(node) {
        return sourceCode.getAncestors(node).some((ancestor) => {
          if (ancestor.type === "JSXAttribute") {
            return ancestor.name.name === "className";
          }
          if (ancestor.type === "CallExpression") {
            return ["cn", "clsx", "cva", "twMerge"].includes(ancestor.callee.name);
          }
          if (ancestor.type === "VariableDeclarator") {
            return (
              ancestor.id.type === "Identifier" && /class(?:name|es)?$/i.test(ancestor.id.name)
            );
          }
          if (ancestor.type === "Property") {
            return ancestor.key.type === "Identifier" && ancestor.key.name === "className";
          }
          return false;
        });
      }

      function check(node, raw, range) {
        if (!isClassContext(node)) return;
        const fixed = raw.replace(/\S+/g, canonical);
        if (fixed === raw) return;
        context.report({
          node,
          messageId: "canonical",
          fix: (fixer) => fixer.replaceTextRange(range, fixed),
        });
      }

      return {
        Literal(node) {
          if (typeof node.value !== "string") return;
          const raw = sourceCode.getText(node);
          if (raw[0] !== '"' && raw[0] !== "'") return;
          check(node, raw.slice(1, -1), [node.range[0] + 1, node.range[1] - 1]);
        },
        TemplateElement(node) {
          const raw = node.value.raw;
          if (!raw) return;
          const offset = sourceCode.getText(node).indexOf(raw);
          if (offset < 0) return;
          const start = node.range[0] + offset;
          check(node, raw, [start, start + raw.length]);
        },
      };
    },
  };
}
