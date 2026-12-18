import { useI18n } from '../../i18n/index.tsx';
import type { Locale } from '../../types/index.ts';

const en = {
  tabs: { dashboard: 'Overview', approvals: 'Restaurants', analytics: 'Analytics', settings: 'Settings' },
  dashboard: {
    title: 'Campus overview', restaurants: 'Restaurants', pending: 'Pending approvals', students: 'Students with reservations', reservations: 'Reservations',
    ecoPoints: 'EcoPoints earned', review: 'Review applications', analytics: 'Open campus analytics', allDone: 'No applications are waiting.', waiting: '{{count}} application(s) waiting for review.',
  },
  approvals: {
    title: 'Restaurants', search: 'Search by name or location', pending: 'Pending', approved: 'Approved', rejected: 'Rejected', empty: 'No restaurants here.',
    location: 'Location', hours: 'Hours', cuisine: 'Food category', walk: 'Walk', wait: 'Average wait', minutes: '{{count}} min', approve: 'Approve', reject: 'Reject',
    approveTitle: 'Approve restaurant?', approveBody: '{{name}} will be visible to all students and can publish offers.',
    rejectTitle: 'Reject application?', rejectBody: '{{name}} will not be able to use the restaurant area.', cancel: 'Cancel', approvedNote: '{{name}} is now approved.', rejectedNote: '{{name}} was rejected.',
  },
  analytics: {
    title: 'Campus analytics', trend: 'Reservations, last 7 days', participation: 'Restaurant participation', participationNote: '{{active}} of {{total}} approved restaurants have had a reservation.',
    sustainability: 'Share of completed orders that were rescue meals', completion: 'Pickup completion rate', byRestaurant: 'Meals rescued by restaurant', none: 'No rescued meals yet.', perStudent: 'Reservations per participating student',
  },
  settings: { title: 'Settings', account: 'Account', role: 'Administrator' },
};
export type AdminStrings = typeof en;

const tr: AdminStrings = {
  tabs: { dashboard: 'Genel', approvals: 'Restoranlar', analytics: 'Analiz', settings: 'Ayarlar' },
  dashboard: {
    title: 'Kampüs özeti', restaurants: 'Restoran', pending: 'Onay bekleyen', students: 'Rezervasyon yapan öğrenci', reservations: 'Rezervasyon',
    ecoPoints: 'Kazanılan EcoPoints', review: 'Başvuruları incele', analytics: 'Kampüs analizini aç', allDone: 'Bekleyen başvuru yok.', waiting: '{{count}} başvuru inceleme bekliyor.',
  },
  approvals: {
    title: 'Restoranlar', search: 'Ad veya konum ara', pending: 'Bekleyen', approved: 'Onaylı', rejected: 'Reddedilen', empty: 'Burada restoran yok.',
    location: 'Konum', hours: 'Çalışma saatleri', cuisine: 'Yemek kategorisi', walk: 'Yürüme', wait: 'Ortalama bekleme', minutes: '{{count}} dk', approve: 'Onayla', reject: 'Reddet',
    approveTitle: 'Restoran onaylansın mı?', approveBody: '{{name}} tüm öğrencilere görünecek ve teklif yayınlayabilecek.',
    rejectTitle: 'Başvuru reddedilsin mi?', rejectBody: '{{name}} restoran alanını kullanamayacak.', cancel: 'Vazgeç', approvedNote: '{{name}} onaylandı.', rejectedNote: '{{name}} reddedildi.',
  },
  analytics: {
    title: 'Kampüs analizi', trend: 'Son 7 gündeki rezervasyonlar', participation: 'Restoran katılımı', participationNote: 'Onaylı {{total}} restorandan {{active}} tanesi rezervasyon aldı.',
    sustainability: 'Tamamlanan siparişlerde kurtarılan öğün payı', completion: 'Teslim alma oranı', byRestaurant: 'Restorana göre kurtarılan öğün', none: 'Henüz kurtarılan öğün yok.', perStudent: 'Katılan öğrenci başına rezervasyon',
  },
  settings: { title: 'Ayarlar', account: 'Hesap', role: 'Yönetici' },
};

export const adminStrings: Record<Locale, AdminStrings> = { en, tr };
export const useAdminStrings = () => adminStrings[useI18n().locale];
