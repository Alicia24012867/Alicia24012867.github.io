import type { ReactNode } from 'react';
import './page-head.css';

/** What a page of words begins with: its title, and a sentence on what is there. */
export default function PageHead({
  title,
  children,
  beside,
}: {
  title: string;
  children: ReactNode;
  beside?: ReactNode;
}) {
  return (
    <header className="page-head has-facts page-width">
      <div>
        <h1>
          {title}
          <span>.</span>
        </h1>
        <p>{children}</p>
      </div>
      {beside}
    </header>
  );
}
