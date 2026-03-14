export function LoadingSpinner() {
  return (
    <div className="flex items-center gap-3 text-sm text-slate-500">
      <span className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
      Working through your resume...
    </div>
  );
}
