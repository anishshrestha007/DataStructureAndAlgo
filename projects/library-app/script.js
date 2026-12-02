// ---------- Data ----------

let nextId = 1;
function makeId() {
  return window.crypto && crypto.randomUUID ? crypto.randomUUID() : "book-" + Date.now() + "-" + nextId++;
}

class Book {
  constructor(author = "Unknown", title = "Unknown", noOfPages = 0, read = false, id = makeId()) {
    // Each book gets its own id, so two books may share a title and
    // titles with quotes or spaces don't break anything.
    this.id = id;
    this.author = author;
    this.title = title;
    this.noOfPages = noOfPages;
    this.read = read;
  }

  toggleRead() {
    this.read = !this.read;
  }
}

const STORAGE_KEY = "library-app:books";

class Library {
  constructor() {
    this.books = [];
  }

  // Returns an error message, or null when the book was added.
  addBook(title, author, noOfPages, read) {
    const newBook = new Book(author, title, noOfPages, read);
    if (this.hasSimilarBook(newBook)) {
      return `"${title}" by ${author} is already in your library.`;
    }
    this.books.unshift(newBook); // newest first
    this.save();
    return null;
  }

  removeBook(id) {
    const bookIndex = this.books.findIndex((x) => x.id === id);
    if (bookIndex >= 0) {
      const [removed] = this.books.splice(bookIndex, 1);
      this.save();
      return { book: removed, index: bookIndex };
    }
    return null;
  }

  restoreBook(book, index) {
    this.books.splice(index, 0, book);
    this.save();
  }

  getBook(id) {
    return this.books.find((x) => x.id === id);
  }

  toggleRead(id) {
    const book = this.getBook(id);
    if (book) {
      book.toggleRead();
      this.save();
    }
  }

  // Same title and author (ignoring case and extra spaces) counts as a duplicate.
  hasSimilarBook(newBook) {
    const key = (b) => (b.title + "|" + b.author).trim().toLowerCase().replace(/\s+/g, " ");
    return this.books.some((x) => key(x) === key(newBook));
  }

  stats() {
    const read = this.books.filter((b) => b.read).length;
    return { total: this.books.length, read, unread: this.books.length - read };
  }

  // localStorage keeps the library between visits. It can be blocked
  // (private mode), so failures are ignored and the app still works.
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.books));
    } catch (e) {
      /* not saved */
    }
  }

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!Array.isArray(saved)) return false;
      this.books = saved.map((b) => new Book(b.author, b.title, b.noOfPages, b.read, b.id));
      return true;
    } catch (e) {
      return false;
    }
  }
}

// ---------- Display ----------

const list = document.getElementById("book-list");
const emptyState = document.getElementById("empty-state");
const statsElement = document.getElementById("stats");
const filterButtons = document.querySelectorAll("[data-filter]");
const dialog = document.getElementById("book-dialog");
const form = document.getElementById("book-form");
const formError = document.getElementById("form-error");
const toast = document.getElementById("toast");

let filter = "all";

// A stable colour per title, so each "cover" looks different.
function coverColour(title) {
  let hash = 0;
  for (const ch of title) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${hash} 55% 45%)`;
}

// Cards are built with textContent, never innerHTML, so whatever the
// user types is shown as plain text and can't inject HTML.
function buildCard(book) {
  const card = document.createElement("article");
  card.className = "book" + (book.read ? " is-read" : "");
  card.dataset.id = book.id;

  const cover = document.createElement("div");
  cover.className = "cover";
  cover.style.setProperty("--cover", coverColour(book.title));
  cover.setAttribute("aria-hidden", "true");
  cover.textContent = book.title.charAt(0).toUpperCase();

  const body = document.createElement("div");
  body.className = "book-body";

  const title = document.createElement("h2");
  title.textContent = book.title;
  const author = document.createElement("p");
  author.className = "author";
  author.textContent = book.author;
  const pages = document.createElement("p");
  pages.className = "pages";
  pages.textContent = `${Number(book.noOfPages).toLocaleString()} pages`;

  const actions = document.createElement("div");
  actions.className = "book-actions";

  const readButton = document.createElement("button");
  readButton.type = "button";
  readButton.className = "read-toggle";
  readButton.dataset.action = "toggle";
  readButton.setAttribute("aria-pressed", String(book.read));
  readButton.textContent = book.read ? "Read" : "Not read yet";
  readButton.setAttribute("aria-label", `${book.title}: ${book.read ? "read" : "not read yet"}. Toggle`);

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "remove";
  removeButton.dataset.action = "remove";
  removeButton.textContent = "Remove";
  removeButton.setAttribute("aria-label", `Remove ${book.title}`);

  actions.append(readButton, removeButton);
  body.append(title, author, pages, actions);
  card.append(cover, body);
  return card;
}

// The page is always redrawn from library.books, so the data and
// what you see can never drift apart.
function render() {
  const books = library.books.filter(
    (b) => filter === "all" || (filter === "read" ? b.read : !b.read)
  );
  list.replaceChildren(...books.map(buildCard));

  const { total, read, unread } = library.stats();
  statsElement.textContent = `${total} ${total === 1 ? "book" : "books"} · ${read} read · ${unread} to read`;

  filterButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));

  document.getElementById("empty-wrap").hidden = books.length > 0;
  document.getElementById("empty-add").hidden = total > 0;
  emptyState.textContent =
    total === 0
      ? "Your library is empty. Add your first book to get started."
      : filter === "read"
        ? "You haven't marked any books as read yet."
        : "Nothing left to read. Nice work!";
}

let toastTimer;
function showToast(message, undo) {
  toast.replaceChildren(document.createTextNode(message));
  if (undo) {
    const undoButton = document.createElement("button");
    undoButton.type = "button";
    undoButton.textContent = "Undo";
    undoButton.addEventListener("click", () => {
      undo();
      hideToast();
    });
    toast.append(undoButton);
  }
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
}
function hideToast() {
  toast.hidden = true;
}

// ---------- Events ----------

list.addEventListener("click", (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const id = button.closest(".book").dataset.id;

  if (button.dataset.action === "toggle") {
    library.toggleRead(id);
    render();
    list.querySelector(`[data-id="${CSS.escape(id)}"] .read-toggle`)?.focus();
  } else if (button.dataset.action === "remove") {
    const removed = library.removeBook(id);
    render();
    if (removed) {
      showToast(`Removed "${removed.book.title}".`, () => {
        library.restoreBook(removed.book, removed.index);
        render();
      });
    }
  }
});

filterButtons.forEach((button) =>
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    render();
  })
);

function handleAddBook() {
  form.reset();
  formError.hidden = true;
  dialog.showModal();
  form.elements.title.focus();
}

document.getElementById("add-book-button").addEventListener("click", handleAddBook);
document.getElementById("empty-add").addEventListener("click", handleAddBook);
document.getElementById("cancel-button").addEventListener("click", () => dialog.close());

form.addEventListener("submit", (e) => {
  e.preventDefault();
  // Browser validation (required, min, max) shows its own messages.
  if (!form.reportValidity()) return;

  const title = form.elements.title.value.trim();
  const author = form.elements.author.value.trim();
  const pages = Number(form.elements.noOfPages.value);
  const read = form.elements.read.checked;

  const error = library.addBook(title, author, pages, read);
  if (error) {
    formError.textContent = error;
    formError.hidden = false;
    form.elements.title.focus();
    return;
  }

  dialog.close();
  if (filter !== "all") filter = "all";
  render();
  showToast(`Added "${title}".`);
});

// ---------- Start ----------

const library = new Library();

// Sample books only on the very first visit.
if (!library.load()) {
  library.addBook("Harry Potter and the Philosopher's Stone", "J. K. Rowling", 223, true);
  library.addBook("A Game of Thrones", "George R. R. Martin", 694, true);
  library.addBook("The Hobbit", "J. R. R. Tolkien", 310, false);
}
render();
