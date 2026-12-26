(() => {
  const STORAGE_KEY = "simple-book-list-v1";
  const COVER_PALETTES = [
    ["#2d6a4f", "#1b4332", "#f4f1ea"],
    ["#3d5a80", "#293241", "#f4f1ea"],
    ["#8d5524", "#5c3415", "#faf3e8"],
    ["#6d4c41", "#4e342e", "#f7f1ea"],
    ["#7a4457", "#512b38", "#f9f1f4"],
    ["#4a5d4e", "#2f3d32", "#f2f4ef"],
    ["#9c6644", "#70452b", "#fbf5ee"],
    ["#455a64", "#2b3940", "#f1f5f7"],
  ];

  const elements = {
    totalCount: document.getElementById("total-count"),
    totalLabel: document.getElementById("total-label"),
    bookForm: document.getElementById("book-form"),
    titleInput: document.getElementById("title-input"),
    authorInput: document.getElementById("author-input"),
    imageUrlInput: document.getElementById("image-url-input"),
    imageFileInput: document.getElementById("image-file-input"),
    addCoverPreview: document.getElementById("add-cover-preview"),
    addClearImage: document.getElementById("add-clear-image"),
    addStarPicker: document.getElementById("add-star-picker"),
    addRatingReadout: document.getElementById("add-rating-readout"),
    addClearRating: document.getElementById("add-clear-rating"),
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
    editImageUrlInput: document.getElementById("edit-image-url-input"),
    editImageFileInput: document.getElementById("edit-image-file-input"),
    editCoverPreview: document.getElementById("edit-cover-preview"),
    editClearImage: document.getElementById("edit-clear-image"),
    editStarPicker: document.getElementById("edit-star-picker"),
    editRatingReadout: document.getElementById("edit-rating-readout"),
    editClearRating: document.getElementById("edit-clear-rating"),
    editError: document.getElementById("edit-error"),
    deleteModal: document.getElementById("delete-modal"),
    deleteBookTitle: document.getElementById("delete-book-title"),
    confirmDeleteBtn: document.getElementById("confirm-delete-btn"),
  };

  let books = loadBooks();
  let pendingDeleteId = null;
  let lastFocusedElement = null;

  let addRating = 0;
  let addUploadedImage = "";
  let editRating = 0;
  let editUploadedImage = "";
  let editOriginalImage = "";
  let editOriginalImageSource = "none";

  function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `book-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function clampRating(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(5, Math.round(num)));
  }

  function isSafeImageUrl(url) {
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i.test(trimmed)) {
      return true;
    }
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }

  function escapeXml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function hashString(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
      hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    }
    return hash;
  }

  function createFallbackCover(title, author) {
    const cleanTitle = (title || "Book").trim();
    const cleanAuthor = (author || "").trim();
    const palette = COVER_PALETTES[hashString(cleanTitle) % COVER_PALETTES.length];
    const [bgTop, bgBottom, ink] = palette;

    const words = cleanTitle.split(/\s+/).filter(Boolean);
    const lines = [];
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (next.length > 12 && current) {
        lines.push(current);
        current = word;
        if (lines.length === 2) break;
      } else {
        current = next;
      }
    }
    if (lines.length < 3 && current) {
      lines.push(current);
    }
    const displayLines = lines.map((line) =>
      line.length > 13 ? `${line.slice(0, 12)}…` : line
    );

    const startY = displayLines.length === 1 ? 82 : displayLines.length === 2 ? 74 : 66;
    const titleSvg = displayLines
      .map(
        (line, index) =>
          `<text x="64" y="${startY + index * 18}" text-anchor="middle" fill="${ink}" font-family="Georgia, serif" font-size="14" font-weight="700">${escapeXml(line)}</text>`
      )
      .join("");

    const shortAuthor =
      cleanAuthor.length > 15 ? `${cleanAuthor.slice(0, 14)}…` : cleanAuthor;
    const authorSvg = shortAuthor
      ? `<text x="64" y="148" text-anchor="middle" fill="${ink}" fill-opacity="0.82" font-family="Arial, sans-serif" font-size="8.5">${escapeXml(shortAuthor)}</text>`
      : "";

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 176" width="120" height="176">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bgTop}"/>
          <stop offset="100%" stop-color="${bgBottom}"/>
        </linearGradient>
      </defs>
      <rect width="120" height="176" fill="url(#g)"/>
      <rect x="0" y="0" width="9" height="176" fill="#000" fill-opacity="0.22"/>
      <line x1="10" y1="0" x2="10" y2="176" stroke="${ink}" stroke-opacity="0.22" stroke-width="1"/>
      <rect x="19" y="18" width="90" height="140" rx="3" fill="none" stroke="${ink}" stroke-opacity="0.28" stroke-width="1"/>
      <circle cx="64" cy="39" r="3" fill="${ink}" fill-opacity="0.55"/>
      ${titleSvg}
      ${authorSvg}
    </svg>`;

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function loadBooks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item) =>
            item &&
            typeof item.id === "string" &&
            typeof item.title === "string" &&
            typeof item.author === "string" &&
            typeof item.read === "boolean"
        )
        .map((item) => {
          const safeImage = isSafeImageUrl(item.image) ? item.image.trim() : "";
          const source =
            safeImage && (item.imageSource === "custom" || item.imageSource === "auto")
              ? item.imageSource
              : safeImage
                ? "custom"
                : "none";
          return {
            id: item.id,
            title: item.title,
            author: item.author,
            read: item.read,
            rating: clampRating(item.rating),
            image: safeImage,
            imageSource: source,
          };
        });
    } catch {
      return [];
    }
  }

  function saveBooks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
      return true;
    } catch {
      return false;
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

  function createStarSvg() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(ns, "path");
    path.setAttribute(
      "d",
      "M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"
    );
    path.setAttribute("fill", "currentColor");
    svg.appendChild(path);
    return svg;
  }

  function paintStarButtons(container, activeValue, previewValue = 0) {
    const buttons = container.querySelectorAll(".star-btn");
    buttons.forEach((btn) => {
      const val = Number(btn.dataset.value);
      const isPreview = previewValue > 0 && val <= previewValue;
      const isFilled = previewValue === 0 && val <= activeValue;
      btn.classList.toggle("is-filled", isFilled);
      btn.classList.toggle("is-preview", isPreview);
      btn.setAttribute("aria-pressed", val <= activeValue ? "true" : "false");
    });
  }

  function createStarPicker(container, readoutEl, clearBtn, getRating, setRating) {
    container.textContent = "";
    for (let value = 1; value <= 5; value += 1) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "star-btn";
      btn.dataset.value = String(value);
      btn.setAttribute("aria-label", `Rate ${value} out of 5 stars`);
      btn.appendChild(createStarSvg());

      btn.addEventListener("click", () => {
        setRating(value);
        sync();
      });

      btn.addEventListener("mouseenter", () => {
        paintStarButtons(container, getRating(), value);
      });

      btn.addEventListener("focus", () => {
        paintStarButtons(container, getRating(), value);
      });

      container.appendChild(btn);
    }

    container.addEventListener("mouseleave", () => {
      paintStarButtons(container, getRating(), 0);
    });

    container.addEventListener("focusout", () => {
      paintStarButtons(container, getRating(), 0);
    });

    clearBtn.addEventListener("click", () => {
      setRating(0);
      sync();
    });

    function sync() {
      const current = getRating();
      paintStarButtons(container, current, 0);
      readoutEl.textContent = current > 0 ? `${current} / 5` : "Unrated";
      clearBtn.hidden = current === 0;
    }

    sync();
    return sync;
  }

  const syncAddStars = createStarPicker(
    elements.addStarPicker,
    elements.addRatingReadout,
    elements.addClearRating,
    () => addRating,
    (value) => {
      addRating = value;
    }
  );

  const syncEditStars = createStarPicker(
    elements.editStarPicker,
    elements.editRatingReadout,
    elements.editClearRating,
    () => editRating,
    (value) => {
      editRating = value;
    }
  );

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("Please choose a valid image file."));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read that image file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Could not load that image file."));
        img.onload = () => {
          const maxWidth = 240;
          const maxHeight = 360;
          const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Could not process that image."));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.8));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function updateCoverPreview(imgEl, clearBtn, title, author, customSource) {
    const fallback = createFallbackCover(title, author);
    const hasCustom = Boolean(customSource);
    clearBtn.hidden = !hasCustom;

    if (customSource && isSafeImageUrl(customSource)) {
      imgEl.onerror = () => {
        imgEl.onerror = null;
        imgEl.src = fallback;
      };
      imgEl.src = customSource;
    } else {
      imgEl.onerror = null;
      imgEl.src = fallback;
    }
  }

  function getAddImageCandidate() {
    if (addUploadedImage) return addUploadedImage;
    return elements.imageUrlInput.value.trim();
  }

  function syncAddCoverPreview() {
    updateCoverPreview(
      elements.addCoverPreview,
      elements.addClearImage,
      elements.titleInput.value,
      elements.authorInput.value,
      getAddImageCandidate()
    );
  }

  function getEditImageCandidate() {
    if (editUploadedImage) return editUploadedImage;
    const url = elements.editImageUrlInput.value.trim();
    if (url) return url;
    return editOriginalImageSource === "auto" ? editOriginalImage : "";
  }

  function syncEditCoverPreview() {
    const hasCustomOrAuto = Boolean(
      editUploadedImage ||
        elements.editImageUrlInput.value.trim() ||
        (editOriginalImageSource === "auto" && editOriginalImage)
    );
    updateCoverPreview(
      elements.editCoverPreview,
      elements.editClearImage,
      elements.editTitleInput.value,
      elements.editAuthorInput.value,
      hasCustomOrAuto ? getEditImageCandidate() : ""
    );
  }

  async function fetchBookCover(bookId, title, author) {
    if (typeof fetch !== "function") return;
    try {
      const params = new URLSearchParams({
        title,
        author,
        limit: "1",
        fields: "cover_i",
      });
      const response = await fetch(`https://openlibrary.org/search.json?${params.toString()}`);
      if (!response.ok) return;
      const data = await response.json();
      const coverId = data && Array.isArray(data.docs) && data.docs[0] ? data.docs[0].cover_i : null;
      if (!coverId) return;

      const book = books.find((item) => item.id === bookId);
      if (
        !book ||
        book.imageSource !== "none" ||
        book.image ||
        book.title !== title ||
        book.author !== author
      ) {
        return;
      }

      book.image = `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`;
      book.imageSource = "auto";
      saveBooks();
      render();
    } catch {
      // Offline or blocked; keep generated fallback cover
    }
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

    const main = document.createElement("div");
    main.className = "book-main";

    const cover = document.createElement("img");
    cover.className = "book-cover";
    cover.width = 58;
    cover.height = 86;
    cover.loading = "lazy";
    cover.alt = `Cover for ${book.title}`;
    const fallback = createFallbackCover(book.title, book.author);
    if (book.image && isSafeImageUrl(book.image)) {
      cover.addEventListener(
        "error",
        () => {
          cover.src = fallback;
        },
        { once: true }
      );
      cover.src = book.image;
    } else {
      cover.src = fallback;
    }

    const info = document.createElement("div");
    info.className = "book-info";

    const title = document.createElement("h3");
    title.className = "book-title";
    title.textContent = book.title;

    const author = document.createElement("p");
    author.className = "book-author";
    author.textContent = `by ${book.author}`;

    const ratingRow = document.createElement("div");
    ratingRow.className = "book-rating-row";

    const stars = document.createElement("div");
    stars.className = "book-stars";
    stars.setAttribute("role", "group");
    stars.setAttribute("aria-label", `Rating for "${book.title}"`);

    for (let value = 1; value <= 5; value += 1) {
      const starBtn = document.createElement("button");
      starBtn.type = "button";
      starBtn.className = `star-btn${value <= book.rating ? " is-filled" : ""}`;
      starBtn.dataset.action = "rate";
      starBtn.dataset.value = String(value);
      starBtn.setAttribute(
        "aria-label",
        `Rate "${book.title}" ${value} out of 5 stars`
      );
      starBtn.setAttribute("aria-pressed", value <= book.rating ? "true" : "false");
      starBtn.appendChild(createStarSvg());
      stars.appendChild(starBtn);
    }

    const ratingText = document.createElement("span");
    ratingText.className = "book-rating-text";
    ratingText.textContent = book.rating > 0 ? `${book.rating}/5` : "Unrated";

    ratingRow.append(stars, ratingText);
    info.append(title, author, ratingRow);
    main.append(cover, info);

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
    li.append(main, controls);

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
    const urlInput = elements.imageUrlInput.value.trim();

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
    if (!addUploadedImage && urlInput && !isSafeImageUrl(urlInput)) {
      showError(elements.addError, "Please enter a valid image URL starting with http:// or https://.");
      elements.imageUrlInput.focus();
      return;
    }

    clearError(elements.addError);

    const customImage = addUploadedImage || urlInput;
    const newBook = {
      id: generateId(),
      title,
      author,
      read: getSelectedRadioValue("status", "unread") === "read",
      rating: clampRating(addRating),
      image: customImage,
      imageSource: customImage ? "custom" : "none",
    };

    books.unshift(newBook);
    const saved = saveBooks();
    if (!saved && customImage.startsWith("data:")) {
      books.shift();
      showError(elements.addError, "Browser storage is full. Try removing an image or using an image URL.");
      return;
    }

    elements.bookForm.reset();
    setRadioValue("status", "unread");
    addRating = 0;
    addUploadedImage = "";
    elements.imageFileInput.value = "";
    syncAddStars();
    syncAddCoverPreview();
    render();
    elements.titleInput.focus();

    if (!customImage) {
      fetchBookCover(newBook.id, newBook.title, newBook.author);
    }
  }

  function openEditModal(book) {
    elements.editId.value = book.id;
    elements.editTitleInput.value = book.title;
    elements.editAuthorInput.value = book.author;
    setRadioValue("edit-status", book.read ? "read" : "unread");
    editRating = clampRating(book.rating);
    editOriginalImage = book.image || "";
    editOriginalImageSource = book.imageSource || "none";
    editUploadedImage =
      book.image && book.image.startsWith("data:") ? book.image : "";
    elements.editImageUrlInput.value =
      book.image && !book.image.startsWith("data:") ? book.image : "";
    elements.editImageFileInput.value = "";

    clearError(elements.editError);
    syncEditStars();
    syncEditCoverPreview();
    openModal(elements.editModal, elements.editTitleInput);
    elements.editTitleInput.select();
  }

  function handleSaveEdit(event) {
    event.preventDefault();
    const id = elements.editId.value;
    const title = elements.editTitleInput.value.trim();
    const author = elements.editAuthorInput.value.trim();
    const urlInput = elements.editImageUrlInput.value.trim();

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
    if (!editUploadedImage && urlInput && !isSafeImageUrl(urlInput)) {
      showError(elements.editError, "Please enter a valid image URL starting with http:// or https://.");
      elements.editImageUrlInput.focus();
      return;
    }

    const book = books.find((item) => item.id === id);
    if (book) {
      const prevTitle = book.title;
      const prevAuthor = book.author;
      const prevImage = book.image;
      const prevSource = book.imageSource;

      book.title = title;
      book.author = author;
      book.read = getSelectedRadioValue("edit-status", "unread") === "read";
      book.rating = clampRating(editRating);

      if (editUploadedImage) {
        book.image = editUploadedImage;
        book.imageSource = "custom";
      } else if (urlInput) {
        const unchangedAuto = editOriginalImageSource === "auto" && urlInput === editOriginalImage;
        book.image = urlInput;
        book.imageSource = unchangedAuto ? "auto" : "custom";
      } else {
        book.image = "";
        book.imageSource = "none";
      }

      if (!saveBooks()) {
        book.title = prevTitle;
        book.author = prevAuthor;
        book.image = prevImage;
        book.imageSource = prevSource;
        showError(elements.editError, "Browser storage is full. Try removing an image or using an image URL.");
        return;
      }

      render();

      if (
        book.imageSource === "none" &&
        (prevTitle !== book.title || prevAuthor !== book.author || !prevImage)
      ) {
        fetchBookCover(book.id, book.title, book.author);
      }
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
    } else if (action === "rate") {
      book.rating = clampRating(button.dataset.value);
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

  elements.titleInput.addEventListener("input", () => {
    clearError(elements.addError);
    syncAddCoverPreview();
  });
  elements.authorInput.addEventListener("input", () => {
    clearError(elements.addError);
    syncAddCoverPreview();
  });
  elements.imageUrlInput.addEventListener("input", () => {
    clearError(elements.addError);
    addUploadedImage = "";
    elements.imageFileInput.value = "";
    syncAddCoverPreview();
  });
  elements.imageFileInput.addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      addUploadedImage = await compressImageFile(file);
      elements.imageUrlInput.value = "";
      clearError(elements.addError);
      syncAddCoverPreview();
    } catch (error) {
      elements.imageFileInput.value = "";
      showError(elements.addError, error.message);
    }
  });
  elements.addClearImage.addEventListener("click", () => {
    addUploadedImage = "";
    elements.imageUrlInput.value = "";
    elements.imageFileInput.value = "";
    clearError(elements.addError);
    syncAddCoverPreview();
  });

  elements.editTitleInput.addEventListener("input", () => {
    clearError(elements.editError);
    syncEditCoverPreview();
  });
  elements.editAuthorInput.addEventListener("input", () => {
    clearError(elements.editError);
    syncEditCoverPreview();
  });
  elements.editImageUrlInput.addEventListener("input", () => {
    clearError(elements.editError);
    editUploadedImage = "";
    elements.editImageFileInput.value = "";
    if (!elements.editImageUrlInput.value.trim()) {
      editOriginalImage = "";
      editOriginalImageSource = "none";
    }
    syncEditCoverPreview();
  });
  elements.editImageFileInput.addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      editUploadedImage = await compressImageFile(file);
      elements.editImageUrlInput.value = "";
      clearError(elements.editError);
      syncEditCoverPreview();
    } catch (error) {
      elements.editImageFileInput.value = "";
      showError(elements.editError, error.message);
    }
  });
  elements.editClearImage.addEventListener("click", () => {
    editUploadedImage = "";
    editOriginalImage = "";
    editOriginalImageSource = "none";
    elements.editImageUrlInput.value = "";
    elements.editImageFileInput.value = "";
    clearError(elements.editError);
    syncEditCoverPreview();
  });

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
  syncAddCoverPreview();
  render();
})();
