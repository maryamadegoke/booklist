(() => {
  const STORAGE_KEY = "simple-book-list-v1";

  const elements = {
    totalCount: document.getElementById("total-count"),
    totalLabel: document.getElementById("total-label"),
    bookForm: document.getElementById("book-form"),
    titleInput: document.getElementById("title-input"),
    authorInput: document.getElementById("author-input"),
    addError: document.getElementById("add-error"),
    searchInput: document.getElementById("search-input"),
    clearSearchBtn: document.getElementById("clear-search"),
    searchSummary: document.getElementById("search-summary"),
    bookList: document.getElementById("book-list"),
    emptyState: document.getElementById("empty-state"),
    emptyTitle: document.getElementById("empty-title"),
    emptyMessage: document.getElementById("empty-message"),
    emptyClearBtn: document.getElementById("empty-clear-btn"),
    editModal: document.getElementById("edit-modal"),
    editForm: document.getElementById("edit-form"),
    editId: document.getElementById("edit-id"),
    editTitleInput: document.getElementById("edit-title-input"),
    editAuthorInput: document.getElementById("edit-author-input"),
    editError: document.getElementById("edit-error"),
    deleteModal: document.getElementById("delete-modal"),
    deleteBookTitle: document.getElementById("delete-book-title"),
    confirmDeleteBtn: document.getElementById("confirm-delete-btn"),
  };

  let books = loadBooks();
  let pendingDeleteId = null;
  let lastFocusedElement = null;

  function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `book-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function loadBooks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.author === "string" &&
          typeof item.read === "boolean"
      );
    } catch {
      return [];
    }
  }

  function saveBooks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }

  function showError(errorEl, message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function clearError(errorEl) {
    errorEl.textContent = "";
    errorEl.hidden = true;
  }

  function getSelectedRadioValue(name, fallback) {
    const checked = document.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : fallback;
  }

  function setRadioValue(name, value) {
    const target = document.querySelector(`input[name="${name}"][value="${value}"]`);
    if (target) target.checked = true;
  }

  function getFilteredBooks() {
    const query = elements.searchInput.value.trim().toLowerCase();
    if (!query) return books;
    return books.filter(
      (book) =>
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query)
    );
  }

  function renderTotal() {
    const count = books.length;
    elements.totalCount.textContent = String(count);
    elements.totalLabel.textContent = count === 1 ? "book total" : "books total";
  }

  function createBookElement(book) {
    const li = document.createElement("li");
    li.className = "book-item";
    li.dataset.id = book.id;

    const info = document.createElement("div");
    info.className = "book-info";

    const title = document.createElement("h3");
    title.className = "book-title";
    title.textContent = book.title;

    const author = document.createElement("p");
    author.className = "book-author";
    author.textContent = `by ${book.author}`;

    info.append(title, author);

    const controls = document.createElement("div");
    controls.className = "book-controls";

    const statusBtn = document.createElement("button");
    statusBtn.type = "button";
    statusBtn.className = `status-badge ${book.read ? "is-read" : "is-unread"}`;
    statusBtn.dataset.action = "toggle";
    statusBtn.textContent = book.read ? "Read" : "Not read";
    statusBtn.setAttribute(
      "aria-label",
      `Mark "${book.title}" as ${book.read ? "not read" : "read"}`
    );

    const actions = document.createElement("div");
    actions.className = "book-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary btn-sm";
    editBtn.dataset.action = "edit";
    editBtn.textContent = "Edit";
    editBtn.setAttribute("aria-label", `Edit "${book.title}"`);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger-outline btn-sm";
    deleteBtn.dataset.action = "delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("aria-label", `Delete "${book.title}"`);

    actions.append(editBtn, deleteBtn);
    controls.append(statusBtn, actions);
    li.append(info, controls);

    return li;
  }

  function render() {
    renderTotal();

    const query = elements.searchInput.value.trim();
    const filtered = getFilteredBooks();

    elements.clearSearchBtn.hidden = query.length === 0;
    elements.bookList.textContent = "";

    if (query.length > 0 && books.length > 0) {
      const noun = filtered.length === 1 ? "book" : "books";
      elements.searchSummary.textContent = `Showing ${filtered.length} ${noun} for "${query}"`;
      elements.searchSummary.hidden = false;
    } else {
      elements.searchSummary.hidden = true;
    }

    if (filtered.length === 0) {
      elements.emptyState.hidden = false;
      if (books.length === 0) {
        elements.emptyTitle.textContent = "Your bookshelf is empty";
        elements.emptyMessage.textContent =
          "Add your first book above to start building your reading list.";
        elements.emptyClearBtn.hidden = true;
      } else {
        elements.emptyTitle.textContent = "No matching books";
        elements.emptyMessage.textContent = `Nothing matched "${query}". Try a different title or author.`;
        elements.emptyClearBtn.hidden = false;
      }
      return;
    }

    elements.emptyState.hidden = true;
    const fragment = document.createDocumentFragment();
    for (const book of filtered) {
      fragment.appendChild(createBookElement(book));
    }
    elements.bookList.appendChild(fragment);
  }

  function openModal(modal, focusTarget) {
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    if (focusTarget) {
      focusTarget.focus();
    }
  }

  function closeModal(modal) {
    modal.hidden = true;
    if (modal === elements.deleteModal) {
      pendingDeleteId = null;
    }
    if (modal === elements.editModal) {
      clearError(elements.editError);
    }
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function handleAddBook(event) {
    event.preventDefault();
    const title = elements.titleInput.value.trim();
    const author = elements.authorInput.value.trim();

    if (!title && !author) {
      showError(elements.addError, "Please enter a title and an author.");
      elements.titleInput.focus();
      return;
    }
    if (!title) {
      showError(elements.addError, "Please enter the book title.");
      elements.titleInput.focus();
      return;
    }
    if (!author) {
      showError(elements.addError, "Please enter the author's name.");
      elements.authorInput.focus();
      return;
    }

    clearError(elements.addError);

    const newBook = {
      id: generateId(),
      title,
      author,
      read: getSelectedRadioValue("status", "unread") === "read",
    };

    books.unshift(newBook);
    saveBooks();

    elements.bookForm.reset();
    setRadioValue("status", "unread");
    render();
    elements.titleInput.focus();
  }

  function openEditModal(book) {
    elements.editId.value = book.id;
    elements.editTitleInput.value = book.title;
    elements.editAuthorInput.value = book.author;
    setRadioValue("edit-status", book.read ? "read" : "unread");
    clearError(elements.editError);
    openModal(elements.editModal, elements.editTitleInput);
    elements.editTitleInput.select();
  }

  function handleSaveEdit(event) {
    event.preventDefault();
    const id = elements.editId.value;
    const title = elements.editTitleInput.value.trim();
    const author = elements.editAuthorInput.value.trim();

    if (!title && !author) {
      showError(elements.editError, "Please enter a title and an author.");
      elements.editTitleInput.focus();
      return;
    }
    if (!title) {
      showError(elements.editError, "Please enter the book title.");
      elements.editTitleInput.focus();
      return;
    }
    if (!author) {
      showError(elements.editError, "Please enter the author's name.");
      elements.editAuthorInput.focus();
      return;
    }

    const book = books.find((item) => item.id === id);
    if (book) {
      book.title = title;
      book.author = author;
      book.read = getSelectedRadioValue("edit-status", "unread") === "read";
      saveBooks();
      render();
    }

    closeModal(elements.editModal);
  }

  function openDeleteModal(book) {
    pendingDeleteId = book.id;
    elements.deleteBookTitle.textContent = `"${book.title}"`;
    openModal(elements.deleteModal, elements.confirmDeleteBtn);
  }

  function handleConfirmDelete() {
    if (!pendingDeleteId) return;
    books = books.filter((item) => item.id !== pendingDeleteId);
    saveBooks();
    closeModal(elements.deleteModal);
    render();
  }

  function handleListClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const item = button.closest(".book-item");
    if (!item) return;

    const book = books.find((entry) => entry.id === item.dataset.id);
    if (!book) return;

    const action = button.dataset.action;
    if (action === "toggle") {
      book.read = !book.read;
      saveBooks();
      render();
    } else if (action === "edit") {
      openEditModal(book);
    } else if (action === "delete") {
      openDeleteModal(book);
    }
  }

  function clearSearch() {
    elements.searchInput.value = "";
    render();
    elements.searchInput.focus();
  }

  // Event listeners
  elements.bookForm.addEventListener("submit", handleAddBook);
  elements.editForm.addEventListener("submit", handleSaveEdit);
  elements.confirmDeleteBtn.addEventListener("click", handleConfirmDelete);
  elements.bookList.addEventListener("click", handleListClick);

  elements.titleInput.addEventListener("input", () => clearError(elements.addError));
  elements.authorInput.addEventListener("input", () => clearError(elements.addError));
  elements.editTitleInput.addEventListener("input", () => clearError(elements.editError));
  elements.editAuthorInput.addEventListener("input", () => clearError(elements.editError));

  elements.searchInput.addEventListener("input", render);
  elements.clearSearchBtn.addEventListener("click", clearSearch);
  elements.emptyClearBtn.addEventListener("click", clearSearch);

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.closeModal);
      if (target) closeModal(target);
    });
  });

  [elements.editModal, elements.deleteModal].forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeModal(modal);
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!elements.editModal.hidden) {
      closeModal(elements.editModal);
    } else if (!elements.deleteModal.hidden) {
      closeModal(elements.deleteModal);
    }
  });

  // Initial render
  render();
})();
