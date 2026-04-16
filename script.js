/**
 * QuickCart Dashboard App Logic
 * Modular structure to prepare for potential React migration.
 */

const API_END_POINT = 'https://fakestoreapi.com/products';

// State management
const appState = {
    repository: [],       // All fetched products
    activeView: [],       // Products currently shown after filters/search
    categoriesList: [],   // Unique categories
    itemsInCart: 0        // Cart counter
};

// UI Elements Reference
const DOM = {
    grid: document.getElementById('itemGrid'),
    search: document.getElementById('queryInput'),
    filterCat: document.getElementById('categorySelector'),
    sortPrice: document.getElementById('priceSorter'),
    loader: document.getElementById('loadingIndicator'),
    errorBox: document.getElementById('errorMessage'),
    errorMsg: document.getElementById('errorText'),
    emptyAlert: document.getElementById('noResultsAlert'),
    cartBadge: document.getElementById('cartCountBadge'),
    modalWrap: document.getElementById('modalContentWrapper'),
    modalEl: document.getElementById('itemInfoModal')
};

// Main Controller
const inventoryManager = {
    
    async init() {
        this.resetUI();
        try {
            const rawData = await this.fetchRemoteData();
            appState.repository = rawData;
            appState.activeView = [...rawData];
            
            this.extractCategories();
            this.buildCategoryDropdown();
            
            this.updateDisplay();
            this.attachListeners();
        } catch (err) {
            this.handleFailure(err);
        }
    },

    resetUI() {
        DOM.loader.classList.remove('d-none');
        DOM.grid.innerHTML = '';
        DOM.errorBox.classList.add('d-none');
        DOM.emptyAlert.classList.add('d-none');
    },

    async fetchRemoteData() {
        const response = await fetch(API_END_POINT);
        if (!response.ok) {
            throw new Error(`HTTP Error! Status: ${response.status}`);
        }
        return response.json();
    },

    handleFailure(error) {
        console.error("Data Fetching Error: ", error);
        DOM.loader.classList.add('d-none');
        DOM.errorMsg.textContent = "Failed to load products from Fakestore API. " + error.message;
        DOM.errorBox.classList.remove('d-none');
    },

    extractCategories() {
        const cats = appState.repository.map(item => item.category);
        appState.categoriesList = [...new Set(cats)];
    },

    buildCategoryDropdown() {
        DOM.filterCat.innerHTML = '<option value="all">All Categories</option>';
        appState.categoriesList.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
            DOM.filterCat.appendChild(opt);
        });
    },

    updateDisplay() {
        DOM.loader.classList.add('d-none');
        DOM.grid.innerHTML = '';
        
        if (appState.activeView.length === 0) {
            DOM.emptyAlert.classList.remove('d-none');
            return;
        } else {
            DOM.emptyAlert.classList.add('d-none');
        }

        const fragment = document.createDocumentFragment();
        
        appState.activeView.forEach(item => {
            const col = document.createElement('div');
            col.className = 'col';
            col.innerHTML = `
                <div class="card item-card position-relative h-100">
                    <span class="category-badge">${item.category}</span>
                    <div class="img-container placeholder-glow">
                        <img src="${item.image}" alt="${item.title}" loading="lazy" class="card-img-top">
                    </div>
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title item-title mb-2" title="${item.title}">${item.title}</h5>
                        <div class="mt-auto">
                            <p class="price-tag mb-3">₹${(item.price * 83).toFixed(2)}</p>
                            <div class="d-flex justify-content-between gap-2">
                                <button class="btn btn-outline-primary btn-sm flex-grow-1 view-btn" data-id="${item.id}">
                                    <i class="fa-regular fa-eye me-1"></i> Details
                                </button>
                                <button class="btn btn-primary btn-sm flex-grow-1 add-btn">
                                    <i class="fa-solid fa-plus me-1"></i> Add
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            fragment.appendChild(col);
        });

        DOM.grid.appendChild(fragment);
    },

    attachListeners() {
        // Search
        DOM.search.addEventListener('input', (e) => this.processFilters());
        
        // Category Filter
        DOM.filterCat.addEventListener('change', (e) => this.processFilters());
        
        // Sorting
        DOM.sortPrice.addEventListener('change', (e) => this.processFilters());

        // Event Delegation for Buttons inside Grid
        DOM.grid.addEventListener('click', (e) => {
            const targetBtn = e.target.closest('button');
            if(!targetBtn) return;
            
            if(targetBtn.classList.contains('add-btn')) {
                this.incrementCart();
            } else if(targetBtn.classList.contains('view-btn')) {
                const id = parseInt(targetBtn.dataset.id);
                this.openModal(id);
            }
        });
    },

    processFilters() {
        const query = DOM.search.value.toLowerCase().trim();
        const cat = DOM.filterCat.value;
        const sortValue = DOM.sortPrice.value;

        // 1. Filter by Category & Search
        appState.activeView = appState.repository.filter(item => {
            const matchQuery = item.title.toLowerCase().includes(query);
            const matchCat = (cat === 'all') || (item.category === cat);
            return matchQuery && matchCat;
        });

        // 2. Sort by Price
        if (sortValue === 'asc') {
            appState.activeView.sort((a, b) => a.price - b.price);
        } else if (sortValue === 'desc') {
            appState.activeView.sort((a, b) => b.price - a.price);
        }

        // 3. Render
        this.updateDisplay();
    },

    incrementCart() {
        appState.itemsInCart++;
        DOM.cartBadge.textContent = appState.itemsInCart;
        
        // Brief animation effect
        DOM.cartBadge.classList.add('bg-warning', 'text-dark');
        setTimeout(() => {
            DOM.cartBadge.classList.remove('bg-warning', 'text-dark');
        }, 300);
    },

    openModal(itemId) {
        const product = appState.repository.find(p => p.id === itemId);
        if (!product) return;

        // Generate stars based on rating
        const rating = Math.round(product.rating.rate);
        let starsHtml = '';
        for(let i=1; i<=5; i++) {
            if(i <= rating) starsHtml += '<i class="fa-solid fa-star"></i>';
            else starsHtml += '<i class="fa-regular fa-star"></i>';
        }

        DOM.modalWrap.innerHTML = `
            <div class="row g-0">
                <div class="col-md-5">
                    <div class="detail-img-wrap">
                        <img src="${product.image}" alt="${product.title}" class="img-fluid">
                    </div>
                </div>
                <div class="col-md-7">
                    <div class="p-4 d-flex flex-column h-100">
                        <span class="badge bg-secondary mb-2 align-self-start text-capitalize">${product.category}</span>
                        <h4 class="fw-bold mb-3">${product.title}</h4>
                        <div class="d-flex align-items-center mb-3">
                            <span class="rating-stars me-2">${starsHtml}</span>
                            <span class="text-muted small">(${product.rating.count} reviews)</span>
                        </div>
                        <h2 class="price-tag mb-4">₹${(product.price * 83).toFixed(2)}</h2>
                        <p class="text-muted mb-4 flex-grow-1" style="font-size: 0.95rem;">${product.description}</p>
                        <button class="btn btn-primary btn-lg w-100 mt-auto" onclick="inventoryManager.incrementCart(); bootstrap.Modal.getInstance(document.getElementById('itemInfoModal')).hide();">
                            <i class="fa-solid fa-cart-plus me-2"></i> Add to Cart
                        </button>
                    </div>
                </div>
            </div>
        `;

        const modalInstance = new bootstrap.Modal(DOM.modalEl);
        modalInstance.show();
    }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    inventoryManager.init();
});
