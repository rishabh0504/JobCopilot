import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className = '',
}) => {
  return (
    <div className={`w-full max-w-full overflow-x-hidden break-words text-xs leading-relaxed select-text font-sans ${className}`} style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-sm font-bold text-foreground mt-2.5 mb-1 pb-1 border-b border-border break-words">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-xs font-semibold text-foreground mt-2.5 mb-1 break-words">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-[11px] font-semibold text-foreground mt-1.5 mb-0.5 break-words">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="text-xs text-foreground/90 leading-relaxed mb-1.5 break-words">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-3.5 space-y-0.5 my-1 text-xs text-foreground/90 break-words">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-3.5 space-y-0.5 my-1 text-xs text-foreground/90 break-words">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-xs leading-snug break-words">
              {children}
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">
              {children}
            </strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-primary/60 pl-2 my-1 italic text-muted-foreground bg-muted/20 py-0.5 rounded-r break-words">
              {children}
            </blockquote>
          ),
          code: ({ children, className }) => {
            const isInline = !className;
            return isInline ? (
              <code className="px-1 py-0.2 rounded bg-muted font-mono text-[10.5px] text-foreground font-medium break-all inline-block max-w-full">
                {children}
              </code>
            ) : (
              <pre className="p-2 rounded bg-muted/60 font-mono text-[10.5px] overflow-x-auto max-w-full my-1 text-foreground border border-border whitespace-pre-wrap break-words">
                <code>{children}</code>
              </pre>
            );
          },
          hr: () => <hr className="my-1.5 border-border" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
