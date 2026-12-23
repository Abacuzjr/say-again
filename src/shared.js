// Small pieces that more than one file needs.
export const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30 };
export const NUMS = Object.keys(NUM).join('|');
export const IS = "(?: is| are|'s|'re)";
export const TIME = '(\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)?)';

/** Build a rule that has to match the whole call. */
export const re = (...parts) => new RegExp(`^${parts.join('')}$`);
/** How a name is matched: "A.J." and "aj" are the same person. */
export const nameKey = n => n.replace(/[’‘]/g, "'").replace(/\./g, '').replace(/\s+/g, ' ').trim().toLowerCase();
/** How a name is shown: the way it was typed, with a capital if it had none. */
export const showName = n => { const t = n.trim(); return t && t === t.toLowerCase() ? t[0].toUpperCase() + t.slice(1) : t; };
/** Make a name safe to use inside a rule. */
export const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const clean = s => s.replace(/^(the|that|this|those|these|an?|some|her|his|their|my)\s+/, '').replace(/\b(please|real quick|right now|asap|over|now)\b/g, '').replace(/\s+/g, ' ').replace(/[,.!?\s]+$/, '').trim();
export const cleanTime = t => t.replace(/\./g, '').replace(/\s+/g, ' ').trim().toUpperCase().replace(/(\d)([AP]M)$/, '$1 $2');
