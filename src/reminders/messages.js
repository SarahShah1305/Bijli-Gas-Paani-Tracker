const tips = {
  electricity: {
    en: ['Light outage soon', 'Charge your devices and finish cooking.'],
    ur: ['بجلی جلد بند ہوگی', 'اپنے آلات چارج کریں اور کھانا مکمل کر لیں۔'],
  },
  gas: {
    en: ['Gas outage soon', 'Cook what you need before the gas goes.'],
    ur: ['گیس جلد بند ہوگی', 'گیس بند ہونے سے پہلے کھانا پکا لیں۔'],
  },
  water: {
    en: ['Water outage soon', 'Fill the tank, shower, or finish laundry.'],
    ur: ['پانی جلد بند ہوگا', 'ٹینکی بھر لیں، نہا لیں یا کپڑے دھو لیں۔'],
  },
};

export function getOutageMessage(utility, language = 'en') {
  const localized = tips[utility] || tips.electricity;
  const message = localized[language] || localized.en;
  return { title: message[0], body: message[1] };
}
