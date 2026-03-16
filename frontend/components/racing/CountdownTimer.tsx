"use client";
import { useEffect, useState } from "react";

function getTimeLeft(target: string) {
  const diff = new Date(target).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, mins: 0, secs: 0, over: true };
  const days  = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins  = Math.floor((diff % 3600000)  / 60000);
  const secs  = Math.floor((diff % 60000)    / 1000);
  return { days, hours, mins, secs, over: false };
}

export default function CountdownTimer({ targetDate }: { targetDate: string }) {
  const [t, setT] = useState(() => getTimeLeft(targetDate));

  useEffect(() => {
    const id = setInterval(() => setT(getTimeLeft(targetDate)), 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  if (t.over) {
    return (
      <div className="text-center py-4">
        <span className="font-display font-700 text-xl uppercase tracking-widest text-[var(--accent-red)]">
          Race in Progress
        </span>
      </div>
    );
  }

  const units = [
    { label: "Days",  value: t.days },
    { label: "Hours", value: t.hours },
    { label: "Mins",  value: t.mins },
    { label: "Secs",  value: t.secs },
  ];

  return (
    <div className="grid grid-cols-4 gap-3">
      {units.map(({ label, value }) => (
        <div key={label} className="text-center">
          <div className="bg-[var(--bg-raised)] border border-white/6 rounded-sm py-4 px-2 mb-2">
            <span className="countdown-digit">
              {String(value).padStart(2, "0")}
            </span>
          </div>
          <span className="countdown-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
