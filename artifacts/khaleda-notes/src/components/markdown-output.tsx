import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownOutputProps {
  content: string;
  isStreaming?: boolean;
  className?: string;
}

export function MarkdownOutput({ content, isStreaming, className = "" }: MarkdownOutputProps) {
  return (
    <div className={`overflow-y-auto flex-1 min-h-0 ${className}`}>
      <div className="prose prose-sm max-w-none text-foreground
        prose-headings:font-semibold prose-headings:text-foreground
        prose-strong:text-foreground prose-strong:font-semibold
        prose-p:leading-relaxed prose-p:text-foreground
        prose-li:text-foreground prose-li:leading-relaxed
        prose-ol:pl-5 prose-ul:pl-5
        prose-hr:border-border
        [&>*:first-child]:mt-0">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </div>
      {isStreaming && (
        <span className="inline-block w-0.5 h-4 bg-primary/70 animate-pulse ml-0.5 align-text-bottom" />
      )}
    </div>
  );
}
