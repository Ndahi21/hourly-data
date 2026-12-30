import { Expand, EyeOff, Trash } from 'lucide-react';
import { useState } from 'react';

export type Subject = {
  id?: number;
  name: string;
  color: string;
  hidden?: boolean;
};

type HourColorsProps = {
  subjects: Subject[];
  selectedSubject: Subject | null;
  onSelectSubject: (subject: Subject) => void;
  onHideSubject: (subject: Subject) => void;
};

export default function HourColors({ subjects, selectedSubject, onSelectSubject, onHideSubject }: HourColorsProps) {
  const [isHiding, setIsHiding] = useState(false);

  const handleClick = (subject: Subject) => {
    if (!isHiding) {
      onSelectSubject(subject);
      return;
    }

    // "Erase" is a tool without an id, so it can't be hidden
    if (subject.id) {
      onHideSubject(subject);
      setIsHiding(false);
    }
  };

  return (
    <>
      <div className="ml-[52px]">
        <div className="flex flex-row items-center mb-[6px]">
          <h3 className="mb-[6px] font-bold text-lg">Subjects:</h3>
          <div className="flex flex-row ml-auto items-center gap-[8px]">
            <Expand className="w-[16px] h-[16px] hover:cursor-pointer hover:scale-110" />
            <button
              type="button"
              onClick={() => setIsHiding((prev) => !prev)}
              aria-label="Hide a subject"
              aria-pressed={isHiding}
              title="Hide a subject"
              className={`rounded-[4px] ${isHiding ? 'bg-gray-300' : ''}`}
            >
              <EyeOff className="w-[16px] h-[16px] hover:scale-110" />
            </button>
            <Trash className="w-[16px] h-[16px] hover:cursor-pointer hover:scale-110" />
          </div>
        </div>
        {isHiding && <p className="text-[12px] text-gray-600 mb-[6px]">Click a subject to hide it.</p>}
        {subjects.map((subject, index) => (
          <div key={`${subject.name}-${index}`} className="flex flex-row items-center gap-[10px] mb-[4px]">
            <button
              type="button"
              onClick={() => handleClick(subject)}
              style={{ backgroundColor: subject.color }}
              className={`w-[16px] h-[16px] border ${selectedSubject?.name === subject.name ? 'border-[3px] border-black' : 'border-[2px] border-black'}`}
              aria-label={`${isHiding ? 'Hide' : 'Use'} ${subject.name}`}
              title={`${isHiding ? 'Hide' : 'Use'} ${subject.name}`}
            />
            <p
              onClick={isHiding ? () => handleClick(subject) : undefined}
              className={`text-[16px] font-semibold ${isHiding && subject.id ? 'cursor-pointer hover:line-through' : ''}`}
            >
              {subject.name}
            </p>
          </div>
        ))}
      </div>

    </>
  );
}