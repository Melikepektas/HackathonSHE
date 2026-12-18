import { useI18n } from '../../i18n/index.tsx';
import type { Allergen, FoodCategory, Locale } from '../../types/index.ts';

// Feature strings for the restaurant area. Generic strings (errors, portions,
// risk labels, impact labels) come from the shared dictionaries via t().
const categories: Record<FoodCategory, string> = {
  soup: 'Soup', main: 'Main', salad: 'Salad', sandwich: 'Sandwich', pasta: 'Pasta',
  dessert: 'Dessert', breakfast: 'Breakfast', drink: 'Drink', bowl: 'Bowl',
};
const allergens: Record<Allergen, string> = {
  gluten: 'Gluten', milk: 'Milk', eggs: 'Eggs', peanuts: 'Peanuts', tree_nuts: 'Tree nuts', soy: 'Soy',
  sesame: 'Sesame', fish: 'Fish', crustaceans: 'Crustaceans', molluscs: 'Molluscs', celery: 'Celery',
  mustard: 'Mustard', sulphites: 'Sulphites', lupin: 'Lupin',
};

const en = {
  categories,
  allergens,
  common: {
    back: 'Back', save: 'Save', cancel: 'Cancel', edit: 'Edit', seeAll: 'See all', saved: 'Saved',
    removedItem: 'Removed item', required: 'Required', units: '{{count}} units',
  },
  tabs: { dashboard: 'Home', menu: 'Menu', rescue: 'Rescue', reservations: 'Orders', analytics: 'Analytics' },
  dashboard: {
    profile: 'Restaurant profile', openUntil: 'Open until {{time}}', opensAt: 'Opens at {{time}}', closedNow: 'Closed for today',
    toConfirm: 'to confirm', toPickUp: 'ready for pickup', overview: 'Today at a glance', highRiskItems: 'High-risk items', allCalm: 'No urgent items. The item with the highest score is below.',
    activeReservations: 'Active reservations', stock: 'Units in stock', activeOffers: 'Active rescue offers',
    mealsRescued: 'Meals rescued', quickActions: 'Quick actions', addItem: 'Add meal', createOffer: 'Create rescue offer',
    manageReservations: 'Reservations', updateInventory: 'Update stock', riskTitle: 'Needs attention',
    highRisk: '{{count}} high-risk item(s) need action.', noStock: 'Nothing left in stock, so nothing is at risk.',
    activity: 'Recent activity', noActivity: 'Reservations will appear here.',
  },
  risk: {
    title: 'Waste risk', intro: 'Scores run from 0 to 100. They use stock, time until closing and demand.',
    outOf: 'out of 100', scale: 'Low risk is below {{medium}}, high risk starts at {{high}}.', stock: 'In stock', closing: 'Until closing', demand: 'Reserved', closed: 'Closed',
    actionHigh: 'Publish a rescue offer now.', actionMedium: 'Consider a rescue offer if sales stay slow.',
    actionLow: 'No action needed.', actionClosed: 'Closed for today. Offers can be published when you are open.', createOffer: 'Create rescue offer', allOffered: 'All remaining stock is already in rescue offers.',
  },
  menu: {
    title: 'Menu and stock', add: 'Add item', empty: 'Your menu is empty. Add your first item.', search: 'Search menu',
    noMatch: 'No items match your search.', hidden: 'Hidden', stock: 'Stock', inStock: '{{count}} in stock', soldOut: 'Sold out', wait: '{{count}} min wait', waitAverage: '{{count}} min wait (average)', updateStock: 'Update stock',
    invalidStock: 'Enter a whole number from 0 to 9999.', delete: 'Remove', deleteTitle: 'Remove item?',
    deleteBody: '{{name}} and its active rescue offers will be removed. This cannot be undone.',
    hide: 'Hide', show: 'Show', inUse: 'Students have active reservations for this item. Complete or cancel them first.',
    hideTitle: 'Hide this item?', hideBody: '{{name}} has an active rescue offer. Hiding the item closes it. Existing reservations stay valid.', promised: 'Active rescue offers promise {{count}} units. Lower or close the offer first.',
    allergensUnknown: 'Allergens: not provided', allergensNone: 'No listed allergens', allergensList: 'Contains: {{list}}',
    vegetarian: 'Vegetarian', vegan: 'Vegan', halal: 'Halal',
  },
  form: {
    addTitle: 'New menu item', editTitle: 'Edit menu item', basics: 'Basic information', inventory: 'Stock and waiting time', name: 'Name', description: 'Description', category: 'Category',
    diet: 'Diet and allergens', allergens: 'Allergen information', allergenUnknown: 'Not known', allergenNone: 'None of the listed', allergenSome: 'Contains allergens',
    unknownNote: 'Students will see that allergen information was not provided.', ingredients: 'Ingredients (separate with commas)',
    portions: 'Portions and prices', price: 'Price (₺)', calories: 'Calories (kcal)', grams: 'Weight in grams (optional)', stock: 'Stock today', available: 'Visible on menu',
    removeTitle: 'Remove this portion?', removeBody: 'After you save, students can no longer choose {{size}}, and any active rescue offer for it closes. Existing reservations stay valid.', remove: 'Remove portion', wasRemoved: 'Removed. Switch it on and save to offer it again.',
    wait: 'Waiting time in minutes (optional)',
    errors: {
      name: 'Enter a name.', portions: 'Choose at least one portion.', price: 'Enter a price above 0.', offerPrice: 'An active rescue offer sells this for ₺{{price}}. Set a higher price, or close the offer first.',
      calories: 'Enter calories as a whole number above 0.', grams: 'Enter grams as a whole number.', stock: 'Enter a whole number from 0 to 9999.',
      allergens: 'Select at least one allergen.', vegan: 'A vegan item cannot contain {{list}}.', vegetarian: 'A vegetarian item cannot contain {{list}}.',
      fix: 'Check the highlighted fields.',
    },
  },
  rescue: {
    title: 'Rescue offers', create: 'New offer', empty: 'No active offers. Publish one to save food that might go to waste.',
    endsNote: 'Offers end on their own when they sell out or the pickup time passes.', original: 'Original', price: 'Rescue price',
    discount: 'Discount', remaining: 'Remaining', remainingOf: '{{remaining}} of {{quantity}} left', until: 'Pick up by {{time}}', emptyFilter: 'No offers with this status.', off: '{{percent}} off', editTitle: 'Edit rescue offer', ended: 'This offer has ended and can no longer be edited.', shortStock: 'Only {{count}} left in stock. Lower the offer or close it.', keepPickup: 'Keep {{time}}',
    close: 'Close offer', closeTitle: 'Close this offer?', closeBody: 'Students can no longer reserve it. Existing reservations stay valid.',
    formTitle: 'New rescue offer', item: 'Menu item', portion: 'Portion', quickDiscount: 'Quick discount', quantity: 'Quantity (up to {{max}})',
    pickup: 'Pickup ends', hours: 'In {{count}} h', closing: 'At closing ({{time}})', publish: 'Publish offer', review: 'Review offer', reviewTitle: 'Check your offer', change: 'Change details', perUnit: 'per unit',
    viewOffers: 'View active offers', another: 'Create another offer',
    published: 'Offer published', publishedBody: 'Students can now see and reserve it.',
    closed: 'Your restaurant is closed for today. Update the closing time in your profile to publish an offer.',
    noItems: 'No stock available for a rescue offer. Update your stock first.',
    errors: { item: 'Choose a menu item.', price: 'Enter a price above 0 and below ₺{{price}}.', quantity: 'Enter a whole number from 1 to {{max}}.', pickup: 'Choose when pickup ends.' },
  },
  reservations: {
    title: 'Reservations', empty: 'No reservations in this category.', rescue: 'Rescue offer', code: 'Pickup code', id: 'ID', total: 'Total',
    accept: 'Confirm reservation', reject: 'Reject', cancelOrder: 'Cancel reservation', complete: 'Picked up and paid', noShow: 'No-show', payNote: 'Payment is taken at the restaurant.',
    completeTitle: 'Complete reservation?', completeBody: 'Confirm that {{code}} was picked up and paid. The student will receive EcoPoints.',
    noShowTitle: 'Mark as no-show?', noShowBody: '{{code}} was not picked up. Stock is not returned automatically.', confirm: 'Confirm', cancelTitle: 'Cancel this reservation?', cancelBody: '{{code}} will be cancelled and its stock returned. The student sees it as cancelled.', confirmedNote: '{{code}} confirmed. It is now under "{{tab}}".', cancelledNote: '{{code}} cancelled. Stock was returned.', search: 'Search pickup code',
    details: 'Details', hideDetails: 'Hide details', reservedAt: 'Reserved', confirmedAt: 'Confirmed', cancelledAt: 'Cancelled', completedAt: 'Completed', unitPrice: 'Price per unit', fullPrice: 'Regular price', saved: 'Student saves',
    completedNote: '{{code}} completed. EcoPoints were added.', noShowNote: '{{code}} marked as no-show.', changed: 'This reservation was already updated. The list has been refreshed.',
  },
  analytics: {
    title: 'Analytics', total: 'Total reservations', completed: 'Completed', rescueSold: 'Rescue meals sold', revenue: 'Rescue revenue', results: 'Orders', impact: 'Environmental impact',
    completion: 'Completion rate', highRisk: 'High-risk items', popular: 'Most popular meals', noPopular: 'Popular meals appear after your first reservation.', trend: 'Reservations, last 7 days',
  },
  profile: {
    title: 'Restaurant profile', status: 'Approval status', approved: 'Approved', pending: 'Pending', rejected: 'Rejected', name: 'Restaurant name',
    description: 'Description', cuisine: 'Food category', phone: 'Public phone', contactEmail: 'Public contact email', location: 'Location on campus', open: 'Opens (HH:MM)', close: 'Closes (HH:MM)',
    wait: 'Average wait (minutes)', walk: 'Walk from campus center (minutes)', settings: 'Account', hours: 'Opening hours', contact: 'Public contact', times: 'Waiting and walking', errors: { time: 'Use the 24-hour format, such as 09:30.', sameTime: 'Opening and closing times must differ.', minutes: 'Enter a whole number from 0 to 240.' },
  },
};

export type RestaurantStrings = typeof en;

const tr: RestaurantStrings = {
  categories: { soup: 'Çorba', main: 'Ana yemek', salad: 'Salata', sandwich: 'Sandviç', pasta: 'Makarna', dessert: 'Tatlı', breakfast: 'Kahvaltı', drink: 'İçecek', bowl: 'Kase' },
  allergens: {
    gluten: 'Gluten', milk: 'Süt', eggs: 'Yumurta', peanuts: 'Yer fıstığı', tree_nuts: 'Sert kabuklu yemiş', soy: 'Soya', sesame: 'Susam', fish: 'Balık',
    crustaceans: 'Kabuklu deniz ürünü', molluscs: 'Yumuşakça', celery: 'Kereviz', mustard: 'Hardal', sulphites: 'Sülfit', lupin: 'Acı bakla',
  },
  common: {
    back: 'Geri', save: 'Kaydet', cancel: 'Vazgeç', edit: 'Düzenle', seeAll: 'Tümünü gör', saved: 'Kaydedildi',
    removedItem: 'Silinmiş ürün', required: 'Zorunlu', units: '{{count}} adet',
  },
  tabs: { dashboard: 'Ana sayfa', menu: 'Menü', rescue: 'Kurtar', reservations: 'Sipariş', analytics: 'Analiz' },
  dashboard: {
    profile: 'Restoran profili', openUntil: '{{time}} saatine kadar açık', opensAt: '{{time}} saatinde açılır', closedNow: 'Bugün için kapalı',
    toConfirm: 'onay bekliyor', toPickUp: 'teslim bekliyor', overview: 'Güncel durum', highRiskItems: 'Yüksek riskli ürün', allCalm: 'Acil ürün yok. Skoru en yüksek ürün aşağıda.',
    activeReservations: 'Aktif rezervasyon', stock: 'Stoktaki ürün', activeOffers: 'Aktif kurtarma teklifi',
    mealsRescued: 'Kurtarılan öğün', quickActions: 'Hızlı işlemler', addItem: 'Yemek ekle', createOffer: 'Teklif oluştur',
    manageReservations: 'Rezervasyonlar', updateInventory: 'Stok güncelle', riskTitle: 'Dikkat gerekenler',
    highRisk: '{{count}} yüksek riskli ürün için işlem gerekiyor.', noStock: 'Stokta ürün kalmadı, risk yok.',
    activity: 'Son hareketler', noActivity: 'Rezervasyonlar burada görünecek.',
  },
  risk: {
    title: 'İsraf riski', intro: 'Skor 0 ile 100 arasındadır. Stok, kapanışa kalan süre ve talebe göre hesaplanır.',
    outOf: '100 üzerinden', scale: '{{medium}} altı düşük, {{high}} ve üzeri yüksek risktir.', stock: 'Stokta', closing: 'Kapanışa', demand: 'Ayrılan', closed: 'Kapalı',
    actionHigh: 'Hemen kurtarma teklifi yayınlayın.', actionMedium: 'Satış yavaş giderse kurtarma teklifi düşünün.',
    actionLow: 'İşlem gerekmiyor.', actionClosed: 'Bugün için kapalı. Teklif, restoran açıkken yayınlanabilir.', createOffer: 'Kurtarma teklifi oluştur', allOffered: 'Kalan stokun tamamı zaten kurtarma teklifinde.',
  },
  menu: {
    title: 'Menü ve stok', add: 'Ürün ekle', empty: 'Menünüz boş. İlk ürününüzü ekleyin.', search: 'Menüde ara',
    noMatch: 'Aramanızla eşleşen ürün yok.', hidden: 'Gizli', stock: 'Stok', inStock: 'Stokta {{count}}', soldOut: 'Tükendi', wait: '{{count}} dk bekleme', waitAverage: '{{count}} dk bekleme (ortalama)', updateStock: 'Stoku güncelle',
    invalidStock: '0 ile 9999 arasında bir tam sayı girin.', delete: 'Sil', deleteTitle: 'Ürün silinsin mi?',
    deleteBody: '{{name}} ve aktif kurtarma teklifleri silinecek. Bu işlem geri alınamaz.',
    hide: 'Gizle', show: 'Göster', inUse: 'Öğrencilerin bu ürün için aktif rezervasyonu var. Önce onları tamamlayın veya iptal edin.',
    hideTitle: 'Ürün gizlensin mi?', hideBody: '{{name}} için aktif bir kurtarma teklifi var. Ürünü gizlerseniz teklif kapanır. Mevcut rezervasyonlar geçerli kalır.', promised: 'Aktif kurtarma teklifleri {{count}} adet söz veriyor. Önce teklifi azaltın veya kapatın.',
    allergensUnknown: 'Alerjen bilgisi verilmedi', allergensNone: 'Listedeki alerjenleri içermez', allergensList: 'İçerir: {{list}}',
    vegetarian: 'Vejetaryen', vegan: 'Vegan', halal: 'Helal',
  },
  form: {
    addTitle: 'Yeni ürün', editTitle: 'Ürünü düzenle', basics: 'Temel bilgiler', inventory: 'Stok ve bekleme süresi', name: 'Ad', description: 'Açıklama', category: 'Kategori',
    diet: 'Beslenme ve alerjen', allergens: 'Alerjen bilgisi', allergenUnknown: 'Bilinmiyor', allergenNone: 'Listedekiler yok', allergenSome: 'Alerjen içeriyor',
    unknownNote: 'Öğrenciler alerjen bilgisinin verilmediğini görecek.', ingredients: 'İçindekiler (virgülle ayırın)',
    portions: 'Porsiyon ve fiyat', price: 'Fiyat (₺)', calories: 'Kalori (kcal)', grams: 'Gram (isteğe bağlı)', stock: 'Bugünkü stok', available: 'Menüde görünsün',
    removeTitle: 'Porsiyon kaldırılsın mı?', removeBody: 'Kaydettiğinizde öğrenciler {{size}} porsiyonu artık seçemez, bu porsiyonun aktif kurtarma teklifi de kapanır. Mevcut rezervasyonlar geçerli kalır.', remove: 'Porsiyonu kaldır', wasRemoved: 'Kaldırıldı. Yeniden sunmak için açıp kaydedin.',
    wait: 'Bekleme süresi, dakika (isteğe bağlı)',
    errors: {
      name: 'Bir ad girin.', portions: 'En az bir porsiyon seçin.', price: '0’dan büyük bir fiyat girin.', offerPrice: 'Aktif kurtarma teklifi bunu ₺{{price}} fiyatla satıyor. Daha yüksek bir fiyat girin veya önce teklifi kapatın.',
      calories: 'Kaloriyi 0’dan büyük bir tam sayı olarak girin.', grams: 'Gramı tam sayı olarak girin.', stock: '0 ile 9999 arasında bir tam sayı girin.',
      allergens: 'En az bir alerjen seçin.', vegan: 'Vegan ürün şunları içeremez: {{list}}.', vegetarian: 'Vejetaryen ürün şunları içeremez: {{list}}.',
      fix: 'İşaretli alanları kontrol edin.',
    },
  },
  rescue: {
    title: 'Kurtarma teklifleri', create: 'Yeni teklif', empty: 'Aktif teklif yok. İsraf olabilecek yemek için bir teklif yayınlayın.',
    endsNote: 'Teklifler tükendiğinde veya teslim süresi dolduğunda kendiliğinden biter.', original: 'Normal fiyat', price: 'Kurtarma fiyatı',
    discount: 'İndirim', remaining: 'Kalan', remainingOf: '{{quantity}} adetten {{remaining}} kaldı', until: 'Son teslim {{time}}', emptyFilter: 'Bu durumda teklif yok.', off: '{{percent}} indirim', editTitle: 'Teklifi düzenle', ended: 'Bu teklif bitti, artık düzenlenemez.', shortStock: 'Stokta yalnızca {{count}} adet kaldı. Teklifi azaltın veya kapatın.', keepPickup: '{{time}} kalsın',
    close: 'Teklifi kapat', closeTitle: 'Teklif kapatılsın mı?', closeBody: 'Öğrenciler artık ayırtamaz. Mevcut rezervasyonlar geçerli kalır.',
    formTitle: 'Yeni kurtarma teklifi', item: 'Ürün', portion: 'Porsiyon', quickDiscount: 'Hızlı indirim', quantity: 'Adet (en fazla {{max}})',
    pickup: 'Teslim bitişi', hours: '{{count}} saat sonra', closing: 'Kapanışta ({{time}})', publish: 'Teklifi yayınla', review: 'Teklifi incele', reviewTitle: 'Teklifinizi kontrol edin', change: 'Bilgileri değiştir', perUnit: 'adet başı',
    viewOffers: 'Aktif teklifleri gör', another: 'Yeni teklif oluştur',
    published: 'Teklif yayınlandı', publishedBody: 'Öğrenciler artık teklifi görüp ayırtabilir.',
    closed: 'Restoranınız bugün için kapalı. Teklif yayınlamak için profilden kapanış saatini güncelleyin.',
    noItems: 'Kurtarma teklifi için uygun stok yok. Önce stokunuzu güncelleyin.',
    errors: { item: 'Bir ürün seçin.', price: '0’dan büyük, ₺{{price}} tutarından küçük bir fiyat girin.', quantity: '1 ile {{max}} arasında bir tam sayı girin.', pickup: 'Teslim bitişini seçin.' },
  },
  reservations: {
    title: 'Rezervasyonlar', empty: 'Bu kategoride rezervasyon yok.', rescue: 'Kurtarma teklifi', code: 'Teslim kodu', id: 'No', total: 'Toplam',
    accept: 'Rezervasyonu onayla', reject: 'Reddet', cancelOrder: 'Rezervasyonu iptal et', complete: 'Teslim edildi, ödendi', noShow: 'Gelmedi', payNote: 'Ödeme restoranda alınır.',
    completeTitle: 'Rezervasyon tamamlansın mı?', completeBody: '{{code}} teslim edildi ve ödendi mi? Öğrenci EcoPoints kazanacak.',
    noShowTitle: 'Gelmedi olarak işaretlensin mi?', noShowBody: '{{code}} teslim alınmadı. Stok otomatik geri eklenmez.', confirm: 'Onayla', cancelTitle: 'Rezervasyon iptal edilsin mi?', cancelBody: '{{code}} iptal edilecek ve stok geri eklenecek. Öğrenci iptal edildiğini görür.', confirmedNote: '{{code}} onaylandı. Artık "{{tab}}" altında.', cancelledNote: '{{code}} iptal edildi. Stok geri eklendi.', search: 'Teslim kodu ara',
    details: 'Detaylar', hideDetails: 'Detayları gizle', reservedAt: 'Ayırtıldı', confirmedAt: 'Onaylandı', cancelledAt: 'İptal edildi', completedAt: 'Tamamlandı', unitPrice: 'Birim fiyat', fullPrice: 'Normal fiyat', saved: 'Öğrencinin kazancı',
    completedNote: '{{code}} tamamlandı. EcoPoints eklendi.', noShowNote: '{{code}} gelmedi olarak işaretlendi.', changed: 'Bu rezervasyon zaten güncellenmiş. Liste yenilendi.',
  },
  analytics: {
    title: 'Analiz', total: 'Toplam rezervasyon', completed: 'Tamamlanan', rescueSold: 'Satılan kurtarma öğünü', revenue: 'Kurtarma geliri', results: 'Siparişler', impact: 'Çevresel etki',
    completion: 'Tamamlanma oranı', highRisk: 'Yüksek riskli ürün', popular: 'En popüler ürünler', noPopular: 'Popüler ürünler ilk rezervasyondan sonra görünür.', trend: 'Son 7 gündeki rezervasyonlar',
  },
  profile: {
    title: 'Restoran profili', status: 'Onay durumu', approved: 'Onaylı', pending: 'Bekliyor', rejected: 'Reddedildi', name: 'Restoran adı',
    description: 'Açıklama', cuisine: 'Yemek kategorisi', phone: 'Herkese açık telefon', contactEmail: 'Herkese açık e-posta', location: 'Kampüsteki konum', open: 'Açılış (SS:DD)', close: 'Kapanış (SS:DD)',
    wait: 'Ortalama bekleme (dakika)', walk: 'Kampüs merkezinden yürüme (dakika)', settings: 'Hesap', hours: 'Çalışma saatleri', contact: 'Herkese açık iletişim', times: 'Bekleme ve yürüme', errors: { time: '24 saat biçimini kullanın, örneğin 09:30.', sameTime: 'Açılış ve kapanış saati farklı olmalı.', minutes: '0 ile 240 arasında bir tam sayı girin.' },
  },
};

export const restaurantStrings: Record<Locale, RestaurantStrings> = { en, tr };
export const useRestaurantStrings = () => restaurantStrings[useI18n().locale];
