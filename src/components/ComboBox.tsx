import { useId, useState, type KeyboardEvent } from "react";
import { Check, ChevronsUpDown } from "lucide-react";

type ComboBoxProps = {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function ComboBox({ label, options, value, onChange, placeholder }: ComboBoxProps) {
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const filteredOptions = options.filter((option) =>
    option.toLocaleLowerCase().includes(value.trim().toLocaleLowerCase()),
  );
  const hasExactMatch = options.some((option) =>
    option.toLocaleLowerCase() === value.trim().toLocaleLowerCase(),
  );
  const canCreate = Boolean(value.trim()) && !hasExactMatch;
  const optionCount = filteredOptions.length + Number(canCreate);

  function choose(option: string) {
    onChange(option);
    setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && optionCount > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index + 1) % optionCount);
    } else if (event.key === "ArrowUp" && optionCount > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index - 1 + optionCount) % optionCount);
    } else if (event.key === "Enter" && isOpen && optionCount > 0) {
      event.preventDefault();
      if (activeIndex < filteredOptions.length) choose(filteredOptions[activeIndex]);
      else choose(value.trim());
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  }

  return (
    <div
      className="combobox"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      <label htmlFor={`${listId}-input`}>{label}</label>
      <div className="combobox-control">
        <input
          id={`${listId}-input`}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={isOpen && optionCount ? `${listId}-option-${activeIndex}` : undefined}
          aria-label={label}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setActiveIndex(0);
          }}
          onChange={(event) => {
            onChange(event.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Show ${label.toLocaleLowerCase()} options`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setIsOpen((open) => !open)}
        >
          <ChevronsUpDown size={15} />
        </button>
      </div>
      {isOpen && (
        <div className="combobox-popover">
          <ul id={listId} role="listbox" aria-label={`${label} options`}>
            {filteredOptions.map((option, index) => (
              <li
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={value === option}
                key={option}
                className={index === activeIndex ? "is-active" : ""}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                <Check size={15} className={value === option ? "combobox-check is-selected" : "combobox-check"} />
                <span>{option}</span>
              </li>
            ))}
            {canCreate && (
              <li
                id={`${listId}-option-${filteredOptions.length}`}
                role="option"
                aria-selected={false}
                className={activeIndex === filteredOptions.length ? "is-active" : ""}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(value.trim())}
              >
                <span className="combobox-create">Add “{value.trim()}”</span>
              </li>
            )}
            {optionCount === 0 && <li className="combobox-empty">No groups found.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
