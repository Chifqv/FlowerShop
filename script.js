document.addEventListener('DOMContentLoaded', function() {
    // ---------- Слайдер ----------
    const slides = document.querySelectorAll('.slide');
    const prevBtn = document.querySelector('.prev');
    const nextBtn = document.querySelector('.next');
    let currentSlide = 0;
    let slideInterval;
    const intervalTime = 5000;
    const dots = document.querySelectorAll('.dot');

    function updateSlidesAndDots(index) {
        slides.forEach((slide, i) => {
            slide.classList.remove('active');
            if (dots[i]) dots[i].classList.remove('active-dot');
        });
        slides[index].classList.add('active');
        if (dots[index]) dots[index].classList.add('active-dot');
        currentSlide = index;
    }

    function nextSlide() {
        let newIndex = currentSlide + 1;
        if (newIndex >= slides.length) newIndex = 0;
        updateSlidesAndDots(newIndex);
        resetInterval();
    }

    function prevSlide() {
        let newIndex = currentSlide - 1;
        if (newIndex < 0) newIndex = slides.length - 1;
        updateSlidesAndDots(newIndex);
        resetInterval();
    }

    function resetInterval() {
        if (slideInterval) clearInterval(slideInterval);
        slideInterval = setInterval(nextSlide, intervalTime);
    }

    if (prevBtn) prevBtn.addEventListener('click', prevSlide);
    if (nextBtn) nextBtn.addEventListener('click', nextSlide);

    dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => {
            updateSlidesAndDots(idx);
            resetInterval();
        });
    });

    if (slides.length > 0) resetInterval();

    const sliderContainer = document.querySelector('.slider');
    if (sliderContainer) {
        sliderContainer.addEventListener('mouseenter', () => {
            if (slideInterval) clearInterval(slideInterval);
        });
        sliderContainer.addEventListener('mouseleave', resetInterval);
    }

    // ---------- Активная навигация при скролле ----------
    const sections = document.querySelectorAll('.catalog-section');
    const navLinks = document.querySelectorAll('.nav-link');

    function updateActiveNavOnScroll() {
        let current = '';
        const scrollPosition = window.scrollY + 200;
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionBottom = sectionTop + section.offsetHeight;
            if (scrollPosition >= sectionTop && scrollPosition < sectionBottom) {
                current = section.getAttribute('id');
            }
        });
        navLinks.forEach(link => {
            link.classList.remove('active-nav');
            const href = link.getAttribute('href').substring(1);
            if (href === current) link.classList.add('active-nav');
        });
    }
    window.addEventListener('scroll', updateActiveNavOnScroll);
    updateActiveNavOnScroll();

    // ---------- КОРЗИНА С LOCALSTORAGE (alert вместо всплывающего окна) ----------
    let cart = [];
    const STORAGE_KEY = 'floramagic_cart';

    // Загрузка корзины из localStorage
    function loadCartFromStorage() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                cart = JSON.parse(saved);
            } catch(e) { cart = []; }
        }
        if (!Array.isArray(cart)) cart = [];
        updateCartCounter();
    }

    // Сохранение корзины в localStorage
    function saveCartToStorage() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    }

    // Добавление товара в корзину
    function addToCart(productId, productName, productPrice) {
        const existingItem = cart.find(item => item.id === productId);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({
                id: productId,
                name: productName,
                price: productPrice,
                quantity: 1
            });
        }
        saveCartToStorage();
        updateCartCounter();
        // Простой alert вместо всплывающего окна
        alert(`✓ ${productName} добавлен в корзину`);
    }

    // Подсчет общего количества товаров
    function getTotalItems() {
        return cart.reduce((sum, item) => sum + item.quantity, 0);
    }

    // Обновление только счетчика на иконке
    function updateCartCounter() {
        const counterEl = document.getElementById('cartCounter');
        const totalItems = getTotalItems();
        if (counterEl) counterEl.textContent = totalItems;
    }

    // Показать информацию о корзине при клике на иконку
    function showCartInfo() {
        const totalItems = getTotalItems();
        if (totalItems === 0) {
            alert('🛒 Корзина пуста');
        } else {
            const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            alert(`🛒 В корзине ${totalItems} товар${totalItems === 1 ? '' : 'ов'} на сумму ${totalPrice.toLocaleString()} ₽`);
        }
    }

    // ---------- Обработчики кнопок "Заказать" ----------
    function handleOrderButton(btn) {
        const card = btn.closest('.product-card');
        if (!card) return;
        
        const productId = card.getAttribute('data-id');
        const productName = card.getAttribute('data-name');
        const priceStr = card.getAttribute('data-price');
        
        if (productId && productName && priceStr) {
            const price = parseInt(priceStr, 10);
            addToCart(productId, productName, price);
        } else {
            // fallback: извлечь из DOM
            const name = card.querySelector('h3')?.innerText || 'Товар';
            const priceText = card.querySelector('.price')?.innerText || '0';
            const priceNum = parseInt(priceText.replace(/[^0-9]/g, ''), 10) || 0;
            const fallbackId = 'product_' + Date.now() + '_' + Math.random();
            addToCart(fallbackId, name, priceNum);
        }
    }
    
    // Делегирование событий для динамических карточек
    document.querySelector('.catalog')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-order');
        if (btn) {
            e.preventDefault();
            handleOrderButton(btn);
        }
    });

    // Клик по иконке корзины - показываем информацию через alert
    const cartIconBtn = document.getElementById('cartIconBtn');
    if (cartIconBtn) {
        cartIconBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showCartInfo();
        });
    }

    // ---------- Поиск товаров ----------
    const searchInput = document.getElementById('liveSearchInput');
    const resetBtn = document.getElementById('searchResetBtn');
    const sectionsMap = new Map();
    
    document.querySelectorAll('.products-grid').forEach(grid => {
        const cards = Array.from(grid.querySelectorAll('.product-card'));
        sectionsMap.set(grid, {
            container: grid,
            originalCards: cards,
            noResultsElement: null
        });
    });
    
    function toggleNoResultsMessage(gridContainer, show, sectionGrid) {
        const existingMsg = gridContainer.querySelector('.no-results-message');
        if (show) {
            if (!existingMsg) {
                const msgDiv = document.createElement('div');
                msgDiv.className = 'no-results-message';
                msgDiv.textContent = '🌸 Ничего не найдено. Попробуйте изменить запрос.';
                gridContainer.appendChild(msgDiv);
                if (sectionGrid && sectionGrid.noResultsElement) sectionGrid.noResultsElement = msgDiv;
            }
        } else {
            if (existingMsg) existingMsg.remove();
            if (sectionGrid && sectionGrid.noResultsElement) sectionGrid.noResultsElement = null;
        }
    }
    
    function filterProducts(searchTerm) {
        const term = searchTerm.trim().toLowerCase();
        
        sectionsMap.forEach((data, gridContainer) => {
            const { originalCards } = data;
            let anyVisibleInSection = false;
            
            if (term === '') {
                originalCards.forEach(card => { card.style.display = ''; });
                toggleNoResultsMessage(gridContainer, false, data);
            } else {
                originalCards.forEach(card => {
                    const nameAttr = card.getAttribute('data-name') || '';
                    const descAttr = card.getAttribute('data-desc') || '';
                    const h3Text = card.querySelector('h3')?.innerText.toLowerCase() || '';
                    const pText = card.querySelector('p')?.innerText.toLowerCase() || '';
                    
                    const matches = nameAttr.toLowerCase().includes(term) ||
                                    descAttr.toLowerCase().includes(term) ||
                                    h3Text.includes(term) ||
                                    pText.includes(term);
                    
                    if (matches) {
                        card.style.display = '';
                        anyVisibleInSection = true;
                    } else {
                        card.style.display = 'none';
                    }
                });
                toggleNoResultsMessage(gridContainer, !anyVisibleInSection, data);
            }
        });
        
        if (resetBtn) {
            if (term !== '') resetBtn.classList.add('visible');
            else resetBtn.classList.remove('visible');
        }
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', (e) => filterProducts(e.target.value));
    }
    
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (searchInput) {
                searchInput.value = '';
                filterProducts('');
                searchInput.focus();
            }
        });
    }
    
    // Инициализация
    loadCartFromStorage();
    filterProducts('');
});