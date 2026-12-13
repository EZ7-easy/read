import React from 'react';

export default function ReaderSkeleton() {
  return (
    <div className="mx-auto max-w-[65ch] px-5 py-12 animate-pulse" aria-label="Loading article">
      <div className="h-4 w-28 rounded bg-theme-border mb-4" />
      <div className="h-9 w-full rounded bg-theme-border mb-2" />
      <div className="h-9 w-3/4 rounded bg-theme-border mb-5" />
      <div className="flex items-center gap-3 mb-10">
        <div className="h-3.5 w-32 rounded bg-theme-border" />
        <div className="h-3.5 w-20 rounded bg-theme-border" />
      </div>
      <div className="space-y-4">
        <div className="h-4 w-full rounded bg-theme-border" />
        <div className="h-4 w-full rounded bg-theme-border" />
        <div className="h-4 w-11/12 rounded bg-theme-border" />
        <div className="h-4 w-4/5 rounded bg-theme-border" />
        <div className="h-48 w-full rounded-lg bg-theme-border my-6" />
        <div className="h-4 w-full rounded bg-theme-border" />
        <div className="h-4 w-full rounded bg-theme-border" />
        <div className="h-4 w-5/6 rounded bg-theme-border" />
      </div>
    </div>
  );
}
