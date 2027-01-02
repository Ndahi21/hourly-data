import { useEffect, useState } from 'react';
import HourColors, { Subject } from './HourColors';
import { Users, CalendarSync, Zap } from 'lucide-react';
import { Page } from './TopBar';

const defaultSubjects: Subject[] = [
  { name: 'Erase', color: '#ffffff' },
  { name: 'Sleep', color: '#535353' },
  { name: 'Social', color: '#aef6ff' },
  { name: 'Work', color: '#926828' },
  { name: 'Art', color: '#e60000' },
  { name: 'Maintenance', color: '#07037c' },
  { name: 'Computer Science', color: '#2a05ff' },
  { name: 'Exercise', color: '#10c500' },
];

const colorChoices = [
  // Default Theme
  '#926828',
  '#e60000',
  '#07037c',
  '#2a05ff',
  '#10c500',
  // Picnic Theme
  '#4336a8',
  '#bbe6ff',
  '#3e9955',
  '#ddef8d',
  '#d40101',
  // Material Design Theme
  '#e57373',
  '#64b5f6',
  '#81c784',
  '#ffb74d',
  '#4db6ac',
];

const colorThemes = [
  'Default',
  'Picnic',
  'Material',
];

type SideBarProps = {
  selectedSubject: Subject | null;
  onSelectSubject: (subject: Subject | null) => void;
  onChangePage: (page: Page) => void;
};

export default function SideBar({ selectedSubject, onSelectSubject, onChangePage }: SideBarProps) {
  const [subjects, setSubjects] = useState<Subject[]>([{ name: 'Erase', color: '#ffffff' }, ...defaultSubjects]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState(colorChoices[0]);
  const [restoreIds, setRestoreIds] = useState<number[]>([]); // hidden subjects to unhide on Save

  const visibleSubjects = subjects.filter((subject) => !subject.hidden);
  const hiddenSubjects = subjects.filter((subject) => subject.hidden);

  const setSubjectHidden = async (id: number, hidden: boolean) => {
    try {
      const response = await fetch(`/api/subjects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hidden }),
      });
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      setSubjects((prev) => prev.map((subject) => (subject.id === id ? { ...subject, hidden } : subject)));
      return true;
    } catch (error) {
      console.error('Failed to update subject:', error);
      window.alert('Could not update that subject.');
      return false;
    }
  };

  const hideSubject = async (subject: Subject) => {
    if ((await setSubjectHidden(subject.id!, true)) && selectedSubject?.id === subject.id) {
      onSelectSubject(null);
    }
  };

  const toggleRestore = (id: number) => {
    setRestoreIds((prev) => (prev.includes(id) ? prev.filter((other) => other !== id) : [...prev, id]));
  };

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const response = await fetch('/api/subjects');
        if (!response.ok) {
          return;
        }

        const data: { subjects: Subject[] } = await response.json();
        if (data.subjects.length > 0) {
          // Always prepend "Erase" as a frontend-only tool
          const subjectsWithErase = [{ name: 'Erase', color: 'white' }, ...data.subjects];
          setSubjects(subjectsWithErase);
          onSelectSubject(data.subjects.find((subject) => !subject.hidden) ?? null);
        }
      } catch {
        // Keep local defaults if the API is not running.
      }
    };

    loadSubjects();
  }, [onSelectSubject]);

  const saveSubject = async () => {
    const cleanName = newSubjectName.trim();

    if (!cleanName && restoreIds.length === 0) {
      return;
    }

    if (hiddenSubjects.some((subject) => subject.name === cleanName)) {
      window.alert('A hidden subject already has that name. Select it under Hidden Subjects instead.');
      return;
    }

    for (const id of restoreIds) {
      if (!(await setSubjectHidden(id, false))) {
        return;
      }
    }

    if (!cleanName) {
      closeModal();
      return;
    }

    const newSubject = { name: cleanName, color: newSubjectColor };

    try {
      const response = await fetch('/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubject),
      });

      if (!response.ok) {
        return;
      }

      const data: { subject: Subject } = await response.json();
      setSubjects((prev) => [...prev, data.subject]);
      onSelectSubject(data.subject);
    } catch {
      // Fallback for offline development.
      setSubjects((prev) => [...prev, newSubject]);
      onSelectSubject(newSubject);
    }

    closeModal();
  };

  const closeModal = () => {
    setNewSubjectName('');
    setNewSubjectColor(colorChoices[0]);
    setRestoreIds([]);
    setIsAddOpen(false);
  };

  return (
    <>
      <div className="fixed p-[20px] pt-[10px] ml-[0px] w-[300px] h-[100%] font-sans bg-white z-[1000]">
        <div className="flex flex-row items-center justify-start gap-[10px]">
          <a href="/home" className="flex flex-row items-center gap-[10px]">
            <img src="../images/hourglass.png" alt="Hourglass" className="pl-[10px] w-[36px] h-[36px]" />
            <h1 className="text-[36px] pt-[10px] pl-[0px] mb-2 pb-2 font-bold">Hourly Data</h1>
          </a>
        </div>
        <HourColors
          subjects={visibleSubjects}
          selectedSubject={selectedSubject}
          onSelectSubject={onSelectSubject}
          onHideSubject={hideSubject}
        />

        <div className="ml-[20px]">
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="border border-[2px] border-solid border-[#777777] p-[10px] py-[4px] text-center bg-gray-200 cursor-pointer my-[12px] w-[240px] font-bold shadow-[5px_3px_3px_rgba(0,0,0,0.1)] rounded-[6px] hover:bg-gray-300"
          >
            + Add Subject
          </button>

          <div className="flex border border-[2px] border-solid border-[#777777] p-[10px] cursor-pointer mt-[12px] w-[240px] font-bold shadow-[5px_3px_3px_rgba(0,0,0,0.1)] rounded-[6px] hover:bg-gray-100">
            <div className="flex flex-row items-center mx-auto gap-2">
              <Users className="w-[24px] h-[30px]"/>
              <p>Add Event</p>
            </div>
          </div>
          <div
            onClick={() => onChangePage('routine')}
            className="flex border border-[2px] border-solid border-[#777777] p-[10px] cursor-pointer mt-[12px] w-[240px] font-bold shadow-[5px_3px_3px_rgba(0,0,0,0.1)] rounded-[6px] hover:bg-gray-100">
            <div className="flex flex-row items-center mx-auto gap-2">
              <CalendarSync className="w-[24px] h-[30px]"/>
              <p>Edit Routine</p>
            </div>
          </div>
          <div
            onClick={() => onChangePage('tenK')}
            className="flex border border-[2px] border-solid border-[#777777] p-[10px] cursor-pointer mt-[12px] w-[240px] font-bold shadow-[5px_3px_3px_rgba(0,0,0,0.1)] rounded-[6px] hover:bg-gray-100">
            <div className="flex flex-row items-center mx-auto gap-2">
              <Zap className="w-[24px] h-[30px]"/>
              <p>10K Challenge</p>
            </div>
          </div>
        </div>
      </div>

      {isAddOpen && (
        <div className="fixed inset-0 z-[10000] bg-black/35 flex items-center justify-center px-[12px]">
          <div className="bg-white border border-gray-400 rounded-[8px] p-[16px] px-[24px] w-[520px] shadow-lg">
            <h2 className="text-[18px] font-bold mb-[10px]">Add Subject</h2>

            <label className="text-[14px] font-semibold">Subject Name</label>
            <input
              type="text"
              value={newSubjectName}
              onChange={(event) => setNewSubjectName(event.target.value)}
              className="border border-gray-400 p-[6px] w-full mb-[12px] mt-[6px] rounded-[4px]"
              placeholder="Enter subject name"
            />

            <label className="text-[14px] font-semibold mb-[6px]">Subject Colors</label>
            <div className="grid grid-cols-2 gap-[14px] mt-[6px] mb-[14px]">
              <div className="space-y-[8px]">
                {colorThemes.map((theme, themeIndex) => (
                  <div key={theme} className="flex items-center gap-[8px]">
                    <p className="text-[12px] font-semibold w-[60px]">{theme}</p>
                    <div className="flex gap-[8px]">
                      {colorChoices.slice(themeIndex * 5, (themeIndex + 1) * 5).map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setNewSubjectColor(color)}
                          className={`w-[28px] h-[28px] rounded-[4px] border ${newSubjectColor === color ? 'border-black border-[3px]' : 'border-gray-400'}`}
                          style={{ backgroundColor: color }}
                          aria-label={`Select color ${color}`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-[12px] font-semibold mb-[6px]">Color Spectrum</p>
                <input
                  type="color"
                  value={newSubjectColor}
                  onChange={(event) => setNewSubjectColor(event.target.value)}
                  className="w-full h-[44px] p-0 border border-gray-300 rounded-[4px] cursor-pointer"
                />
                <p className="text-[12px] mt-[8px] text-gray-700">Selected: {newSubjectColor}</p>
              </div>
            </div>

            <p className="text-[14px] font-semibold mb-[6px]">Hidden Subjects</p>
            {hiddenSubjects.length === 0 ? (
              <p className="text-[12px] text-gray-600 mb-[14px]">No hidden subjects.</p>
            ) : (
              <div className="flex flex-wrap gap-[8px] mb-[14px] max-h-[120px] overflow-y-auto">
                {hiddenSubjects.map((subject) => (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => toggleRestore(subject.id!)}
                    aria-pressed={restoreIds.includes(subject.id!)}
                    className={`flex items-center gap-[8px] px-[8px] py-[4px] border rounded-[4px] text-[14px] hover:bg-gray-100 ${
                      restoreIds.includes(subject.id!) ? 'border-black bg-gray-200' : 'border-gray-300'
                    }`}
                  >
                    <span className="w-[16px] h-[16px] border border-black" style={{ backgroundColor: subject.color }} />
                    {subject.name}
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-[8px] justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="px-[10px] py-[6px] border border-gray-400 rounded-[4px] font-semibold hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveSubject}
                className="px-[12px] py-[6px] border border-black rounded-[4px] font-semibold bg-gray-200 hover:bg-gray-300"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}