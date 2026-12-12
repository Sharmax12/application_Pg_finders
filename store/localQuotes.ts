import { create } from "zustand";
import { type RoomQuote, newQuote } from "../lib/localBudget";
type Quotes = { rooms: RoomQuote[]; update: (i: number, q: RoomQuote) => void };
export const useQuotes = create<Quotes>((set) => ({
  rooms: [newQuote(), newQuote()],
  update: (i, q) =>
    set((state) => ({
      rooms: state.rooms.map((room, n) => (i === n ? q : room)),
    })),
}));
export function clearQuotes() {
  useQuotes.setState({ rooms: [newQuote(), newQuote()] });
}
