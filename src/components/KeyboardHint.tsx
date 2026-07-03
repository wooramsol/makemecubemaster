interface KeyboardHintProps {
  action: string;
  tapAction?: string;
  className?: string;
}

export function KeyboardHint({ action, tapAction, className = '' }: KeyboardHintProps) {
  const tap = tapAction ?? action;
  const base = className ? ` ${className}` : '';

  return (
    <>
      <p className={`keyboard-hint keyboard-hint--keys${base}`}>
        Press <kbd>Enter</kbd> or <kbd>Space</kbd> to {action}
      </p>
      <p className={`keyboard-hint keyboard-hint--touch${base}`}>Tap to {tap}</p>
    </>
  );
}
