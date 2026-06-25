// 1. تحميل المنتجات والعملة الافتراضية
let products = JSON.parse(localStorage.getItem('inventoryProducts')) || [];
let currentCurrency = localStorage.getItem('selectedCurrency') || 'USD';
let editIndex = null;

// أسعار صرف احتياطية (Fallback) تعمل في حال عدم وجود اتصال بالإنترنت
let exchangeRates = {
    USD: 1.0,
    AED: 3.67,
    SAR: 3.75,
    EGP: 48.00
};

const currencySymbols = {
    USD: '$',
    AED: 'د.إ',
    SAR: 'ر.س',
    EGP: 'ج.م'
};

// ربط عناصر HTML
const productForm = document.getElementById('productForm');
const productName = document.getElementById('productName');
const productPrice = document.getElementById('productPrice');
const productQty = document.getElementById('productQty');
const productTableBody = document.getElementById('productTableBody');
const searchBar = document.getElementById('searchBar');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const emptyMsg = document.getElementById('emptyMsg');
const currencySelect = document.getElementById('currencySelect');

currencySelect.value = currentCurrency;

function saveToLocalStorage() {
    localStorage.setItem('inventoryProducts', JSON.stringify(products));
}

// 🌐 2. دالة جلب أسعار العملات المباشرة من الإنترنت (API Integration)
async function updateExchangeRates() {
    try {
        // Corrected URL: added /v6/latest/USD
        const response = await fetch('https://open.er-api.com/v6/latest/USD');
        
        if (!response.ok) throw new Error('فشل الاتصال بالخادم');
        
        const data = await response.json();
        
        // Ensure data.rates exists before accessing
        if (data && data.rates) {
            exchangeRates.USD = data.rates.USD || 1.0;
            exchangeRates.AED = data.rates.AED || 3.67;
            exchangeRates.SAR = data.rates.SAR || 3.75;
            exchangeRates.EGP = data.rates.EGP || 48.00;
            console.log('🔄 تم تحديث أسعار الصرف الحية بنجاح:', exchangeRates);
        } else {
            throw new Error('بيانات الأسعار غير صالحة');
        }
    } catch (error) {
        // This is your fallback - it's good that you have it!
        console.warn('⚠️ تعذر جلب الأسعار الحية، تم الانتقال للأسعار الاحتياطية المدمجة كبديل:', error.message);
    } finally {
        displayProducts(searchBar.value);
    }
}

// 3. دالة العرض وحساب التكلفة الفورية للمنتجات
function displayProducts(searchTerm = '') {
    productTableBody.innerHTML = '';
    let filteredCount = 0;
    
    const rate = exchangeRates[currentCurrency] || 1.0;
    const symbol = currencySymbols[currentCurrency] || '';

    products.forEach((product, index) => {
        if (product.name.toLowerCase().includes(searchTerm.toLowerCase())) {
            filteredCount++;
            
            // حساب السعر الفوري: (السعر بالدولار المخزن * سعر الصرف اللحظي الجاري)
            const convertedPrice = product.price * rate;

            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${product.name}</strong></td>
                <td>${convertedPrice.toFixed(2)} ${symbol}</td>
                <td>${product.qty} وحدات</td>
                <td class="actions">
                    <button class="btn-edit" onclick="startEdit(${index})">📝 تعديل</button>
                    <button class="btn-delete" onclick="deleteProduct(${index})">🗑️ حذف</button>
                </td>
            `;
            productTableBody.appendChild(row);
        }
    });

    emptyMsg.style.display = filteredCount === 0 ? 'block' : 'none';
}

// 4. معالجة الإرسال (إضافة / تحديث)
productForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const rate = exchangeRates[currentCurrency] || 1.0;
    const basePriceInUSD = parseFloat(productPrice.value) / rate;

    const productData = {
        name: productName.value.trim(),
        price: basePriceInUSD, 
        qty: parseInt(productQty.value)
    };
    
    if (editIndex === null) {
        products.push(productData);
    } else {
        products[editIndex] = productData;
        editIndex = null;
        formTitle.textContent = "إضافة منتج جديد لمستودعك (بالدولار الأمريكي)";
        submitBtn.textContent = "إضافة منتج";
        submitBtn.style.backgroundColor = ""; 
    }
    
    saveToLocalStorage();
    displayProducts(searchBar.value);
    productForm.reset();
});

// 5. جلب البيانات للحقول عند التعديل
window.startEdit = function(index) {
    editIndex = index;
    const targetProduct = products[index];
    const rate = exchangeRates[currentCurrency] || 1.0;
    
    productName.value = targetProduct.name;
    productPrice.value = (targetProduct.price * rate).toFixed(2);
    productQty.value = targetProduct.qty;
    
    formTitle.textContent = `تحديث بيانات المنتج: (${targetProduct.name})`;
    submitBtn.textContent = "حفظ التغييرات الجديدة";
    submitBtn.style.backgroundColor = "var(--warning)";
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// 6. وظيفة الحذف
window.deleteProduct = function(index) {
    if(confirm("هل أنت متأكد من رغبتك في حذف هذا المنتج نهائياً؟")) {
        if(editIndex === index) {
            editIndex = null;
            productForm.reset();
            formTitle.textContent = "إضافة منتج جديد لمستودعك (بالدولار الأمريكي)";
            submitBtn.textContent = "إضافة منتج";
            submitBtn.style.backgroundColor = "";
        }
        products.splice(index, 1);
        saveToLocalStorage();
        displayProducts(searchBar.value);
    }
};

// 7. مستمع تغيير قائمة العملات المعروضة
currencySelect.addEventListener('change', function(e) {
    currentCurrency = e.target.value;
    localStorage.setItem('selectedCurrency', currentCurrency);
    displayProducts(searchBar.value);
});

// 8. مستمع البحث التلقائي اللحظي
searchBar.addEventListener('input', function(e) {
    displayProducts(e.target.value);
});

// 🚀 تشغيل النظام: نقوم أولاً بعرض الجدول بالقيمة الاحتياطية ثم تحديثها فورياً من الإنترنت
displayProducts();
updateExchangeRates();