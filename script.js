// Library Management System
class LibrarySystem {
  constructor() {
    this.allItems = []
    this.borrowedItems = []
    this.catalogItems = []
    this.currentFilter = "all"
    this.init()
  }

  init() {
    this.loadFromLocalStorage()
    this.setupEventListeners()
    this.loadInitialData()
    this.updateDashboard()
  }

  setupEventListeners() {
    // Navigation
    const navBtns = document.querySelectorAll(".nav-btn")
    navBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => this.switchView(e.target.dataset.view))
    })

    // Search and filters
    const searchBtn = document.getElementById("searchBtn")
    const searchInput = document.getElementById("searchInput")
    const filterTags = document.querySelectorAll(".filter-tag")

    if (searchBtn) {
      searchBtn.addEventListener("click", () => this.searchLibrary())
    }

    if (searchInput) {
      searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.searchLibrary()
      })
    }

    filterTags.forEach((tag) => {
      tag.addEventListener("click", (e) => this.filterByType(e.target.dataset.filter))
    })

    // Add item form
    const addItemForm = document.getElementById("addItemForm")
    if (addItemForm) {
      addItemForm.addEventListener("submit", (e) => {
        e.preventDefault()
        this.addNewItem()
      })
    }

    // Modal
    const modalOverlay = document.getElementById("modalOverlay")
    const modalClose = document.querySelector(".modal-close")
    if (modalOverlay) {
      modalOverlay.addEventListener("click", () => this.closeModal())
    }
    if (modalClose) {
      modalClose.addEventListener("click", () => this.closeModal())
    }
  }

  switchView(viewName) {
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"))
    document.getElementById(viewName).classList.add("active")

    document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.remove("active"))
    document.querySelector(`[data-view="${viewName}"]`).classList.add("active")

    if (viewName === "my-books") this.displayMyBooks()
    if (viewName === "dashboard") this.updateDashboard()
    if (viewName === "catalog") this.displayCatalog(this.allItems)
  }

  getCoverImageUrl(doc, size = "M") {
    // Try to get cover from cover_id first
    if (doc.cover_i) {
      return `https://covers.openlibrary.org/b/id/${doc.cover_i}-${size}.jpg`
    }
    // Fallback: use ISBN if available
    if (doc.isbn && doc.isbn.length > 0) {
      return `https://covers.openlibrary.org/b/isbn/${doc.isbn[0]}-${size}.jpg`
    }
    return null
  }

  loadInitialData() {
    try {
      const response = fetch("https://openlibrary.org/search.json?title=library&limit=20")
        .then((r) => r.json())
        .then((data) => {
          this.allItems = data.docs.map((doc, idx) => ({
            id: idx,
            title: doc.title || "Unknown Title",
            author: doc.author_name ? doc.author_name[0] : "Unknown Author",
            isbn: doc.isbn ? doc.isbn[0] : "N/A",
            year: doc.first_publish_year || "Unknown",
            type: "books",
            description: doc.publisher ? `Published by ${doc.publisher[0]}` : "No description available",
            available: Math.floor(Math.random() * 5) + 1,
            emoji: "📖",
            coverImage: this.getCoverImageUrl(doc),
          }))

          this.displayCatalog(this.allItems)
          this.updateResultsCount()
        })
        .catch((error) => {
          console.error("[v0] Error loading data:", error)
          this.displayDefaultItems()
        })
    } catch (error) {
      console.error("[v0] Error loading data:", error)
      this.displayDefaultItems()
    }
  }

  displayDefaultItems() {
    this.allItems = [
      {
        id: 1,
        title: "The Great Gatsby",
        author: "F. Scott Fitzgerald",
        isbn: "978-0-7432-7356-5",
        year: 1925,
        type: "books",
        description: "A classic American novel set in the Jazz Age.",
        available: 3,
        emoji: "📖",
        coverImage: null,
      },
      {
        id: 2,
        title: "To Kill a Mockingbird",
        author: "Harper Lee",
        isbn: "978-0-06-112008-4",
        year: 1960,
        type: "books",
        description: "A gripping tale of racial inequality and childhood innocence.",
        available: 2,
        emoji: "📖",
        coverImage: null,
      },
      {
        id: 3,
        title: "Scientific American Journal",
        author: "Various",
        isbn: "N/A",
        year: 2024,
        type: "journals",
        description: "Latest research and findings in science.",
        available: 1,
        emoji: "📋",
        coverImage: null,
      },
    ]
    this.displayCatalog(this.allItems)
  }

  displayCatalog(items) {
    const catalogGrid = document.getElementById("catalogGrid")

    if (items.length === 0) {
      catalogGrid.innerHTML = `
                <div class="empty-state" style="grid-column: 1/-1;">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <circle cx="11" cy="11" r="8"></circle>
                        <path d="m21 21-4.35-4.35"></path>
                    </svg>
                    <p>No items found</p>
                </div>
            `
      return
    }

    catalogGrid.innerHTML = items
      .map(
        (item) => `
            <div class="book-card" onclick="library.showBookDetail(${item.id})">
                <div class="book-cover">
                    ${
                      item.coverImage
                        ? `<img src="${item.coverImage}" alt="${item.title}" onerror="this.parentElement.textContent='${item.emoji}'"/>`
                        : item.emoji
                    }
                </div>
                <div class="book-info">
                    <div class="book-title">${this.truncateText(item.title, 50)}</div>
                    <div class="book-author">${this.truncateText(item.author, 40)}</div>
                    <div class="book-meta">
                        <span class="book-year">${item.year}</span>
                        <span class="book-type">${item.type}</span>
                    </div>
                    <div class="book-status ${item.available <= 0 ? "unavailable" : ""}">
                        ${item.available > 0 ? `${item.available} available` : "Unavailable"}
                    </div>
                </div>
            </div>
        `,
      )
      .join("")
  }

  filterByType(type) {
    this.currentFilter = type

    document.querySelectorAll(".filter-tag").forEach((tag) => tag.classList.remove("active"))
    document.querySelector(`[data-filter="${type}"]`).classList.add("active")

    const filtered = type === "all" ? this.allItems : this.allItems.filter((item) => item.type === type)
    this.displayCatalog(filtered)
    this.updateResultsCount(filtered.length)
  }

  searchLibrary() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase()

    if (searchTerm.trim() === "") {
      this.displayCatalog(this.allItems)
      this.updateResultsCount()
      return
    }

    const results = this.allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(searchTerm) ||
        item.author.toLowerCase().includes(searchTerm) ||
        item.isbn.toLowerCase().includes(searchTerm),
    )

    this.displayCatalog(results)
    this.updateResultsCount(results.length)
  }

  updateResultsCount(count = this.allItems.length) {
    const resultsCount = document.getElementById("resultsCount")
    resultsCount.textContent = `Showing ${count} item${count !== 1 ? "s" : ""}`
  }

  showBookDetail(itemId) {
    const item = this.allItems.find((i) => i.id === itemId)
    if (!item) return

    const modal = document.getElementById("bookModal")
    const modalBody = document.getElementById("modalBody")

    modalBody.innerHTML = `
            <div class="book-detail">
                <div class="detail-cover">
                    ${
                      item.coverImage
                        ? `<img src="${item.coverImage}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.parentElement.textContent='${item.emoji}'"/>`
                        : item.emoji
                    }
                </div>
                <div class="detail-info">
                    <h3>${item.title}</h3>
                    <div class="detail-meta">
                        <div class="detail-row">
                            <span class="detail-label">Author:</span>
                            <span class="detail-value">${item.author}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">ISBN:</span>
                            <span class="detail-value">${item.isbn}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Year:</span>
                            <span class="detail-value">${item.year}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Type:</span>
                            <span class="detail-value">${item.type}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Available:</span>
                            <span class="detail-value">${item.available}</span>
                        </div>
                    </div>
                    ${item.description ? `<div class="detail-description">${item.description}</div>` : ""}
                    <div class="detail-actions">
                        ${
                          item.available > 0
                            ? `
                            <button class="primary-btn" onclick="library.borrowBook(${item.id})">Borrow This</button>
                        `
                            : `
                            <button class="secondary-btn" disabled>Currently Unavailable</button>
                        `
                        }
                        <button class="secondary-btn" onclick="library.closeModal()">Close</button>
                    </div>
                </div>
            </div>
        `

    modal.classList.add("active")
  }

  borrowBook(itemId) {
    const item = this.allItems.find((i) => i.id === itemId)
    if (!item || item.available <= 0) return

    item.available--

    const borrowDate = new Date()
    const dueDate = new Date(borrowDate.getTime() + 14 * 24 * 60 * 60 * 1000)

    const borrowedItem = {
      ...item,
      borrowDate: borrowDate.toLocaleDateString(),
      dueDate: dueDate.toLocaleDateString(),
      borrowId: Date.now(),
    }

    this.borrowedItems.push(borrowedItem)
    this.addActivity(`Borrowed "${item.title}"`)
    this.saveToLocalStorage()
    this.closeModal()

    alert(`Successfully borrowed "${item.title}". Due date: ${borrowedItem.dueDate}`)
  }

  returnBook(borrowId) {
    const index = this.borrowedItems.findIndex((item) => item.borrowId === borrowId)
    if (index === -1) return

    const item = this.borrowedItems[index]
    const originalItem = this.allItems.find((i) => i.id === item.id)
    if (originalItem) originalItem.available++

    this.borrowedItems.splice(index, 1)
    this.addActivity(`Returned "${item.title}"`)
    this.saveToLocalStorage()
    this.displayMyBooks()
  }

  renewBook(borrowId) {
    const item = this.borrowedItems.find((b) => b.borrowId === borrowId)
    if (!item) return

    const newDueDate = new Date()
    newDueDate.setDate(newDueDate.getDate() + 14)
    item.dueDate = newDueDate.toLocaleDateString()

    this.addActivity(`Renewed "${item.title}"`)
    this.saveToLocalStorage()
    this.displayMyBooks()
  }

  displayMyBooks() {
    const container = document.getElementById("myBooksContainer")

    if (this.borrowedItems.length === 0) {
      container.innerHTML = `
                <div class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                    </svg>
                    <p>No borrowed items yet</p>
                </div>
            `
      return
    }

    container.innerHTML = this.borrowedItems
      .map((item) => {
        const today = new Date()
        const dueDate = new Date(item.dueDate)
        const isOverdue = dueDate < today

        return `
                <div class="borrowed-item">
                    <div class="borrowed-cover">
                        ${
                          item.coverImage
                            ? `<img src="${item.coverImage}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius);" onerror="this.parentElement.textContent='${item.emoji}'"/>`
                            : item.emoji
                        }
                    </div>
                    <div class="borrowed-details">
                        <div class="borrowed-title">${item.title}</div>
                        <div class="borrowed-author">${item.author}</div>
                        <div class="borrowed-dates">
                            <div class="date-info">
                                <span class="date-label">Borrowed:</span>
                                <span class="date-value">${item.borrowDate}</span>
                            </div>
                            <div class="date-info">
                                <span class="date-label">Due:</span>
                                <span class="date-value ${isOverdue ? "overdue" : ""}">
                                    ${item.dueDate} ${isOverdue ? "(Overdue)" : ""}
                                </span>
                            </div>
                        </div>
                        <div class="borrowed-actions">
                            <button class="icon-btn primary" onclick="library.renewBook(${item.borrowId})">Renew</button>
                            <button class="icon-btn" onclick="library.returnBook(${item.borrowId})">Return</button>
                        </div>
                    </div>
                </div>
            `
      })
      .join("")
  }

  addNewItem() {
    const title = document.getElementById("itemTitle").value
    const author = document.getElementById("itemAuthor").value
    const isbn = document.getElementById("itemISBN").value
    const type = document.getElementById("itemType").value
    const year = document.getElementById("itemYear").value
    const description = document.getElementById("itemDescription").value
    const quantity = Number.parseInt(document.getElementById("itemQuantity").value)

    if (!title || !author || !type) {
      alert("Please fill in all required fields")
      return
    }

    const newItem = {
      id: this.allItems.length + 1,
      title,
      author,
      isbn: isbn || "N/A",
      year: year || "Unknown",
      type,
      description: description || "No description provided",
      available: quantity,
      emoji: this.getEmojiForType(type),
      coverImage: this.getCoverImageUrl({ isbn: [isbn] }),
    }

    this.allItems.push(newItem)
    this.catalogItems.push(newItem)
    this.addActivity(`Added "${title}" to catalog`)
    this.saveToLocalStorage()

    document.getElementById("addItemForm").reset()
    alert("Item successfully added to catalog!")
    this.switchView("catalog")
  }

  getEmojiForType(type) {
    const emojiMap = {
      books: "📖",
      journals: "📋",
      manuscripts: "📜",
      periodicals: "📰",
    }
    return emojiMap[type] || "📚"
  }

  updateDashboard() {
    const stats = {
      total: this.allItems.length + this.catalogItems.length,
      books: this.allItems.filter((i) => i.type === "books").length,
      journals: this.allItems.filter((i) => i.type === "journals").length,
      borrowed: this.borrowedItems.length,
    }

    document.getElementById("statTotal").textContent = stats.total
    document.getElementById("statBooks").textContent = stats.books
    document.getElementById("statJournals").textContent = stats.journals
    document.getElementById("statBorrowed").textContent = stats.borrowed

    this.displayActivityFeed()
  }

  displayActivityFeed() {
    const feed = document.getElementById("activityFeed")
    const activities = this.getActivities()

    if (activities.length === 0) {
      feed.innerHTML = '<p class="empty-activity">No recent activity</p>'
      return
    }

    feed.innerHTML = activities
      .slice(0, 5)
      .map(
        (activity) => `
            <div class="activity-item">${activity}</div>
        `,
      )
      .join("")
  }

  addActivity(action) {
    let activities = this.getActivities()
    const timestamp = new Date().toLocaleTimeString()
    activities.unshift(`${action} - ${timestamp}`)
    activities = activities.slice(0, 20)
    localStorage.setItem("libraryActivities", JSON.stringify(activities))
  }

  getActivities() {
    return JSON.parse(localStorage.getItem("libraryActivities") || "[]")
  }

  truncateText(text, maxLength) {
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text
  }

  closeModal() {
    document.getElementById("bookModal").classList.remove("active")
  }

  saveToLocalStorage() {
    localStorage.setItem("allItems", JSON.stringify(this.allItems))
    localStorage.setItem("borrowedItems", JSON.stringify(this.borrowedItems))
    localStorage.setItem("catalogItems", JSON.stringify(this.catalogItems))
  }

  loadFromLocalStorage() {
    this.allItems = JSON.parse(localStorage.getItem("allItems") || "[]")
    this.borrowedItems = JSON.parse(localStorage.getItem("borrowedItems") || "[]")
    this.catalogItems = JSON.parse(localStorage.getItem("catalogItems") || "[]")
  }
}

// Initialize the library system
const library = new LibrarySystem()
