// Regions of Uzbekistan. The Uzbek name is what gets stored with an order;
// English visitors see the English name.
import { getLanguage } from './index.js';

const NAMES = [
    ['Toshkent shahri', 'Tashkent city'],
    ['Toshkent viloyati', 'Tashkent region'],
    ['Andijon viloyati', 'Andijan region'],
    ['Buxoro viloyati', 'Bukhara region'],
    ['Farg‘ona viloyati', 'Fergana region'],
    ['Jizzax viloyati', 'Jizzakh region'],
    ['Xorazm viloyati', 'Khorezm region'],
    ['Namangan viloyati', 'Namangan region'],
    ['Navoiy viloyati', 'Navoi region'],
    ['Qashqadaryo viloyati', 'Kashkadarya region'],
    ['Qoraqalpog‘iston Respublikasi', 'Republic of Karakalpakstan'],
    ['Samarqand viloyati', 'Samarkand region'],
    ['Sirdaryo viloyati', 'Syrdarya region'],
    ['Surxondaryo viloyati', 'Surkhandarya region']
];

export const REGIONS = NAMES.map(([uz]) => uz);
const EN = Object.fromEntries(NAMES);

// Display name of a stored region value.
export const regionName = (value) => (getLanguage() === 'en' && EN[value]) || value || '';
