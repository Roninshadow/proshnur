import { Navigation, Pagination } from 'swiper/modules'
import Swiper from 'swiper/bundle'

const distanceSpan = document.querySelector('.hero__form-distance span')
const distanceSpan1 = document.querySelector('.calc__form-distance span')
const rangeInput = document.getElementById('ropeRange')
const rangeInput1 = document.getElementById('ropeRange1')
const faqItems = document.querySelectorAll('.faq__item')
const mainColor = '#d75c61'
const trackColor = '#ddd'
const burgerBtn = document.querySelector('.burger-btn')
const burgerDialog = document.querySelector('.burger')
const crossBtn = document.querySelector('.cross')
const burgerNavItems = document.querySelectorAll('.burger__navItem a')

// ... (остальной ваш код остается без изменений до секции свайперов)

// СВАЙПЕРЫ ДЛЯ КАТАЛОГА С КАТЕГОРИЯМИ
let catalogSwipers = {};

function initializeCatalogSwipers() {
    const catalogSliders = document.querySelectorAll('.catalogHome .swiper');
    
    catalogSliders.forEach((slider) => {
        const sliderClass = Array.from(slider.classList).find(cls => cls.startsWith('catalog-home-'));
        if (!sliderClass) return;
        
        const categorySlug = sliderClass.replace('catalog-home-', '');
        
        catalogSwipers[categorySlug] = new Swiper(slider, {
            modules: [Navigation, Pagination],
            slidesPerView: 1,
            spaceBetween: 20,
            navigation: {
                nextEl: slider.querySelector('.swiper-button-next'),
                prevEl: slider.querySelector('.swiper-button-prev'),
            },
            pagination: {
                el: slider.querySelector('.custom-pagination'),
                clickable: true,
                renderBullet: function (index, className) {
                    return `<button class="${className}" data-index="${index}"></button>`;
                },
            },
            breakpoints: {
                480: {
                    slidesPerView: 2,
                },
                768: {
                    slidesPerView: 3,
                },
                1024: {
                    slidesPerView: 4,
                },
                1200: {
                    slidesPerView: 5,
                },
            }
        });
    });
}

// Функция переключения категорий
function initCategoryTabs() {
    const tabs = document.querySelectorAll('.catalogHome__tab');
    const sliders = document.querySelectorAll('.catalogHome .swiper');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const categorySlug = this.dataset.category;
            
            // Обновляем активную вкладку
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            // Скрываем все слайдеры, показываем нужный
            sliders.forEach(slider => {
                if (slider.classList.contains(`catalog-home-${categorySlug}`)) {
                    slider.classList.remove('hidden');
                    // Обновляем Swiper при показе
                    if (catalogSwipers[categorySlug]) {
                        setTimeout(() => {
                            catalogSwipers[categorySlug].update();
                        }, 100);
                    }
                } else {
                    slider.classList.add('hidden');
                }
            });
        });
    });
}

// Обработка добавления в корзину для товаров каталога
function initCatalogAddToCart() {
    document.addEventListener('click', function(e) {
        if (e.target.closest('.card__btn-basket') && !e.target.closest('.card__btn-basket').disabled) {
            const button = e.target.closest('.card__btn-basket');
            const productId = button.dataset.product_id;
            
            button.classList.add('loading');
            
            // WooCommerce AJAX добавление в корзину
            fetch(woocommerce_params.ajax_url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                    'action': 'woocommerce_add_to_cart',
                    'product_id': productId,
                    'quantity': 1
                })
            })
            .then(response => response.json())
            .then(data => {
                button.classList.remove('loading');
                
                if (data.error && data.product_url) {
                    window.location.href = data.product_url;
                } else if (data.error) {
                    alert('Ошибка добавления товара в корзину');
                } else {
                    updateCartCounter(data);
                    showAddToCartNotification('Товар добавлен в корзину');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                button.classList.remove('loading');
                alert('Произошла ошибка при добавлении товара');
            });
        }
    });
}

function updateCartCounter(data) {
    const cartCount = document.querySelector('.cart-contents-count');
    if (cartCount) {
        // Простой способ - увеличиваем счетчик на 1
        const currentCount = parseInt(cartCount.textContent) || 0;
        cartCount.textContent = currentCount + 1;
        
        // Альтернативно можно обновить через fragments если они есть
        if (data.fragments && data.fragments['.cart-contents-count']) {
            cartCount.innerHTML = data.fragments['.cart-contents-count'];
        }
    }
}

// Остальные свайперы (примеры, отзывы) остаются как есть
const examples_swiper = new Swiper('.examples-swiper', {
    modules: [Navigation],
    slidesPerView: 'auto',
    spaceBetween: 20,
    navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
    },
    pagination: {
        el: '.custom-pagination',
        clickable: true,
        bulletClass: 'custom-bullet',
        bulletActiveClass: 'active',
        renderBullet: function (index, className) {
            return `<button class="${className}" data-index="${index}"></button>`
        },
    },
    rewind: true,
    observer: true,
    observeParents: true,
})

const rewiews_slider = new Swiper('.rewiews_slider', {
    modules: [Navigation],
    slidesPerView: 'auto',
    spaceBetween: 20,
    navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
    },
    rewind: true,
    observer: true,
    observeParents: true,
})

// Инициализация
updateRange()
updateRange1()
rangeInput.addEventListener('input', updateRange)
rangeInput1.addEventListener('input', updateRange1)

// Инициализация каталога после загрузки DOM
document.addEventListener('DOMContentLoaded', function() {
    initializeCatalogSwipers();
    initCategoryTabs();
    initCatalogAddToCart();
});