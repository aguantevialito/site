import ReactMarkdown from "react-markdown";

/** Renderiza el Markdown de la columna. HTML crudo no se interpreta (react-markdown lo escapa). */
export default function ColumnBody({ source, compact = false }: { source: string; compact?: boolean }) {
  return (
    <div className={`text-justify hyphens-auto ${compact ? "text-sm leading-6 text-white/90" : "text-lg leading-8 text-neutral-900"}`}>
      <ReactMarkdown
        components={{
          h1: (p) => <h2 className="mt-10 mb-3 font-display text-3xl font-bold uppercase" {...p} />,
          h2: (p) => <h2 className={compact ? "mt-6 mb-2 font-display text-lg font-bold uppercase text-gold-500" : "mt-10 mb-3 font-display text-2xl font-bold uppercase"} {...p} />,
          h3: (p) => <h3 className={compact ? "mt-5 mb-2 font-display text-base font-bold uppercase" : "mt-8 mb-2 font-display text-xl font-bold uppercase"} {...p} />,
          p: (p) => <p className={compact ? "my-3" : "my-5"} {...p} />,
          ul: (p) => <ul className="my-5 list-disc space-y-2 pl-6 marker:text-gold-600" {...p} />,
          ol: (p) => <ol className="my-5 list-decimal space-y-2 pl-6 marker:text-gold-600" {...p} />,
          blockquote: (p) => (
            <blockquote className={compact ? "my-4 border-l-4 border-gold-500 bg-white/10 px-3 py-2 italic" : "my-8 border-l-4 border-gold-500 bg-gold-50 px-5 py-3 font-display text-xl italic"} {...p} />
          ),
          a: ({ href, ...p }) => (
            <a
              href={href}
              className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-2 hover:bg-gold-500"
              rel="noopener noreferrer nofollow"
              {...p}
            />
          ),
          hr: () => <hr className={compact ? "my-5 border-white/20" : "my-8 border-neutral-300"} />,
          code: (p) => <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-base" {...p} />,
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
