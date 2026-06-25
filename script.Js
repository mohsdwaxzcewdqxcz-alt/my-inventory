// أضف products.json في نهاية الرابط
const DB_URL = "https://inventorysystem-11e42-default-rtdb-default-rtdb.firebaseio.com/products.json";
// أو الرابط الجديد حسب إصدار Firebase:
// const DB_URL = "https://inventorysystem-11e42-default-rtdb.europe-west1.firebasedatabase.app/products.json";

let products = [];
let currentCurrency = localStorage.getItem('selectedCurrency') || 'USD';
let editIndex = null;

let exchangeRates = { USD: 1.0, AED: 3.67, SAR: 3.75, EGP: 48.00 };
const currencySymbols = { USD: '$', AED: 'د.إ', SAR: 'ر.س', EGP: 'ج.م' };

// ربط عناصر HTML
const productForm = document.getElementById('productForm');
const productName = document.getElementById('productName');
const productPrice = document.getElementById('productPrice');
const productQty = document.getElementById('productQty');
const productTableBody = document.getElementById('productTableBody');
const searchBar = document.getElementById('searchBar');
const currencySelect = document.getElementById('currencySelect');

// 🌐 جلب البيانات من Firebase عند تشغيل الصفحة
async function loadData() {
    try {
        const response = await fetch(DB_URL);
        const data = await response.json();
        products = data || [];
        displayProducts();
    } catch (error) {
        console.error("خطأ في جلب البيانات:", error);
    }
}

// 🌐 حفظ البيانات في Firebase
async function syncToFirebase() {
    try {
        await fetch(DB_URL, {
            method: 'PUT',
            body: JSON.stringify(products),
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error) {
        console.error("خطأ في المزامنة:", error);
    }
}

async function updateExchangeRates() {
    try {
        const response = await fetch('https://open.er-api.com/v6/latest/USD');
        const data = await response.json();
        if (data && data.rates) {
            exchangeRates.USD = data.rates.USD || 1.0;
            exchangeRates.AED = data.rates.AED || 3.67;
            exchangeRates.SAR = data.rates.SAR || 3.75;
            exchangeRates.EGP = data.rates.EGP || 48.00;
        }
    } catch (error) {
        console.warn('استخدام الأسعار الاحتياطية');
    } finally {
        displayProducts();
    }
}

function displayProducts(searchTerm = '') {
    productTableBody.innerHTML = '';
    let filteredCount = 0;
    const rate = exchangeRates[currentCurrency] || 1.0;
    const symbol = currencySymbols[currentCurrency] || '';

    products.forEach((product, index) => {
        if (product && product.name.toLowerCase().includes(searchTerm.toLowerCase())) {
            filteredCount++;
            const convertedPrice = product.price * rate;
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${product.name}</strong></td>
                <td>${convertedPrice.toFixed(2)} ${symbol}</td>
                <td>${product.qty} وحدات</td>
                <td class="actions">
                    <button class="btn-edit" onclick="startEdit(${index})">📝 تعديل</button>
                    <button class="btn-delete" onclick="deleteProduct(${index})">🗑️ حذف</button>
                </td>`;
            productTableBody.appendChild(row);
        }
    });
    document.getElementById('emptyMsg').style.display = filteredCount === 0 ? 'block' : 'none';
}

productForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const rate = exchangeRates[currentCurrency] || 1.0;
    const basePriceInUSD = parseFloat(productPrice.value) / rate;
    const productData = { name: productName.value.trim(), price: basePriceInUSD, qty: parseInt(productQty.value) };

    if (editIndex === null) {
        products.push(productData);
    } else {
        products[editIndex] = productData;
        editIndex = null;
        document.getElementById('formTitle').textContent = "إضافة منتج جديد";
    }
    
    displayProducts();
    await syncToFirebase(); // المزامنة مع السحابة
    productForm.reset();
});

window.deleteProduct = async function(index) {
    if(confirm("حذف المنتج؟")) {
        products.splice(index, 1);
        displayProducts();
        await syncToFirebase();
    }
};

window.startEdit = function(index) {
    editIndex = index;
    const p = products[index];
    const rate = exchangeRates[currentCurrency] || 1.0;
    productName.value = p.name;
    productPrice.value = (p.price * rate).toFixed(2);
    productQty.value = p.qty;
    document.getElementById('formTitle').textContent = `تعديل: ${p.name}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

currencySelect.addEventListener('change', function(e) {
    currentCurrency = e.target.value;
    localStorage.setItem('selectedCurrency', currentCurrency);
    displayProducts();
});

searchBar.addEventListener('input', (e) => displayProducts(e.target.value));

// تشغيل النظام
updateExchangeRates();
loadData(); // تحميل البيانات من السحابة عند البداية

// تحديث تلقائي كل 10 ثوانٍ لجلب التعديلات من الأجهزة الأخرى
setInterval(loadData, 10000);
