import { Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import ReviewDay from './ReviewDay';
import dayjs from 'dayjs';
import { Subject } from './HourColors';

type WeekHoursProps = {
  selectedSubject: Subject | null;
  currentWeekStart: dayjs.Dayjs;
  hoursVersion: number;
};

type HourAssignment = {
  color: string;
  subjectName: string;
  subjectId: number;
};

export default function WeekHours({ selectedSubject, currentWeekStart, hoursVersion }: WeekHoursProps) {
  const [paintedHours, setPaintedHours] = useState<Record<string, HourAssignment>>({});
  const [reviewOpenDay, setReviewOpenDay] = useState<number | null>(null);
  const [dayRatings, setDayRatings] = useState<Record<number, number>>({});
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [reviewDayModalOpen, setReviewDayModalOpen] = useState<number | null>(null);

  const days = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  const weekStartDate = useMemo(() => currentWeekStart.format('YYYY-MM-DD'), [currentWeekStart]);

  const paintHourBox = async (dayIndex: number, hourIndex: number) => {
    if (!selectedSubject) {
      return;
    }

    const date = currentWeekStart.add(dayIndex, 'day').format('YYYY-MM-DD');
    const key = `${dayIndex}-${hourIndex}`;

    // Special handling for "Erase" - delete the hour entry
    if (selectedSubject.name === 'Erase') {
      // Optimistically update UI
      setPaintedHours((prev) => {
        const updated = { ...prev };
        delete updated[key];
        return updated;
      });

      // Delete from backend
      try {
        await fetch('/api/hour', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date, hour: hourIndex }),
        });
      } catch (error) {
        console.error('Failed to delete hour:', error);
      }
      return;
    }

    // Normal painting - requires subject to have an id
    if (!selectedSubject.id) {
      return;
    }

    // Optimistically update UI
    setPaintedHours((prev) => ({
      ...prev,
      [key]: { color: selectedSubject.color, subjectName: selectedSubject.name, subjectId: selectedSubject.id! },
    }));

    // Save to backend
    try {
      await fetch('/api/hour', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          hour: hourIndex,
          subjectId: selectedSubject.id,
        }),
      });
    } catch (error) {
      console.error('Failed to save hour:', error);
    }
  };

  const eraseHourBox = async (dayIndex: number, hourIndex: number) => {
    const date = currentWeekStart.add(dayIndex, 'day').format('YYYY-MM-DD');
    const key = `${dayIndex}-${hourIndex}`;

    // Optimistically update UI
    setPaintedHours((prev) => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });

    // Delete from backend
    try {
      await fetch('/api/hour', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, hour: hourIndex }),
      });
    } catch (error) {
      console.error('Failed to delete hour:', error);
    }
  };

  // Load week data from backend
  useEffect(() => {
    const loadWeekData = async () => {
      try {
        const response = await fetch(`/api/week?startDate=${weekStartDate}`);
        if (!response.ok) {
          setPaintedHours({});
          return;
        }

        const data: { entries: Array<{ date: string; hour: number; subjectName: string; color: string; subjectId: number }> } = await response.json();
        
        // Convert API response to paintedHours format
        const hours: Record<string, HourAssignment> = {};
        data.entries.forEach((entry) => {
          const daysDiff = dayjs(entry.date).diff(currentWeekStart, 'day');
          if (daysDiff >= 0 && daysDiff < 7) {
            const key = `${daysDiff}-${entry.hour}`;
            hours[key] = {
              color: entry.color,
              subjectName: entry.subjectName,
              subjectId: entry.subjectId,
            };
          }
        });

        setPaintedHours(hours);
      } catch (error) {
        console.error('Failed to load week data:', error);
        setPaintedHours({});
      }
    };

    loadWeekData();
  }, [weekStartDate, hoursVersion]);

  useEffect(() => {
    const loadDayRatings = async () => {
      const nextRatings: Record<number, number> = {};

      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        const date = currentWeekStart.add(dayIndex, 'day').format('YYYY-MM-DD');

        try {
          const response = await fetch(`/api/day-rating?date=${date}`);
          if (!response.ok) {
            continue;
          }

          const data: { rating: number | null } = await response.json();
          if (data.rating) {
            nextRatings[dayIndex] = data.rating;
          }
        } catch (error) {
          console.error('Failed to load day rating:', error);
        }
      }

      setDayRatings(nextRatings);
    };

    loadDayRatings();
  }, [weekStartDate]);

  const handleDayRating = async (dayIndex: number, rating: number) => {
    const date = currentWeekStart.add(dayIndex, 'day').format('YYYY-MM-DD');

    setDayRatings((prev) => ({ ...prev, [dayIndex]: rating }));
    setReviewOpenDay(null);
    setHoveredRating(null);

    try {
      await fetch('/api/day-rating', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, rating }),
      });
    } catch (error) {
      console.error('Failed to save day rating:', error);
    }
  };

  // User clicks then slides down to paint multiple hours:
  const [isPainting, setIsPainting] = useState(false);

  const handleMouseDown = (dayIndex: number, hourIndex: number) => {
    setIsPainting(true);
    paintHourBox(dayIndex, hourIndex);
  };

  const handleMouseEnter = (dayIndex: number, hourIndex: number) => {
    if (!isPainting) {
      return;
    }

    paintHourBox(dayIndex, hourIndex);
  };

  useEffect(() => {
    const handleMouseUp = () => setIsPainting(false);

    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, []);
  
  return (
    <div className="pt-[16px]">
      <div className="flex flex-row">
        <div className="text-right pr-[8px] pt-[14px] text-[12px] gap-[12px] flex flex-col">
          <div>1 am</div>
          <div>2 am</div>
          <div>3 am</div>
          <div>4 am</div>
          <div>5 am</div>
          <div>6 am</div>
          <div>7 am</div>
          <div>8 am</div>
          <div>9 am</div>
          <div>10 am</div>
          <div>11 am</div>
          <div>12 pm</div>
          <div>1 pm</div>
          <div>2 pm</div>
          <div>3 pm</div>
          <div>4 pm</div>
          <div>5 pm</div>
          <div>6 pm</div>
          <div>7 pm</div>
          <div>8 pm</div>
          <div>9 pm</div>
          <div>10 pm</div>
          <div>11 pm</div>
          <div>12 am</div>
        </div>

        {days.map((day, dayIndex) => (
          <div key={dayIndex} className="">
            {Array.from({ length: 24 }, (_, hourIndex) => (
              <div
                key={hourIndex}
                className="w-[100px] h-[30px] border border-solid border-black flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: paintedHours[`${dayIndex}-${hourIndex}`]?.color ?? '#ffffff' }}
                onMouseDown={() => handleMouseDown(dayIndex, hourIndex)}
                onMouseEnter={() => handleMouseEnter(dayIndex, hourIndex)}
                onMouseUp={() => setIsPainting(false)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  eraseHourBox(dayIndex, hourIndex);
                }}
                title={paintedHours[`${dayIndex}-${hourIndex}`]?.subjectName ?? `${day} - ${hourIndex}:00`}
              />
            ))}
            <div className="text-[16px] text-center mt-[4px] relative">
              <div
                className="relative inline-block"
                onMouseEnter={() => setReviewOpenDay(dayIndex)}
                onMouseLeave={() => {
                  setReviewOpenDay((prev) => (prev === dayIndex ? null : prev));
                  setHoveredRating(null);
                }}
              >
                <button
                  className="flex justify-center items-center hover:text-yellow-600 transition-colors"
                  onFocus={() => setReviewOpenDay(dayIndex)}
                  onBlur={() => setReviewOpenDay(null)}
                  aria-expanded={reviewOpenDay === dayIndex}
                >
                  Review {dayRatings[dayIndex] ? `(${dayRatings[dayIndex]}/5)` : '☆'}
                </button>

                {reviewOpenDay === dayIndex && (
                  <div
                    className="absolute left-1/2 bottom-[24px] z-20 flex flex-col -translate-x-1/2 items-center gap-[4px] rounded-md border border-gray-200 bg-white p-[8px] shadow-lg"
                    onMouseEnter={() => setReviewOpenDay(dayIndex)}
                    onMouseLeave={() => {
                      setReviewOpenDay(null);
                      setHoveredRating(null);
                    }}
                  >
                    <button 
                      onClick={() => setReviewDayModalOpen(dayIndex)}
                      className="text-[12px] border border-gray-300 px-[24px] py-[6px] font-medium text-gray-700
                      hover:bg-gray-100 transition-colors rounded-[4px] mb-[4px]"
                    >
                      Review Day
                    </button>
                    <div className="flex items-center gap-[4px]">
                      {Array.from({ length: 5 }, (_, index) => {
                        const starValue = index + 1;
                        const activeValue = hoveredRating ?? dayRatings[dayIndex] ?? 0;

                        return (
                          <button
                            key={starValue}
                            type="button"
                            aria-label={`Rate ${starValue} out of 5`}
                            className="p-[2px] transition-transform hover:scale-110"
                            onMouseEnter={() => setHoveredRating(starValue)}
                            onMouseLeave={() => setHoveredRating(null)}
                            onClick={() => handleDayRating(dayIndex, starValue)}
                          >
                            <Star
                              className={`h-[18px] w-[18px] ${starValue <= activeValue ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Review Day Modal - render once for all days */}
      {days.map((_day, dayIndex) => (
        <ReviewDay
          key={dayIndex}
          isOpen={reviewDayModalOpen === dayIndex}
          onClose={() => setReviewDayModalOpen(null)}
        />
      ))}
    </div>
  );
}