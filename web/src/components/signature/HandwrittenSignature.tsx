import { memo, useEffect, useId, useRef } from 'react';
import { animateSignature } from './animateSignature';
import { signatureSvg } from './signatureSvg';
import './signature.css';

function HandwrittenSignature() {
  const id = useId();
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => animateSignature(place.current!.querySelector('svg')!), []);

  return (
    <div
      ref={place}
      className="handwritten-signature"
      dangerouslySetInnerHTML={{ __html: signatureSvg(id) }}
    />
  );
}

export default memo(HandwrittenSignature);
