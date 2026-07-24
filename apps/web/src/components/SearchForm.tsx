import { useState } from "react";

type Props = {
  onSubmit: (invention: string) => void;
  isLoading: boolean;
};

export function SearchForm({ onSubmit, isLoading }: Props) {
  const [invention, setInvention] = useState("");

  return (
    <form
      className="filing-card"
      onSubmit={(e) => {
        e.preventDefault();
        if (invention.trim().length < 10) return;
        onSubmit(invention.trim());
      }}
    >
      <textarea
        value={invention}
        onChange={(e) => setInvention(e.target.value)}
        placeholder="Describe your invention in plain English..."
        rows={4}
        disabled={isLoading}
      />
      <div>
        <button type="submit" disabled={isLoading || invention.trim().length < 10}>
          {isLoading ? "Searching…" : "Check Prior Art"}
        </button>
      </div>
    </form>
  );
}
