import { useState } from 'react';
import { Plus, X } from 'lucide-react';

export function SkillTagInput({
  label,
  skills,
  onChange,
  placeholder = 'Type a skill and press Enter',
  required = false,
  error,
}) {
  const [inputValue, setInputValue] = useState('');

  const addSkill = (raw) => {
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (items.length === 0) return;

    const existingLower = new Set(skills.map((s) => s.toLowerCase()));
    const next = [...skills];
    for (const item of items) {
      if (!existingLower.has(item.toLowerCase())) {
        next.push(item);
        existingLower.add(item.toLowerCase());
      }
    }
    onChange(next);
    setInputValue('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && skills.length > 0) {
      onChange(skills.slice(0, -1));
    }
  };

  const removeSkill = (skillToRemove) => {
    onChange(skills.filter((s) => s !== skillToRemove));
  };

  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
        {label}
        {required && <span className="ml-1 text-rose-400">*</span>}
      </label>

      <div className="flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`h-9 min-w-0 flex-1 rounded border bg-[#0A0A0B] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 transition-colors focus:outline-none focus:ring-1 focus:ring-emerald-500/40 ${
            error
              ? 'border-rose-500/70 focus:border-rose-400'
              : 'border-zinc-800 focus:border-emerald-500/70'
          }`}
        />
        <button
          type="button"
          onClick={() => addSkill(inputValue)}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {skills.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-200"
            >
              <span>{skill}</span>
              <button
                type="button"
                onClick={() => removeSkill(skill)}
                className="rounded p-0.5 text-emerald-300/80 hover:bg-emerald-500/20 hover:text-white transition-colors"
                aria-label={`Remove ${skill}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
