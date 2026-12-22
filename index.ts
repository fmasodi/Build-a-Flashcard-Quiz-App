interface FlashCard {
  questionText: string;
  questionAnswer: string;
}

class InvalidUserInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidUserInputError";
  }
}

const storageKey = "flashcard-quiz.cards";

const starterCards: FlashCard[] = [
  {
    questionText: "What does HTML stand for?",
    questionAnswer: "HyperText Markup Language.",
  },
  {
    questionText: "What does CSS control?",
    questionAnswer: "The presentation and layout of a webpage.",
  },
  {
    questionText: "What is a TypeScript interface?",
    questionAnswer: "It describes the shape of a value, such as the properties of an object.",
  },
];

function isFlashCard(value: unknown): value is FlashCard {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const card = value as Partial<FlashCard>;
  return (
    typeof card.questionText === "string" &&
    typeof card.questionAnswer === "string"
  );
}

function loadCards(): FlashCard[] {
  try {
    const saved = localStorage.getItem(storageKey);

    if (saved !== null) {
      const cards: unknown = JSON.parse(saved);

      if (Array.isArray(cards) && cards.every(isFlashCard)) {
        return cards;
      }
    }
  } catch {
    // Use starter cards if saved data cannot be read.
  }

  return [...starterCards];
}

const currentCards: FlashCard[] = loadCards();
let currentIndex = 0;

const flashcard = document.querySelector<HTMLButtonElement>("#flashcard")!;
const cardSide = document.querySelector<HTMLElement>("#card-side")!;
const cardText = document.querySelector<HTMLElement>("#card-text")!;
const cardHint = document.querySelector<HTMLElement>("#card-hint")!;
const cardCount = document.querySelector<HTMLElement>("#card-count")!;
const prevBtn = document.querySelector<HTMLButtonElement>("#prev-btn")!;
const nextBtn = document.querySelector<HTMLButtonElement>("#next-btn")!;
const deleteBtn = document.querySelector<HTMLButtonElement>("#delete-btn")!;
const entryForm = document.querySelector<HTMLFormElement>("#entry-form")!;
const frontText = document.querySelector<HTMLTextAreaElement>("#front-text")!;
const backText = document.querySelector<HTMLTextAreaElement>("#back-text")!;
const formError = document.querySelector<HTMLElement>("#form-error")!;

function saveCards(): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(currentCards));
  } catch {
    // Keep the deck usable for this session if storage is unavailable.
  }
}

function displayCard(flipped = false): void {
  const card = currentCards[currentIndex];

  flashcard.classList.toggle("flipped", flipped);
  flashcard.setAttribute("aria-pressed", String(flipped));
  flashcard.disabled = !card;
  deleteBtn.disabled = !card;
  prevBtn.disabled = currentIndex === 0;
  nextBtn.disabled = currentIndex >= currentCards.length - 1;

  if (!card) {
    cardSide.textContent = "";
    cardText.textContent = "Your deck is empty";
    cardHint.textContent = "Add a question and answer to get started.";
    cardCount.textContent = "0 cards";
    return;
  }

  cardSide.textContent = flipped ? "Answer" : "Question";
  cardText.textContent = flipped ? card.questionAnswer : card.questionText;
  cardHint.textContent = flipped
    ? "Click to show the question"
    : "Click to reveal the answer";
  cardCount.textContent = `Card ${currentIndex + 1} of ${currentCards.length}`;
}

flashcard.addEventListener("click", () => {
  const showAnswer = !flashcard.classList.contains("flipped");
  displayCard(showAnswer);
});

prevBtn.addEventListener("click", () => {
  currentIndex -= 1;
  displayCard();
});

nextBtn.addEventListener("click", () => {
  currentIndex += 1;
  displayCard();
});

deleteBtn.addEventListener("click", () => {
  currentCards.splice(currentIndex, 1);
  currentIndex = Math.max(0, currentIndex - 1);

  saveCards();
  displayCard();
});

function clearError(): void {
  formError.textContent = "";
  frontText.removeAttribute("aria-invalid");
  backText.removeAttribute("aria-invalid");
}

function readNewCard(): FlashCard {
  const questionText = frontText.value.trim();
  const questionAnswer = backText.value.trim();

  if (!questionText) {
    frontText.setAttribute("aria-invalid", "true");
    frontText.focus();
    throw new InvalidUserInputError("Please enter a question.");
  }

  if (!questionAnswer) {
    backText.setAttribute("aria-invalid", "true");
    backText.focus();
    throw new InvalidUserInputError("Please enter an answer.");
  }

  return { questionText, questionAnswer };
}

entryForm.addEventListener("input", clearError);

entryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearError();

  let newCard: FlashCard;

  try {
    newCard = readNewCard();
  } catch (error) {
    if (error instanceof InvalidUserInputError) {
      formError.textContent = error.message;
      return;
    }

    throw error;
  }

  currentCards.push(newCard);
  currentIndex = currentCards.length - 1;

  saveCards();
  displayCard();
  entryForm.reset();
  frontText.focus();
});

displayCard();
