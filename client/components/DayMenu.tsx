import { Settings } from 'lucide-react';
import { useEffect, useRef } from 'react';

type DayMenuProps = {
  dayName: string;
  isOpen: boolean;
  canPaste: boolean;
  pasteLabel: string;
  onToggle: () => void;
  onClose: () => void;
  onCopy: () => void;
  onPaste: () => void;
};

export default function DayMenu({ dayName, isOpen, canPaste, pasteLabel, onToggle, onClose, onCopy, onPaste }: DayMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleMouseDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <div ref={menuRef} className="relative flex items-center">
      <button
        type="button"
        onClick={onToggle}
        aria-label={`${dayName} options`}
        aria-expanded={isOpen}
        className="p-[2px] text-gray-500 hover:text-black transition-colors"
      >
        <Settings className="h-[14px] w-[14px]" />
      </button>

      {isOpen && (
        <div className="absolute left-1/2 top-[22px] z-20 flex w-[150px] -translate-x-1/2 flex-col rounded-md border border-gray-200 bg-white p-[4px] text-[13px] shadow-lg">
          <button type="button" onClick={onCopy} className="rounded-[4px] px-[8px] py-[6px] text-left hover:bg-gray-100">
            Copy day
          </button>
          <button
            type="button"
            onClick={onPaste}
            disabled={!canPaste}
            className="rounded-[4px] px-[8px] py-[6px] text-left hover:bg-gray-100 disabled:text-gray-300 disabled:hover:bg-white"
          >
            {pasteLabel}
          </button>
        </div>
      )}
    </div>
  );
}
