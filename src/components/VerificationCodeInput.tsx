import { useEffect, useRef, useState } from 'react';

type VerificationCodeInputProps = {
  length?: number;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
};

export function VerificationCodeInput({
  length = 6,
  value,
  onChange,
  disabled = false,
}: VerificationCodeInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.split('');

  useEffect(() => {
    if (inputsRef.current[0]) {
      inputsRef.current[0].focus();
    }
  }, []);

  function handleChange(idx: number, raw: string) {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const arr = value.split('');
    arr[idx] = digit;
    onChange(arr.join(''));

    if (digit && idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  }

  function handleKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !value[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    onChange(pasted);
    const lastIdx = Math.min(pasted.length, length - 1);
    inputsRef.current[lastIdx]?.focus();
  }

  return (
    <div className="flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { inputsRef.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          disabled={disabled}
          className={`w-11 h-14 sm:w-12 sm:h-14 text-center text-xl font-bold rounded-xl border-2 transition-all focus:outline-none ${
            value[i]
              ? 'border-gold-400 bg-gold-50 dark:bg-gold-400/10 text-ink-900 dark:text-white'
              : 'border-ink-200 dark:border-ink-600 bg-white dark:bg-ink-700 text-ink-900 dark:text-white'
          } focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20 disabled:opacity-50`}
        />
      ))}
    </div>
  );
}
