import { useEffect, useRef, useState } from 'react';
import Part from '../components/layout/Part';
import { profile } from '../config/profile';

export default function Contact() {
  const [copied, setCopied] = useState<boolean>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copyEmail() {
    clearTimeout(timer.current);
    let done = true;
    try {
      await navigator.clipboard.writeText(profile.email);
    } catch {
      done = false;
    }
    setCopied(done);
    timer.current = setTimeout(() => setCopied(undefined), 3000);
  }

  return (
    <Part id="contact" title="Let our worlds meet">
      <div className="about-words">
        <p>Have a question about code, learning, or an interesting idea? Say hello.</p>
        <p className="about-mail">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <button type="button" aria-label="Copy email address" onClick={copyEmail}>
            {copied === undefined ? 'Copy' : copied ? 'Copied' : 'Couldn’t copy'}
          </button>
        </p>
        <span className="visually-hidden" role="status">
          {copied !== undefined && (copied ? 'Email address copied' : 'The address wasn’t copied')}
        </span>
      </div>
    </Part>
  );
}
