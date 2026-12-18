import { useI18n } from '../../i18n/index.tsx';
import type { Locale } from '../../types/index.ts';

const en = {
  tabs: { dashboard: 'Overview', approvals: 'Restaurants', users: 'Users', analytics: 'Analytics', settings: 'Settings' },
  users: { title: 'Users', search: 'Search by name or email', all: 'All', student: 'Students', restaurant: 'Restaurants', admin: 'Admins', empty: 'No users match.', joined: 'Joined', status: 'Status', restaurantName: 'Restaurant', reservations: 'Reservations', more: 'Showing the first {{count}}. Search to narrow the list.' },
  dashboard: {
    title: 'Campus overview', subtitle: 'Sustainability and restaurants at a glance', heroLabel: 'Food waste avoided on campus (estimate)', quick: 'Manage', usersText: 'Students, restaurants and admins', analyticsText: 'Participation, trends and impact', restaurantsText: 'Applications and approved restaurants', numbers: 'Campus in numbers', totalStudents: 'Total students', restaurants: 'Restaurants', pending: 'Pending approvals', students: 'Students with reservations', reservations: 'Reservations',
    ecoPoints: 'EcoPoints earned', review: 'Review applications', analytics: 'Open campus analytics', allDone: 'No applications are waiting.', waiting: '{{count}} application(s) waiting for review.',
  },
  approvals: {
    title: 'Restaurants', search: 'Search by name or location', pending: 'Pending', approved: 'Approved', rejected: 'Rejected', empty: 'No restaurants here.',
    noContact: 'No contact information provided', phone: 'Phone', email: 'Contact email', location: 'Location', hours: 'Hours', cuisine: 'Food category', approve: 'Approve', reject: 'Reject',
    approveTitle: 'Approve restaurant?', approveBody: '{{name}} will be visible to all students and can publish offers.',
    rejectTitle: 'Reject application?', rejectBody: '{{name}} will not be able to use the restaurant area.', cancel: 'Cancel', approvedNote: '{{name}} is now approved.', rejectedNote: '{{name}} was rejected.',
  },
  analytics: {
    title: 'Campus analytics', trend: 'Reservations, last 7 days', participation: 'Restaurant participation', studentParticipation: 'Student participation', studentNote: '{{active}} of {{total}} registered students have made a reservation.', heroLabel: 'Meals rescued on campus', progress: 'Participation and performance', participationNote: '{{active}} of {{total}} approved restaurants have had a reservation.',
    sustainability: 'Share of completed orders that were rescue meals', completion: 'Pickup completion rate', byRestaurant: 'Meals rescued by restaurant', none: 'No rescued meals yet.', perStudent: 'Reservations per participating student',
  },
  settings: { title: 'Settings', account: 'Account', role: 'Administrator', demo: 'Demo data', demoNote: 'Restores the sample data on this phone, including fresh rescue offers.', reset: 'Reset demo data', resetTitle: 'Reset demo data?', resetBody: 'All changes made on this phone will be lost.', resetDone: 'Demo data was reset.' },
};
export type AdminStrings = typeof en;

const tr: AdminStrings = {
  tabs: { dashboard: 'Genel', approvals: 'Restoranlar', users: 'Kişiler', analytics: 'Analiz', settings: 'Ayarlar' },
  users: { title: 'Kullanıcılar', search: 'Ad veya e-posta ara', all: 'Tümü', student: 'Öğrenci', restaurant: 'Restoran', admin: 'Yönetici', empty: 'Eşleşen kullanıcı yok.', joined: 'Katılım', status: 'Durum', restaurantName: 'Restoran adı', reservations: 'Rezervasyon', more: 'İlk {{count}} kişi gösteriliyor. Daraltmak için arayın.' },
  dashboard: {
    title: 'Kampüs özeti', subtitle: 'Sürdürülebilirlik ve restoranlar tek bakışta', heroLabel: 'Kampüste önlenen gıda israfı (tahmini)', quick: 'Yönetim', usersText: 'Öğrenciler, restoranlar ve yöneticiler', analyticsText: 'Katılım, eğilimler ve etki', restaurantsText: 'Başvurular ve onaylı restoranlar', numbers: 'Sayılarla kampüs', totalStudents: 'Toplam öğrenci', restaurants: 'Restoran', pending: 'Onay bekleyen', students: 'Rezervasyon yapan öğrenci', reservations: 'Rezervasyon',
    ecoPoints: 'Kazanılan EcoPoints', review: 'Başvuruları incele', analytics: 'Kampüs analizini aç', allDone: 'Bekleyen başvuru yok.', waiting: '{{count}} başvuru inceleme bekliyor.',
  },
  approvals: {
    title: 'Restoranlar', search: 'Ad veya konum ara', pending: 'Bekleyen', approved: 'Onaylı', rejected: 'Reddedilen', empty: 'Burada restoran yok.',
    noContact: 'İletişim bilgisi verilmedi', phone: 'Telefon', email: 'İletişim e-postası', location: 'Konum', hours: 'Çalışma saatleri', cuisine: 'Yemek kategorisi', approve: 'Onayla', reject: 'Reddet',
    approveTitle: 'Restoran onaylansın mı?', approveBody: '{{name}} tüm öğrencilere görünecek ve teklif yayınlayabilecek.',
    rejectTitle: 'Başvuru reddedilsin mi?', rejectBody: '{{name}} restoran alanını kullanamayacak.', cancel: 'Vazgeç', approvedNote: '{{name}} onaylandı.', rejectedNote: '{{name}} reddedildi.',
  },
  analytics: {
    title: 'Kampüs analizi', trend: 'Son 7 gündeki rezervasyonlar', participation: 'Restoran katılımı', studentParticipation: 'Öğrenci katılımı', studentNote: 'Kayıtlı {{total}} öğrenciden {{active}} tanesi rezervasyon yaptı.', heroLabel: 'Kampüste kurtarılan öğün', progress: 'Katılım ve performans', participationNote: 'Onaylı {{total}} restorandan {{active}} tanesi rezervasyon aldı.',
    sustainability: 'Tamamlanan siparişlerde kurtarılan öğün payı', completion: 'Teslim alma oranı', byRestaurant: 'Restorana göre kurtarılan öğün', none: 'Henüz kurtarılan öğün yok.', perStudent: 'Katılan öğrenci başına rezervasyon',
  },
  settings: { title: 'Ayarlar', account: 'Hesap', role: 'Yönetici', demo: 'Demo verisi', demoNote: 'Bu telefondaki örnek verileri, güncel kurtarma teklifleriyle birlikte baştan yükler.', reset: 'Demo verisini sıfırla', resetTitle: 'Demo verisi sıfırlansın mı?', resetBody: 'Bu telefonda yapılan tüm değişiklikler silinir.', resetDone: 'Demo verisi sıfırlandı.' },
};

export const adminStrings: Record<Locale, AdminStrings> = { en, tr };
export const useAdminStrings = () => adminStrings[useI18n().locale];
