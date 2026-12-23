'use client';

import React from 'react';

export function ModuleGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="surface-card p-5 space-y-4 overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <div className="skeleton-shimmer h-5 w-24 rounded-full" />
            <div className="skeleton-shimmer h-7 w-7 rounded-lg" />
          </div>
          <div className="space-y-2">
            <div className="skeleton-shimmer h-5 w-11/12 rounded-md" />
            <div className="skeleton-shimmer h-5 w-3/4 rounded-md" />
          </div>
          <div className="space-y-1.5">
            <div className="skeleton-shimmer h-3.5 w-full rounded" />
            <div className="skeleton-shimmer h-3.5 w-4/5 rounded" />
          </div>
          <div className="pt-2 space-y-2">
            <div className="skeleton-shimmer h-2 w-full rounded-full" />
            <div className="flex items-center justify-between pt-1">
              <div className="skeleton-shimmer h-3.5 w-24 rounded" />
              <div className="skeleton-shimmer h-8 w-24 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function LearnPlayerSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div className="skeleton-shimmer h-9 w-44 rounded-xl" />
        <div className="skeleton-shimmer h-6 w-36 rounded-full" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="skeleton-shimmer h-8 w-2/3 max-w-md rounded-lg" />
        <div className="flex gap-2.5">
          <div className="skeleton-shimmer h-10 w-24 rounded-xl" />
          <div className="skeleton-shimmer h-10 w-44 rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 surface-card p-6 space-y-4">
          <div className="skeleton-shimmer h-6 w-1/2 rounded-md" />
          <div className="skeleton-shimmer h-4 w-full rounded" />
          <div className="skeleton-shimmer h-4 w-11/12 rounded" />
          <div className="skeleton-shimmer h-44 w-full rounded-xl" />
          <div className="skeleton-shimmer h-4 w-5/6 rounded" />
          <div className="skeleton-shimmer h-4 w-3/4 rounded" />
        </div>
        <div className="lg:col-span-4 surface-card p-4 space-y-3">
          <div className="skeleton-shimmer h-6 w-40 rounded" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-14 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
