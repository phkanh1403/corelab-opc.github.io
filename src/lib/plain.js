/** Lower case without Vietnamese marks, so that "pham" finds "Phạm". */
export const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
