import React from 'react';
import {tokenizeQuery} from '../engine/filterSearchEngine';

interface HighlightTextProps {
  text: string;
  query?: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Highlights matching search terms safely in React nodes with a subtle sage tint.
 */
export const HighlightText: React.FC<HighlightTextProps> = ({text, query}) => {
  if (!query || !query.trim()) {
    return <>{text}</>;
  }

  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) {
    return <>{text}</>;
  }

  // Sort longer tokens first so overlapping substrings highlight cleanly
  const pattern = new RegExp(
    `(${[...tokens]
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|')})`,
    'gi'
  );

  const parts = text.split(pattern);
  if (parts.length <= 1) {
    return <>{text}</>;
  }

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = tokens.some((t) => part.toLowerCase() === t);
        if (!isMatch) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        return (
          <mark
            key={idx}
            className="rounded-[2px] bg-[#78947D]/30 px-0.5 text-inherit dark:bg-[#78947D]/35 dark:text-[#F1F0E8]"
          >
            {part}
          </mark>
        );
      })}
    </>
  );
};
