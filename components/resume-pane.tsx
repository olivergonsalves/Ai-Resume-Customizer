interface ResumePaneProps {
  title: string;
  subtitle: string;
  content: string;
  onCopy?: () => void;
  onDownload?: () => void;
}

export function ResumePane({ title, subtitle, content, onCopy, onDownload }: ResumePaneProps) {
  return (
    <section className="glass-panel rounded-[2rem] border border-white/70 p-6 shadow-soft">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <div className="flex gap-3">
          {onCopy ? (
            <button
              type="button"
              onClick={onCopy}
              className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-white"
            >
              Copy
            </button>
          ) : null}
          {onDownload ? (
            <button
              type="button"
              onClick={onDownload}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Download TXT
            </button>
          ) : null}
        </div>
      </div>
      <pre className="mt-6 overflow-x-auto whitespace-pre-wrap rounded-[1.5rem] bg-slate-950 p-5 font-mono text-sm leading-7 text-slate-100">
        {content || "Nothing to show yet."}
      </pre>
    </section>
  );
}
