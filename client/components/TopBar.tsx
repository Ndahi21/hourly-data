import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dayjs } from 'dayjs';
import { Dispatch, SetStateAction, useState } from 'react';
import DayMenu from './DayMenu';

export type Page = 'timetable' | 'routine' | 'tenK';

type TopBarProps = {
  activePage: Page;
  onChangePage: (page: Page) => void;
  onChangeWeekOffset: Dispatch<SetStateAction<number>>;
  currentWeekStart: Dayjs;
  onDayPasted: () => void;
};

type CopiedDay = {
  label: string;
  entries: Array<{ hour: number; subjectId: number }>;
};

const days = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export default function TopBar({ activePage, onChangePage, onChangeWeekOffset, currentWeekStart, onDayPasted }: TopBarProps) {
  const [openMenuDay, setOpenMenuDay] = useState<number | null>(null);
  const [copiedDay, setCopiedDay] = useState<CopiedDay | null>(null);

  const copyDay = async (dayIndex: number) => {
    setOpenMenuDay(null);
    const day = currentWeekStart.add(dayIndex, 'day');
    const date = day.format('YYYY-MM-DD');

    try {
      const response = await fetch(`/api/week?startDate=${date}`);
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const data: { entries: Array<{ date: string; hour: number; subjectId: number }> } = await response.json();
      const entries = data.entries
        .filter((entry) => entry.date === date)
        .map(({ hour, subjectId }) => ({ hour, subjectId }));

      // Pasting an empty day would erase the target, so don't allow copying one
      if (entries.length === 0) {
        window.alert('That day has no hours to copy.');
        return;
      }

      setCopiedDay({ label: day.format('ddd MMM DD'), entries });
    } catch (error) {
      console.error('Failed to copy day:', error);
      window.alert('Could not copy that day.');
    }
  };

  const pasteDay = async (dayIndex: number) => {
    setOpenMenuDay(null);
    if (!copiedDay) {
      return;
    }

    const date = currentWeekStart.add(dayIndex, 'day').format('YYYY-MM-DD');

    try {
      const response = await fetch('/api/day', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, entries: copiedDay.entries }),
      });
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      onDayPasted();
    } catch (error) {
      console.error('Failed to paste day:', error);
      window.alert('Could not paste the day.');
    }
  };

  return (
    <div className="fixed top-0 left-[340px] right-0 z-50 bg-white pt-[28px] pb-[0px]">
      {/* Page navigation header */}
      <div className="flex mb-[8px] items-center">
        {activePage === 'timetable' && (
          <>
            <div className="justify-center w-[40px] flex items-center">
              <div
                onClick={() => onChangeWeekOffset((prev) => prev - 1)}
                className="bg-white group hover:border hover:cursor-pointer hover:border-gray-400 duration-400 transition-all rounded-full w-[40px] h-[40px] flex items-center justify-center"
              >
                <ChevronLeft className="w-[24px] h-[24px] group-hover:cursor-pointer group-hover:scale-110" />
              </div>
            </div>
            <div className="justify-center w-[40px] flex items-center">
              <div
                onClick={() => onChangeWeekOffset((prev) => prev + 1)}
                className="bg-white group hover:border hover:cursor-pointer hover:border-gray-400 duration-400 transition-all rounded-full w-[40px] h-[40px] flex items-center justify-center"
              >
                <ChevronRight className="w-[24px] h-[24px] group-hover:cursor-pointer group-hover:scale-110" />
              </div>
            </div>
          </>
        )}
        <button
          type="button"
          onClick={() => onChangePage('routine')}
          className={`border border-[2px] border-solid border-[#777777] p-[4px] text-center cursor-pointer w-[160px] font-bold hover:bg-gray-100 ${
            activePage === 'routine' ? 'bg-gray-200' : ''
          }`}
        >
          <p className="mx-auto mix-blend-multiply ml-[2px] mt-[4px]">
            Compare Routine
          </p>
        </button>
      </div>
      {activePage === 'timetable' && (
        <div className="flex pl-10 pt-2">
          {days.map((day, dayIndex) => (
            <div key={dayIndex} className="w-[100px]">
              <div className="mb-[2px] flex items-center justify-center gap-[4px]">
                <h3 className="text-[16px]">{day}</h3>
                <DayMenu
                  dayName={day}
                  isOpen={openMenuDay === dayIndex}
                  canPaste={copiedDay !== null}
                  pasteLabel={copiedDay ? `Paste ${copiedDay.label}` : 'Paste day'}
                  onToggle={() => setOpenMenuDay((prev) => (prev === dayIndex ? null : dayIndex))}
                  onClose={() => setOpenMenuDay(null)}
                  onCopy={() => copyDay(dayIndex)}
                  onPaste={() => pasteDay(dayIndex)}
                />
              </div>
              <h3 className="text-[18px] font-bold mb-[10px] flex justify-center">
                {currentWeekStart.add(dayIndex, 'day').format('MMM DD')}
              </h3>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}