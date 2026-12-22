/** The season where a visitor lives, which their date and their time zone tell. */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** The time zones far enough south of the equator for the year to be the other way round. */
const south = new RegExp(
  '^(' +
    [
      '(Australia|Antarctica)/.+',
      'Africa/(Blantyre|Gaborone|Harare|Johannesburg|Luanda|Lubumbashi|Lusaka|Maputo|Maseru|Mbabane|Windhoek)',
      'America/(Argentina/.+|Araguaina|Asuncion|Bahia|Buenos_Aires|Campo_Grande|Catamarca|Cordoba|Coyhaique|Cuiaba|Jujuy|La_Paz|Lima|Maceio|Mendoza|Montevideo|Porto_Velho|Punta_Arenas|Recife|Santiago|Sao_Paulo)',
      'Atlantic/(South_Georgia|St_Helena|Stanley)',
      'Indian/(Antananarivo|Cocos|Comoro|Kerguelen|Mauritius|Mayotte|Reunion)',
      'Pacific/(Apia|Auckland|Chatham|Easter|Efate|Fiji|Gambier|Niue|Norfolk|Noumea|Pago_Pago|Pitcairn|Rarotonga|Tahiti|Tongatapu)',
    ].join('|') +
    ')$',
);

export const isSouth = (timeZone = '') => south.test(timeZone);

/** The season of a local date, each of three whole months: winter is December to February. */
export function seasonOf(date: Date, timeZone = ''): Season {
  const quarter = Math.floor(((date.getMonth() + 1) % 12) / 3) + (isSouth(timeZone) ? 2 : 0);
  return (['winter', 'spring', 'summer', 'autumn'] as const)[quarter % 4];
}
